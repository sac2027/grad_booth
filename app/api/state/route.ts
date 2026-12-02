import { kv, kvBackend } from "@/lib/server/kv";
import { topToday } from "@/lib/server/game";
import { voteTotals } from "@/lib/server/votes";
import { guarded, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Everything the home screen + attract loop need, in one small request. */
export async function GET() {
  return guarded(async () => {
    const [top, votes, teams] = await Promise.all([topToday(1), voteTotals(), kv.get("setting:teams")]);
    return json({
      topScore: top[0]?.score ?? null,
      topName: top[0]?.name ?? null,
      votes,
      teams: teams ? Number(teams) : null,
      backend: kvBackend,
    });
  });
}
