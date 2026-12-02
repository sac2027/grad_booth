import { env } from "@/lib/server/env";
import { issueAdminSession, pinRateLimited, safeEqual } from "@/lib/server/auth";
import { body, json } from "@/lib/server/http";

export async function POST(req: Request) {
  const b = await body<{ pin: string }>(req);
  if (await pinRateLimited("admin")) return json({ error: "limited" }, 429);
  if (!env.adminPin || !b.pin || !safeEqual(String(b.pin), env.adminPin)) return json({ error: "pin" }, 401);
  await issueAdminSession();
  return json({ ok: true });
}
