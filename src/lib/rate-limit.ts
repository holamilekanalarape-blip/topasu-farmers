import { headers } from "next/headers";
import { query } from "./db";

const WINDOW_MINUTES = 15;
const MAX_PAIR_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 25;

function trustedClientIp(forwarded: string | null) {
  const parts = forwarded
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const candidate = parts?.[parts.length - 1] ?? "";
  if (!candidate) return "local";
  if (!/^[0-9a-fA-F:.]+$/.test(candidate) && candidate !== "local") return "local";
  return candidate.slice(0, 80);
}

export async function clientIp() {
  const store = await headers();
  return trustedClientIp(store.get("x-forwarded-for"));
}

export async function cleanupAuthAttempts() {
  await query("delete from auth_attempts where created_at < now() - interval '1 day'");
}

export async function isRateLimited(kind: "login" | "signup", ip: string, email: string) {
  await cleanupAuthAttempts();
  const result = await query<{ pair_count: string; ip_count: string }>(
    `select
       count(*) filter (where ip = $2 and email = $3 and $3 <> '')::text as pair_count,
       count(*) filter (where ip = $2)::text as ip_count
     from auth_attempts
     where kind = $1 and created_at > now() - ($4 || ' minutes')::interval`,
    [kind, ip, email, String(WINDOW_MINUTES)],
  );
  const pairCount = Number(result.rows[0]?.pair_count ?? 0);
  const ipCount = Number(result.rows[0]?.ip_count ?? 0);
  return pairCount >= MAX_PAIR_ATTEMPTS || ipCount >= MAX_IP_ATTEMPTS;
}

export async function pairAttemptCount(kind: "login" | "signup", ip: string, email: string) {
  const result = await query<{ count: string }>(
    `select count(*)::text as count
     from auth_attempts
     where kind = $1 and ip = $2 and email = $3
       and created_at > now() - ($4 || ' minutes')::interval`,
    [kind, ip, email, String(WINDOW_MINUTES)],
  );
  return Number(result.rows[0]?.count ?? 0);
}

export async function accountAttemptCount(kind: "login" | "signup", email: string) {
  if (!email) return 0;
  const result = await query<{ count: string }>(
    `select count(*)::text as count
     from auth_attempts
     where kind = $1 and email = $2
       and created_at > now() - ($3 || ' minutes')::interval`,
    [kind, email, String(WINDOW_MINUTES)],
  );
  return Number(result.rows[0]?.count ?? 0);
}

export async function progressiveDelay(kind: "login" | "signup", ip: string, email: string) {
  const pairCount = await pairAttemptCount(kind, ip, email);
  const accountCount = kind === "login" ? await accountAttemptCount(kind, email) : 0;
  const count = Math.max(pairCount, accountCount);
  if (count < 2) return;
  const waitMs = Math.min(4000, (count - 1) * 350);
  await new Promise((resolve) => setTimeout(resolve, waitMs));
}

export async function recordAuthAttempt(kind: "login" | "signup", ip: string, email: string) {
  await query("insert into auth_attempts (kind, ip, email) values ($1, $2, $3)", [kind, ip, email]);
}

export async function clearLoginAttempts(email: string) {
  await query("delete from auth_attempts where kind = 'login' and email = $1", [email]);
}

export const RATE_LIMIT_ERROR = "Too many attempts. Please wait 15 minutes and try again.";
