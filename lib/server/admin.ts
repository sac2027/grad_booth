import "server-only";
import { kv, kvBackend } from "./kv";
import { listGifts } from "./gifts";
import { topAllTime, topToday } from "./game";
import { voteTotals } from "./votes";
import { today } from "./stats";
import { photoBackend } from "./photos";

export type DrawEntry = { id: string; team: string; contact: string; at: number };

export async function drawEntries(): Promise<DrawEntry[]> {
  const raw = await kv.hgetall("draw");
  return Object.values(raw).map((r) => JSON.parse(r) as DrawEntry).sort((a, b) => a.at - b.at);
}

export async function adminSnapshot() {
  const day = today();
  const [gifts, lb, allTime, votes, statsToday, statsTotal, days, wins, draw, award, teams, drawWinner, livePhotos] = await Promise.all([
    listGifts(),
    topToday(10, day),
    topAllTime(3),
    voteTotals(),
    kv.hgetall(`stats:${day}`),
    kv.hgetall("stats:total"),
    kv.smembers("stats:days"),
    kv.lrange("wins", 0, 49),
    drawEntries(),
    kv.get(`lbaward:${day}`),
    kv.get("setting:teams"),
    kv.get("draw:winner"),
    kv.smembers("photos:live"),
  ]);
  const perDay: Record<string, Record<string, string>> = {};
  for (const d of days.sort().slice(-7)) perDay[d] = d === day ? statsToday : await kv.hgetall(`stats:${d}`);
  return {
    day,
    backend: { kv: kvBackend, photos: photoBackend },
    gifts,
    leaderboard: lb,
    allTime,
    awardedId: award,
    votes,
    stats: { today: statsToday, total: statsTotal, perDay },
    wins: wins.map((w) => JSON.parse(w) as { at: number; gift: string; day: string }),
    draw,
    drawWinner: drawWinner ? (JSON.parse(drawWinner) as DrawEntry) : null,
    teams: teams ? Number(teams) : null,
    livePhotos: livePhotos.length,
  };
}
