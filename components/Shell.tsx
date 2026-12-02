"use client";
import Image from "next/image";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { config, regHref, type RegSource } from "@/lib/config";
import { t } from "@/lib/content";
import { play, setMuted, unlockAudio } from "@/lib/sound";
import { flushQueue } from "@/lib/api";
import { Icon } from "./Icons";
import { QR } from "./QR";
import { Countdown, useCountdown } from "./Countdown";
import { Wordmark } from "./Wordmark";
import { ScrollArea } from "./ScrollArea";

type ShellCtx = { openRegister: (src?: RegSource) => void };
const Ctx = createContext<ShellCtx>({ openRegister: () => {} });
export const useShell = () => useContext(Ctx);

/** Fired after `config.idleSeconds` without a touch; the booth resets to its start screen. */
export const IDLE_EVENT = "gx:idle";

/**
 * Kiosk layout: registration QR pass on the left, the photo booth fills the rest.
 */
export function Shell({ children }: { children: React.ReactNode }) {
  const [muted, setMutedState] = useState(false);
  const [sheet, setSheet] = useState<RegSource | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const armIdle = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setSheet(null);
      window.dispatchEvent(new Event(IDLE_EVENT));
    }, config.idleSeconds * 1000);
  }, []);

  useEffect(() => {
    try { const m = localStorage.getItem("gx_muted") === "1"; setMutedState(m); setMuted(m); } catch { /* ignore */ }
    const onActivity = () => { unlockAudio(); armIdle(); };
    window.addEventListener("pointerdown", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity);
    window.addEventListener("online", flushQueue);
    armIdle();
    void flushQueue();
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("online", flushQueue);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [armIdle]);

  const toggleMute = () => {
    const m = !muted;
    setMutedState(m);
    setMuted(m);
    try { localStorage.setItem("gx_muted", m ? "1" : "0"); } catch { /* ignore */ }
    if (!m) play("tap");
  };

  const ctx: ShellCtx = { openRegister: (src = "booth") => { play("tap"); setSheet(src); } };

  return (
    <Ctx.Provider value={ctx}>
      <div className="kiosk backdrop-crowd relative grid h-dvh w-full grid-cols-1 grid-rows-[1fr_auto] overflow-hidden md:grid-cols-[1fr_auto] md:grid-rows-1">
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
          <Image src="/brand/shard1.webp" alt="" width={321} height={479} className="absolute -top-6 -right-10 w-40 opacity-70 md:w-48" priority />
        </div>
        <ScrollArea as="main" className="z-10 md:col-start-1 md:row-start-1">{children}</ScrollArea>
        <Ticket onRegister={() => ctx.openRegister("booth")} muted={muted} onToggleMute={toggleMute} />
      </div>
      <AnimatePresence>{sheet && <RegisterSheet src={sheet} onClose={() => setSheet(null)} />}</AnimatePresence>
    </Ctx.Provider>
  );
}

