import "server-only";
import { NextResponse } from "next/server";

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Runs a handler; any KV/network failure becomes a 503 the client knows how to degrade from. */
export async function guarded(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (e) {
    console.error("[api]", e instanceof Error ? e.message : "error");
    return json({ error: "unavailable" }, 503);
  }
}

export async function body<T>(req: Request): Promise<Partial<T>> {
  try { return (await req.json()) as Partial<T>; } catch { return {}; }
}
