import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { pgClientConfig } from "./pg-config";

const globalForDb = globalThis as unknown as { topasuPool?: Pool; topasuReady?: Promise<void> };

export function databaseUrl() {
  return process.env.DATABASE_URL?.trim() ?? "";
}

export function getPool() {
  const url = databaseUrl();
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  if (!globalForDb.topasuPool) {
    globalForDb.topasuPool = new Pool({
      ...pgClientConfig(url),
      max: 5,
    });
  }
  return globalForDb.topasuPool;
}

export async function query<T extends QueryResultRow>(text: string, params: unknown[] = []) {
  return getPool().query<T>(text, params);
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>) {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function ensureDatabase() {
  if (!databaseUrl()) {
    throw new Error("DATABASE_URL is not set");
  }
  if (!globalForDb.topasuReady) {
    globalForDb.topasuReady = prepareDatabase().catch((error) => {
      globalForDb.topasuReady = undefined;
      throw error;
    });
  }
  await globalForDb.topasuReady;
}

async function prepareDatabase() {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock(7272741)");
    await client.query(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const done = new Set((await client.query<{ name: string }>("select name from schema_migrations")).rows.map((row) => row.name));
    const dir = path.join(process.cwd(), "migrations");
    const files = (await readdir(dir)).filter((file) => file.endsWith(".sql")).sort();
    for (const file of files) {
      if (done.has(file)) continue;
      await client.query("begin");
      try {
        await client.query(await readFile(path.join(dir, file), "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
    client.release();
  }

  const users = await query<{ count: string }>("select count(*)::text as count from users");
  if (Number(users.rows[0]?.count ?? 0) === 0) {
    const { spawn } = await import("node:child_process");
    await new Promise<void>((resolve, reject) => {
      const child = spawn(process.execPath, ["scripts/seed.mjs"], {
        cwd: process.cwd(),
        env: process.env,
        stdio: "inherit",
      });
      child.on("error", reject);
      child.on("exit", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`seed exited with ${code}`));
      });
    });
  }
}
