import "server-only";
import { kv } from "./kv";
import { vote } from "@/lib/content";

export async function voteTotals() {
  const raw = await kv.hgetall("votes");
  const counts = Object.fromEntries(vote.options.map((o) => [o.id, Number(raw[o.id] ?? 0)])) as Record<string, number>;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { counts, total };
}
