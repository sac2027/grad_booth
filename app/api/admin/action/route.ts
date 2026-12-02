import { randomBytes, randomInt } from "node:crypto";
import { isAdmin } from "@/lib/server/auth";
import { kv } from "@/lib/server/kv";
import { today } from "@/lib/server/stats";
import { drawEntries } from "@/lib/server/admin";
import { sweepPhotos } from "@/lib/server/photos";
import { body, guarded, json } from "@/lib/server/http";

type Action =
  | { type: "gift.save"; id?: string; name: string; qty: number; weight: number; active: boolean }
  | { type: "gift.delete"; id: string }
  | { type: "lb.award"; id: string }
  | { type: "lb.reset" }
  | { type: "votes.reset" }
  | { type: "draw.add"; team: string; contact: string }
  | { type: "draw.delete"; id: string }
  | { type: "draw.pick" }
  | { type: "photos.purge" }
  | { type: "teams.set"; value: number | null };

const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);

export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  return guarded(async () => {
    const a = (await body<Action>(req)) as Action;
    const day = today();
    switch (a.type) {
      case "gift.save": {
        const id = a.id || randomBytes(5).toString("hex");
        const name = clip(a.name, 40);
        if (!name) return json({ error: "name" }, 400);
        await kv.hset("gifts", { [id]: JSON.stringify({ id, name, weight: Math.max(0, Number(a.weight) || 1), active: !!a.active }) });
        await kv.hset("gifts:qty", { [id]: String(Math.max(0, Math.floor(Number(a.qty) || 0))) });
        break;
      }
      case "gift.delete":
        await kv.hdel("gifts", a.id);
        await kv.hdel("gifts:qty", a.id);
        break;
      case "lb.award":
        await kv.set(`lbaward:${day}`, a.id, 3 * 86400);
        break;
      case "lb.reset":
        await kv.del(`lb:${day}`, `lbmeta:${day}`, `lbaward:${day}`);
        break;
      case "votes.reset":
        await kv.del("votes");
        break;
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
      case "teams.set":
        if (a.value === null || Number.isNaN(Number(a.value))) await kv.del("setting:teams");
        else await kv.set("setting:teams", String(Math.max(0, Math.floor(Number(a.value)))));
        break;
      default:
        return json({ error: "unknown" }, 400);
    }
    return json({ ok: true });
  });
}
