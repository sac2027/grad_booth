import { clearAdminSession } from "@/lib/server/auth";
import { json } from "@/lib/server/http";

export async function POST() {
  await clearAdminSession();
  return json({ ok: true });
}