/** The registration pass: always visible on the left, cream paper, printed QR. */
function Ticket({ onRegister, muted, onToggleMute }: { onRegister: () => void; muted: boolean; onToggleMute: () => void }) {
  const c = useCountdown();
  const closed = c.ready && c.closed;
  return (
    <aside className="relative z-20 md:col-start-2 md:row-start-1 md:p-4 md:ps-0">
      {/* Phone / narrow: compact bottom strip */}
      <div className="flex items-center justify-between gap-3 bg-paper px-4 py-3 text-night md:hidden">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-night/60">{t.countdownLabel}</p>
          <Countdown />
        </div>
        <button onClick={onRegister} className="press h-14 shrink-0 rounded-2xl bg-night px-5 text-lg font-extrabold text-cream">
          {closed ? t.closed : t.registerShort}
        </button>
      </div>

      {/* Tablet / laptop: ticket */}
      <ScrollArea tone="night" className="hidden h-full w-[280px] overflow-hidden rounded-[30px] bg-paper text-night shadow-lift md:block lg:w-[320px]">
      <div className="relative flex min-h-full flex-col">
        <div className="flex flex-col items-center gap-4 px-6 pt-7 pb-6 text-center">
          <Wordmark className="text-[2.1rem]" tone="night" />
          <p className="text-[1.9rem] font-black leading-tight">{closed ? t.closed : t.registerNow}</p>
          {!closed && (
            <>
              <button onClick={onRegister} aria-label={t.scanToRegister} className="press rounded-[22px] bg-white p-3.5 ring-1 ring-night/10">
                <QR path={regHref("booth")} size={210} />
              </button>
              <p className="text-base font-bold text-night/75">{t.scanToRegister}</p>
            </>
          )}
        </div>
        <div className="relative h-0 border-t-[3px] border-dashed border-night/20">
          <span className="absolute -top-[13px] -right-[13px] h-6 w-6 rounded-full bg-deep" />
          <span className="absolute -top-[13px] -left-[13px] h-6 w-6 rounded-full bg-deep" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-between gap-4 px-5 pt-5 pb-5 text-center">
          <div className="flex flex-col items-center gap-2">
            {!closed && <p className="text-sm font-bold text-night/60">{t.countdownLabel}</p>}
            {closed ? <p className="text-sm font-semibold text-night/70">{t.closedSub}</p> : <Countdown />}
          </div>
          <p className="text-[0.95rem] font-bold leading-relaxed text-night/75">
            هاكاثون بمسارين، تقني واستشاري
            <br />
            جوائز تصل إلى <bdi dir="ltr" className="num font-black text-night">{config.prize}</bdi> ريال
          </p>
          <div className="flex w-full items-center justify-between gap-3">
            <p className="text-start text-[0.8rem] font-semibold leading-relaxed text-night/65">
              {config.eventDates}
              <br />
              {config.eventPlace} · حضوري
            </p>
            <button
              onClick={onToggleMute}
              aria-label={t.sound}
              aria-pressed={!muted}
              className="press flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-night/[0.06] text-night"
            >
              {muted ? <Icon.SoundOff className="h-7 w-7" /> : <Icon.SoundOn className="h-7 w-7" />}
            </button>
          </div>
        </div>
      </div>
      </ScrollArea>
    </aside>
  );
}

function RegisterSheet({ src, onClose }: { src: RegSource; onClose: () => void }) {
  const c = useCountdown();
  return (
    <motion.div
      className="kiosk fixed inset-0 z-50 flex items-center justify-center bg-deep/80 p-6 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal
        aria-label={t.sheetTitle}
        className="relative flex w-full max-w-[640px] items-center gap-8 rounded-[32px] bg-paper p-8 text-night shadow-lift max-sm:flex-col"
        initial={{ opacity: 0, transform: "scale(0.96) translateY(12px)" }}
        animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
        exit={{ opacity: 0, transform: "scale(0.98)" }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rounded-3xl bg-white p-4 ring-1 ring-night/10">
          <QR path={regHref(src)} size={250} />
        </div>
        <div className="flex flex-1 flex-col gap-4">
          <h2 className="text-3xl font-black leading-tight">{c.ready && c.closed ? t.closed : t.sheetTitle}</h2>
          <p className="text-lg leading-relaxed text-night/75">{t.sheetBody}</p>
          <p className="text-base font-semibold text-night/70">{t.noTeam}</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <button onClick={onClose} className="press h-16 rounded-2xl bg-night px-7 text-lg font-extrabold text-cream">تم</button>
            <a href={regHref(src)} target="_blank" rel="noopener" className="press flex h-16 items-center rounded-2xl px-5 text-lg font-bold text-night underline decoration-2 underline-offset-[6px]">
              {t.orHere}
            </a>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Big CTA used at the end of the photo flow. */
export function RegisterCTA({ src, title, className = "" }: { src: RegSource; title?: string; className?: string }) {
  const { openRegister } = useShell();
  const c = useCountdown();
  const closed = c.ready && c.closed;
  return (
    <div className={`flex flex-wrap items-center gap-4 ${className}`}>
      {title && <p className="text-2xl font-extrabold leading-snug text-cream">{title}</p>}
      <button
        onClick={() => openRegister(src)}
        disabled={closed}
        className="press h-[72px] rounded-[22px] bg-gold px-9 text-2xl font-black text-night shadow-glow-gold disabled:opacity-60"
      >
        {closed ? t.closed : t.registerNow}
      </button>
    </div>
  );
}
