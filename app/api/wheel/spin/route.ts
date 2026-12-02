import { kv } from "@/lib/server/kv";
import { pickGift } from "@/lib/server/gifts";
import { count } from "@/lib/server/stats";
import { body, guarded, json } from "@/lib/server/http";

/** The server decides the prize; the wheel only animates to it. */
export async function POST(req: Request) {
  return guarded(async () => {
    const b = await body<{ token: string }>(req);
    if (!b.token || !(await kv.getdel(`spin:${b.token}`))) return json({ error: "token" }, 401);
    const result = await pickGift();
    if (!result) return json({ empty: true });
    await count("spin");
    return json({ gift: { id: result.gift.id, name: result.gift.name } });
  });
}
