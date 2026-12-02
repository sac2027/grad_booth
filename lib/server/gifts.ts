import "server-only";
import { randomInt } from "node:crypto";
import { kv } from "./kv";
import { today } from "./stats";

export type Gift = { id: string; name: string; weight: number; active: boolean };
export type GiftWithQty = Gift & { qty: number };

export async function listGifts(): Promise<GiftWithQty[]> {
  const [meta, qty] = await Promise.all([kv.hgetall("gifts"), kv.hgetall("gifts:qty")]);
  return Object.values(meta)
    .map((raw) => JSON.parse(raw) as Gift)
    .map((g) => ({ ...g, qty: Math.max(0, Number(qty[g.id] ?? 0)) }))
    .sort((a, b) => a.name.localeCompare(b.name, "ar"));
}

export const spinnable = (gifts: GiftWithQty[]) => gifts.filter((g) => g.active && g.qty > 0 && g.weight > 0);

/** Weighted by remaining quantity × weight. Never returns an item with 0 stock. */
export async function pickGift(): Promise<{ gift: GiftWithQty; segments: GiftWithQty[] } | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const segments = spinnable(await listGifts());
    if (!segments.length) return null;
    const total = segments.reduce((s, g) => s + g.qty * g.weight, 0);
    let roll = randomInt(0, Math.max(1, Math.floor(total * 1000))) / 1000;
    let gift = segments[segments.length - 1];
    for (const g of segments) {
      roll -= g.qty * g.weight;
      if (roll < 0) { gift = g; break; }
    }
    const left = await kv.hincrby("gifts:qty", gift.id, -1);
    if (left >= 0) {
      await kv.lpush("wins", JSON.stringify({ at: Date.now(), day: today(), gift: gift.name, giftId: gift.id }));
      return { gift: { ...gift, qty: left }, segments };
    }
    await kv.hincrby("gifts:qty", gift.id, 1); // lost a race; undo and retry
  }
  return null;
}
