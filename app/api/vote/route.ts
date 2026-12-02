import { kv } from "@/lib/server/kv";
import { count } from "@/lib/server/stats";
import { voteTotals } from "@/lib/server/votes";
import { vote } from "@/lib/content";
import { body, guarded, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return guarded(async () => json(await voteTotals()));
}

export async function POST(req: Request) {
  return guarded(async () => {
    const b = await body<{ option: string }>(req);
    if (!vote.options.some((o) => o.id === b.option)) return json({ error: "bad option" }, 400);
    await kv.hincrby("votes", b.option!, 1);
    await count("vote");
    return json(await voteTotals());
  });
}
