import { lastPhoto, testRoutesEnabled } from "@/lib/server/testing";
import { json } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!testRoutesEnabled()) return json({ error: "not found" }, 404);
  return json({ id: lastPhoto() });
}
