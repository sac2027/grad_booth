import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { env } from "./env";
import { kv } from "./kv";

const ADMIN_COOKIE = "gx_admin";

function sign(payload: string) {
  return createHmac("sha256", env.sessionSecret).update(payload).digest("base64url");
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for") || "local").split(",")[0].trim();
}

/** 6 wrong PIN attempts per minute per IP, then a lock. */
export async function pinRateLimited(scope: string) {
  try {
    const key = `rl:${scope}:${await clientIp()}`;
    const n = await kv.incr(key);
    if (n === 1) await kv.expire(key, 60);
    return n > 6;
  } catch {
    return false;
  }
}

export async function issueAdminSession() {
  const exp = Date.now() + 14 * 3600_000;
  const value = `${exp}.${sign(`admin:${exp}`)}`;
  (await cookies()).set(ADMIN_COOKIE, value, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 14 * 3600,
  });
}

export async function isAdmin() {
  const v = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!v || !env.adminPin) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, sign(`admin:${exp}`));
}

export async function clearAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}
