import { isAdmin } from "@/lib/server/auth";
import { adminSnapshot } from "@/lib/server/admin";
import { sweepPhotos } from "@/lib/server/photos";
import { guarded, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  return guarded(async () => {
    await sweepPhotos().catch(() => undefined); // cleanup on admin load, per the privacy rules
    return json(await adminSnapshot());
  });
}
