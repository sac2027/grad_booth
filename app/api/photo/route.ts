import { savePhoto, sweepPhotos } from "@/lib/server/photos";
import { rememberLastPhoto } from "@/lib/server/testing";
import { guarded, json } from "@/lib/server/http";

export const maxDuration = 30;
const MAX_BYTES = 4 * 1024 * 1024;

/** Kiosk uploads the composed JPEG only after the visitor taps "download". */
export async function POST(req: Request) {
  return guarded(async () => {
    if (req.headers.get("content-type") !== "image/jpeg") return json({ error: "type" }, 415);
    const buf = Buffer.from(await req.arrayBuffer());
    if (!buf.length || buf.length > MAX_BYTES) return json({ error: "size" }, 413);
    if (buf[0] !== 0xff || buf[1] !== 0xd8) return json({ error: "type" }, 415);
    void sweepPhotos().catch(() => undefined); // opportunistic cleanup, no cron needed
    const id = await savePhoto(buf);
    rememberLastPhoto(id);
    return json({ id });
  });
}
