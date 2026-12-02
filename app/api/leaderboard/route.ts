import { topAllTime, topToday } from "@/lib/server/game";
import { guarded, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return guarded(async () => {
    const [today, allTime] = await Promise.all([topToday(10), topAllTime(3)]);
    return json({ today, allTime });
  });
}
