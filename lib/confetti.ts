"use client";
import confetti from "canvas-confetti";

const COLORS = ["#F8C53C", "#47B5AE", "#F2EADA", "#9B7BEA", "#F08A24"];

export function celebrate(power: "small" | "big" = "big") {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const count = power === "big" ? 160 : 70;
  confetti({ particleCount: count, spread: 80, startVelocity: 48, origin: { x: 0.35, y: 0.6 }, colors: COLORS, disableForReducedMotion: true });
  setTimeout(() => confetti({ particleCount: count * 0.6, spread: 100, origin: { x: 0.7, y: 0.55 }, colors: COLORS, disableForReducedMotion: true }), 180);
}
