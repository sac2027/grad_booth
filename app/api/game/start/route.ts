import { randomBytes } from "node:crypto";
import { kv } from "@/lib/server/kv";
import { count } from "@/lib/server/stats";
import { guarded, json } from "@/lib/server/http";

export async function POST() {
  return guarded(async () => {
    const token = randomBytes(16).toString("base64url");
    await kv.set(`game:${token}`, String(Date.now()), 300);
    await count("game_played");
    return json({ token });
  });
}
