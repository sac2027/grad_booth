import { photoStatus } from "@/lib/server/photos";
import { testRoutesEnabled } from "@/lib/server/testing";
import { json } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** Evaluates the TTL/grace rules as if `offset` ms had passed (and deletes if a rule says so). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!testRoutesEnabled()) return json({ error: "not found" }, 404);
  const offset = Number(new URL(req.url).searchParams.get("offset") || 0);
  return json(await photoStatus((await params).id, Date.now() + offset));
}
