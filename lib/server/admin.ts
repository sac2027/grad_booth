import "server-only";
import { kv, kvBackend } from "./kv";
import { today } from "./stats";
import { photoBackend } from "./photos";

export type DrawEntry = { id: string; team: string; contact: string; at: number };

export async function drawEntries(): Promise<DrawEntry[]> {
  const raw = await kv.hgetall("draw");
  return Object.values(raw).map((r) => JSON.parse(r) as DrawEntry).sort((a, b) => a.at - b.at);
}

export async function adminSnapshot() {
  const day = today();
  const [statsToday, statsTotal, days, draw, drawWinner, livePhotos] = await Promise.all([
    kv.hgetall(`stats:${day}`),
    kv.hgetall("stats:total"),
    kv.smembers("stats:days"),
    drawEntries(),
    kv.get("draw:winner"),
    kv.smembers("photos:live"),
  ]);
  const perDay: Record<string, Record<string, string>> = {};
  for (const d of days.sort().slice(-7)) perDay[d] = d === day ? statsToday : await kv.hgetall(`stats:${d}`);
  return {
    day,
    backend: { kv: kvBackend, photos: photoBackend },
    stats: { today: statsToday, total: statsTotal, perDay },
    draw,
    drawWinner: drawWinner ? (JSON.parse(drawWinner) as DrawEntry) : null,
    livePhotos: livePhotos.length,
  };
}
