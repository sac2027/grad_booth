import { after } from "next/server";
import { deletePhoto, fetchPhoto, GRACE_MS, photoStatus } from "@/lib/server/photos";
import { count } from "@/lib/server/stats";
import { guarded, json } from "@/lib/server/http";

export const maxDuration = 90;
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return guarded(async () => {
    const { id } = await params;
    const res = await fetchPhoto(id);
    if (!res) return json({ error: "gone" }, 410);
    if (res.firstFetch) {
      await count("photo_download");
      // Delete once the grace period ends, even if nobody comes back.
      after(async () => {
        await new Promise((r) => setTimeout(r, GRACE_MS + 500));
        await photoStatus(id);
      });
    }
    return new Response(new Uint8Array(res.bytes), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="GradXThon.jpg"`,
        "X-Robots-Tag": "noindex",
      },
    });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return guarded(async () => {
    const { id } = await params;
    await deletePhoto(id);
    return json({ ok: true });
  });
}
