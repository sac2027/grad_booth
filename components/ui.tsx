"use client";
import { forwardRef } from "react";
import { play } from "@/lib/sound";

type Variant = "gold" | "cream" | "ghost" | "teal" | "danger";
const styles: Record<Variant, string> = {
  gold: "bg-gold text-night shadow-glow-gold",
  cream: "bg-cream text-night shadow-lift",
  teal: "bg-teal text-night shadow-glow-teal",
  ghost: "bg-cream/10 text-cream ring-1 ring-inset ring-cream/25",
  danger: "bg-transparent text-cream ring-1 ring-inset ring-danger/70",
};

export const Btn = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "md" | "lg" }>(
  function Btn({ variant = "cream", size = "md", className = "", onClick, children, ...rest }, ref) {
    return (
      <button
        ref={ref}
        onClick={(e) => { play("tap"); onClick?.(e); }}
        className={`press inline-flex items-center justify-center gap-3 rounded-[20px] font-extrabold disabled:opacity-50 ${size === "lg" ? "h-[76px] px-9 text-2xl" : "h-16 px-7 text-xl"} ${styles[variant]} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  },
);

export function Toast({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-6 z-[70] flex justify-center">
      <div className="rounded-2xl bg-cream px-6 py-4 text-xl font-extrabold text-night shadow-lift">{children}</div>
    </div>
  );
}
