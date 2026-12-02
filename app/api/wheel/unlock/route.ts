import { randomBytes } from "node:crypto";
import { kv } from "@/lib/server/kv";
import { env } from "@/lib/server/env";
import { listGifts, spinnable } from "@/lib/server/gifts";
import { pinRateLimited, safeEqual } from "@/lib/server/auth";
import { body, guarded, json } from "@/lib/server/http";

/** Staff PIN → one single-use spin token, plus the segment names to draw. */
export async function POST(req: Request) {
  return guarded(async () => {
    const b = await body<{ pin: string }>(req);
    if (await pinRateLimited("staff")) return json({ error: "limited" }, 429);
    if (!env.staffPin || !b.pin || !safeEqual(String(b.pin), env.staffPin)) return json({ error: "pin" }, 401);
    const segments = spinnable(await listGifts()).map((g) => ({ id: g.id, name: g.name }));
    if (!segments.length) return json({ empty: true });
    const token = randomBytes(16).toString("base64url");
    await kv.set(`spin:${token}`, "1", 600);
    return json({ token, segments });
  });
}
