import { photoExistsInStorage } from "@/lib/server/photos";
import { testRoutesEnabled } from "@/lib/server/testing";
import { json } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function GET(_r: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!testRoutesEnabled()) return json({ error: "not found" }, 404);
  return json({ exists: await photoExistsInStorage((await params).id) });
}
