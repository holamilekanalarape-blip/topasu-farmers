import { headers } from "next/headers";
import { query } from "./db";

const WINDOW_MINUTES = 15;
const MAX_ATTEMPTS = 5;

export async function clientIp() {
  const store = await headers();
  const realIp = store.get("x-real-ip")?.trim() || store.get("x-vercel-forwarded-for")?.split(",").pop()?.trim();
  const forwarded = store.get("x-forwarded-for")
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const trusted = realIp || forwarded?.[forwarded.length - 1] || "local";
  return trusted.slice(0, 80);
}

export async function cleanupAuthAttempts() {
  await query("delete from auth_attempts where created_at < now() - interval '1 day'");
}

export async function isRateLimited(kind: "login" | "signup", ip: string, email: string) {
  await cleanupAuthAttempts();
  const result = await query<{ ip_count: string; email_count: string }>(
    `select
       count(*) filter (where ip = $2)::text as ip_count,
       count(*) filter (where email = $3 and $3 <> '')::text as email_count
     from auth_attempts
     where kind = $1 and created_at > now() - ($4 || ' minutes')::interval`,
    [kind, ip, email, String(WINDOW_MINUTES)],
  );
  const ipCount = Number(result.rows[0]?.ip_count ?? 0);
  const emailCount = Number(result.rows[0]?.email_count ?? 0);
  return ipCount >= MAX_ATTEMPTS || emailCount >= MAX_ATTEMPTS;
}

export async function recordAuthAttempt(kind: "login" | "signup", ip: string, email: string) {
  await query("insert into auth_attempts (kind, ip, email) values ($1, $2, $3)", [kind, ip, email]);
}

export async function clearLoginAttempts(email: string) {
  await query("delete from auth_attempts where kind = 'login' and email = $1", [email]);
}

export const RATE_LIMIT_ERROR = "Too many attempts. Please wait 15 minutes and try again.";
