import { count } from "@/lib/server/stats";
import { body, guarded, json } from "@/lib/server/http";

const CLIENT_EVENTS = new Set(["photo_taken", "quiz_done"]);

export async function POST(req: Request) {
  return guarded(async () => {
    const b = await body<{ event: string; extra?: string }>(req);
    if (!b.event || !CLIENT_EVENTS.has(b.event)) return json({ error: "bad event" }, 400);
    const extra = typeof b.extra === "string" && /^[a-z]{1,12}$/.test(b.extra) ? b.extra : undefined;
    await count(b.event as "photo_taken", extra);
    return json({ ok: true });
  });
}
