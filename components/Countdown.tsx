"use client";
import { deadlineMs } from "@/lib/config";
import { t } from "@/lib/content";
import { useNow } from "./useNow";

export function useCountdown() {
  const now = useNow();
  if (now === null) return { ready: false as const };
  const left = Math.max(0, deadlineMs() - now);
  const s = Math.floor(left / 1000);
  return {
    ready: true as const,
    closed: left <= 0,
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Units read right-to-left: days first (rightmost), seconds last. */
export function Countdown({ size = "sm", tone = "night" }: { size?: "sm" | "lg"; tone?: "night" | "cream" }) {
  const c = useCountdown();
  const big = size === "lg";
  const ink = tone === "night" ? "text-night" : "text-cream";
  const sub = tone === "night" ? "text-night/60" : "text-cream/70";
  if (!c.ready) return <div className={big ? "h-36" : "h-12"} />;
  if (c.closed) return <p className={`font-bold ${ink} ${big ? "text-5xl" : "text-base"}`}>{t.closed}</p>;
  const cells: [number, string][] = [[c.d, t.units.d], [c.h, t.units.h], [c.m, t.units.m], [c.s, t.units.s]];
  return (
    <div className={`flex items-start ${big ? "gap-6" : "gap-2"}`} role="timer" aria-live="off">
      {cells.map(([v, label], i) => (
        <div key={label} className="flex items-start">
          <div className="flex flex-col items-center">
            <span className={`num font-black leading-none ${ink} ${big ? "text-[7.5rem]" : "text-[1.6rem]"}`}>{pad(v)}</span>
            <span className={`mt-1 font-semibold ${sub} ${big ? "text-2xl" : "text-[0.7rem]"}`}>{label}</span>
          </div>
          {i < 3 && <span className={`font-black ${sub} ${big ? "mx-1 text-7xl leading-[1.2]" : "mx-0.5 text-xl leading-[1.1]"}`}>:</span>}
        </div>
      ))}
    </div>
  );
}
