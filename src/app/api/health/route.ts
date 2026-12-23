import { NextResponse } from "next/server";
import { databaseUrl, ensureDatabase, query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!databaseUrl()) {
    return NextResponse.json({ ok: false, code: "config" }, { status: 503 });
  }
  try {
    await ensureDatabase();
    await query("select 1");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, code: "database" }, { status: 503 });
  }
}
