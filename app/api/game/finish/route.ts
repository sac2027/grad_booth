import { kv } from "@/lib/server/kv";
import { plausible } from "@/lib/server/game";
import { today } from "@/lib/server/stats";
import { body, guarded, json } from "@/lib/server/http";

/** Validates a finished game and reports today's rank. The token can only finish once. */
export async function POST(req: Request) {
  return guarded(async () => {
    const b = await body<{ token: string; score: number }>(req);
    if (!b.token || typeof b.score !== "number") return json({ error: "bad request" }, 400);
    const started = await kv.getdel(`game:${b.token}`);
    if (!started) return json({ error: "used" }, 409);
    const elapsed = Date.now() - Number(started);
    if (!plausible(b.score, elapsed)) return json({ error: "implausible" }, 422);
    const day = today();
    const above = await kv.zcountAbove(`lb:${day}`, b.score);
    const rank = above + 1;
    const qualifies = b.score > 0 && rank <= 10;
    if (qualifies) await kv.set(`gamescore:${b.token}`, String(b.score), 600);
    return json({ rank, qualifies });
  });
}
