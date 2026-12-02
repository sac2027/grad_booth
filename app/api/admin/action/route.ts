import { randomBytes, randomInt } from "node:crypto";
import { isAdmin } from "@/lib/server/auth";
import { kv } from "@/lib/server/kv";
import { drawEntries } from "@/lib/server/admin";
import { sweepPhotos } from "@/lib/server/photos";
import { body, guarded, json } from "@/lib/server/http";

type Action =
  | { type: "draw.add"; team: string; contact: string }
  | { type: "draw.delete"; id: string }
  | { type: "draw.pick" }
  | { type: "photos.purge" };

const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);

export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  return guarded(async () => {
    const a = (await body<Action>(req)) as Action;
    switch (a.type) {
      case "draw.add": {
        const team = clip(a.team, 60);
        if (!team) return json({ error: "team" }, 400);
        const id = randomBytes(5).toString("hex");
        await kv.hset("draw", { [id]: JSON.stringify({ id, team, contact: clip(a.contact, 80), at: Date.now() }) });
        break;
      }
      case "draw.delete":
        await kv.hdel("draw", a.id);
        break;
      case "draw.pick": {
        const entries = await drawEntries();
        if (!entries.length) return json({ error: "empty" }, 400);
        const winner = entries[randomInt(0, entries.length)];
        await kv.set("draw:winner", JSON.stringify(winner));
        return json({ winner });
      }
      case "photos.purge": {
        const removed = await sweepPhotos(true);
        return json({ ok: true, removed });
      }
      default:
        return json({ error: "unknown" }, 400);
    }
    return json({ ok: true });
  });
}
