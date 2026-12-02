import "server-only";
import { kv } from "./kv";
import { env } from "./env";
import { dayKey } from "@/lib/day";

export const EVENTS = ["photo_taken", "photo_download", "game_played", "vote", "spin", "reg_scan", "quiz_done"] as const;
export type StatEvent = (typeof EVENTS)[number];

export const today = () => dayKey(Date.now(), env.dayResetHour);

/** Anonymous counter: per day and total. Never throws. */
export async function count(event: StatEvent, extra?: string) {
  try {
    const d = today();
    await Promise.all([
      kv.hincrby(`stats:${d}`, event, 1),
      kv.hincrby("stats:total", event, 1),
      extra ? kv.hincrby(`stats:${d}`, `${event}:${extra}`, 1) : Promise.resolve(0),
      extra ? kv.hincrby("stats:total", `${event}:${extra}`, 1) : Promise.resolve(0),
      kv.sadd("stats:days", d),
    ]);
  } catch {
    /* counting is best effort */
  }
}
