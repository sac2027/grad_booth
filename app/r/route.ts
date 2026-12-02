import { NextResponse } from "next/server";
import { count } from "@/lib/server/stats";
import { config } from "@/lib/config";

const SOURCES = new Set(["booth", "home", "photo", "phone", "game", "vote", "wheel", "quiz", "attract", "poster"]);

/** Counting redirect: every register CTA and QR goes through here. */
export async function GET(req: Request) {
  const src = new URL(req.url).searchParams.get("src") || "direct";
  await Promise.race([count("reg_scan", SOURCES.has(src) ? src : "other"), new Promise((r) => setTimeout(r, 1200))]);
  return NextResponse.redirect(config.registrationUrl, { status: 302, headers: { "Cache-Control": "no-store" } });
}
