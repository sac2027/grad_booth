import { randomBytes } from "node:crypto";
import { kv } from "@/lib/server/kv";
import { today } from "@/lib/server/stats";
import { isCleanName } from "@/lib/profanity";
import { body, guarded, json } from "@/lib/server/http";

/** Attaches a nickname to a qualifying score. One claim per game token. */
export async function POST(req: Request) {
  return guarded(async () => {
    const b = await body<{ token: string; name: string }>(req);
    const name = (b.name || "").trim();
    if (!b.token) return json({ error: "bad request" }, 400);
    if (!isCleanName(name)) return json({ error: "name" }, 422);
    const score = await kv.getdel(`gamescore:${b.token}`);
    if (!score) return json({ error: "used" }, 409);
    const id = randomBytes(6).toString("base64url");
    const day = today();
    const meta = JSON.stringify({ name, at: Date.now() });
    await Promise.all([
      kv.zadd(`lb:${day}`, Number(score), id),
      kv.hset(`lbmeta:${day}`, { [id]: meta }),
      kv.zadd("lb:all", Number(score), id),
      kv.hset("lbmeta:all", { [id]: meta }),
    ]);
    return json({ ok: true, id });
  });
}
