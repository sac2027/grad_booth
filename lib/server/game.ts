import "server-only";
import { kv } from "./kv";
import { today } from "./stats";

export type LbEntry = { id: string; name: string; score: number; at: number };

export async function topToday(n = 10, day = today()) {
  const top = await kv.ztop(`lb:${day}`, n);
  if (!top.length) return [] as LbEntry[];
  const meta = await kv.hgetall(`lbmeta:${day}`);
  return top.map(({ member, score }) => {
    const m = meta[member] ? (JSON.parse(meta[member]) as Omit<LbEntry, "id" | "score">) : { name: "؟", at: 0 };
    return { id: member, score, name: m.name, at: m.at };
  });
}

export async function topAllTime(n = 3) {
  const top = await kv.ztop("lb:all", n);
  const meta = await kv.hgetall("lbmeta:all");
  return top.map(({ member, score }) => {
    const m = meta[member] ? (JSON.parse(meta[member]) as { name: string; at: number }) : { name: "؟", at: 0 };
    return { id: member, score, name: m.name, at: m.at };
  });
}

/**
 * Plausibility: at most ~1.6 items reach the player per second at peak spawn rate,
 * a golden cap is +5 and rare. Generous ceiling = 14 points per elapsed second + 40.
 */
export function plausible(score: number, elapsedMs: number) {
  if (!Number.isInteger(score) || score < 0) return false;
  const secs = Math.min(elapsedMs, 35_000) / 1000;
  return score <= Math.floor(secs * 14 + 40);
}
