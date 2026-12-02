"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Scroll container with an always-visible, draggable scrollbar.
 * iOS Safari ignores ::-webkit-scrollbar styling and hides native bars, so the bar is drawn here.
 * It only appears when the content is taller than the container.
 */
export function ScrollArea({
  children,
  className = "",
  tone = "gold",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "gold" | "night";
  as?: "div" | "main";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ top: number; height: number } | null>(null);
  const drag = useRef<{ y: number; scrollTop: number } | null>(null);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { scrollHeight: sh, clientHeight: ch, scrollTop: st } = el;
    if (sh <= ch + 2) { setBar(null); return; }
    const track = ch - 16;
    const height = Math.max(48, (ch / sh) * track);
    const top = 8 + (st / (sh - ch)) * (track - height);
    setBar({ top, height });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true, subtree: true });
    // Children resize (images, canvases) without DOM mutations: watch the first child too.
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener("scroll", measure, { passive: true });
    return () => { ro.disconnect(); mo.disconnect(); el.removeEventListener("scroll", measure); };
  }, [measure]);

  const onThumbDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, scrollTop: ref.current?.scrollTop ?? 0 };
  };
  const onThumbMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!drag.current || !el || !bar) return;
    const track = el.clientHeight - 16 - bar.height;
    const ratio = (el.scrollHeight - el.clientHeight) / Math.max(1, track);
    el.scrollTop = drag.current.scrollTop + (e.clientY - drag.current.y) * ratio;
  };
  const onTrackDown = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !bar) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const y = e.clientY - rect.top;
    el.scrollBy({ top: (y < bar.top ? -1 : 1) * el.clientHeight * 0.85, behavior: "smooth" });
  };

  const thumb = tone === "gold" ? "bg-gold" : "bg-night/45";
  const track = tone === "gold" ? "bg-cream/12" : "bg-night/10";

  return (
    <Tag className={`relative min-h-0 ${className}`}>
      <div ref={ref} className="no-native-scrollbar h-full overflow-x-hidden overflow-y-auto overscroll-contain">
        {children}
      </div>
      {bar && (
        // Physical left edge in RTL is the content's end; keep the bar on the left, away from the main text start.
        <div
          className={`absolute top-0 bottom-0 left-0.5 z-30 w-7 cursor-pointer`}
          onPointerDown={onTrackDown}
          aria-hidden
        >
          <div className={`absolute top-2 bottom-2 left-2.5 w-2 rounded-full ${track}`} />
          <div
            className={`absolute left-1.5 w-4 touch-none rounded-full ${thumb} shadow-lift`}
            style={{ top: bar.top, height: bar.height }}
            onPointerDown={onThumbDown}
            onPointerMove={onThumbMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          />
        </div>
      )}
    </Tag>
  );
}
