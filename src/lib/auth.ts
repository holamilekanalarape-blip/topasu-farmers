import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ensureDatabase, query } from "./db";
import { safeInternalPath } from "./validate";

export type Role = "farmer" | "seller" | "admin";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: Role;
  whatsapp: string;
  facebook_url: string;
  instagram_url: string;
  x_url: string;
  tiktok_url: string;
};

const COOKIE = "topasu_session";
const SESSION_DAYS = 30;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  await ensureDatabase();
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const result = await query<SessionUser>(
    `select u.id, u.email, u.name, u.phone, u.role, u.whatsapp, u.facebook_url, u.instagram_url, u.x_url, u.tiktok_url
     from sessions s
     join users u on u.id = s.user_id
     where s.id = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  return result.rows[0] ?? null;
}

export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) {
    const path = safeInternalPath((await headers()).get("x-topasu-path") ?? "");
    redirect(path ? `/login?next=${encodeURIComponent(path)}` : "/login");
  }
  if (roles && !roles.includes(user.role)) redirect(homeFor(user.role));
  return user;
}

export function homeFor(role: Role) {
  if (role === "admin") return "/admin";
  if (role === "seller") return "/sell";
  return "/";
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await query("insert into sessions (id, user_id, expires_at) values ($1, $2, $3)", [
    hashToken(token),
    userId,
    expires.toISOString(),
  ]);
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function clearSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await query("delete from sessions where id = $1", [hashToken(token)]);
  }
  store.delete(COOKIE);
}

export async function cartCounts(userId: string) {
  const result = await query<{ seeds: string; market: string }>(
    `select
       coalesce((select sum(quantity) from seed_cart_items where user_id = $1), 0)::text as seeds,
       coalesce((select sum(quantity) from market_cart_items where user_id = $1), 0)::text as market`,
    [userId],
  );
  return {
    seeds: Number(result.rows[0]?.seeds ?? 0),
    market: Number(result.rows[0]?.market ?? 0),
  };
}
