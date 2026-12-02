"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { config, regHref, type RegSource } from "@/lib/config";
import { t } from "@/lib/content";
import { play, setMuted, unlockAudio } from "@/lib/sound";
import { flushQueue } from "@/lib/api";
import { Icon } from "./Icons";
import { QR } from "./QR";
import { Countdown, useCountdown } from "./Countdown";
import { Attract } from "./Attract";
import { Wordmark } from "./Wordmark";

type ShellCtx = {
  muted: boolean;
  openRegister: (src?: RegSource) => void;
  /** Pages with long hands-off moments (e.g. a game in progress) can pause the idle timer. */
  setIdlePaused: (p: boolean) => void;
};
const Ctx = createContext<ShellCtx>({ muted: false, openRegister: () => {}, setIdlePaused: () => {} });
export const useShell = () => useContext(Ctx);

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [muted, setMutedState] = useState(false);
  const [attract, setAttract] = useState(false);
  const [sheet, setSheet] = useState<RegSource | null>(null);
  const idlePaused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const armIdle = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (idlePaused.current) return armIdle();
      setSheet(null);
      setAttract(true);
      try { sessionStorage.removeItem("gx_voted"); } catch { /* ignore */ }
      router.push("/");
    }, config.idleSeconds * 1000);
  }, [router]);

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

  const ctx: ShellCtx = {
    muted,
    openRegister: (src = "booth") => { play("tap"); setSheet(src); },
    setIdlePaused: (p) => { idlePaused.current = p; },
  };

  const isHome = pathname === "/";

  return (
    <Ctx.Provider value={ctx}>
      <div className="kiosk backdrop-crowd relative grid h-dvh w-full grid-cols-1 grid-rows-[auto_1fr_auto] overflow-hidden md:grid-cols-[1fr_auto] md:grid-rows-[auto_1fr]">
        <Shards />
        {/* Top bar */}
        <header className="relative z-10 flex items-center justify-between gap-4 px-6 pt-4 pb-1 md:col-start-1">
          {isHome ? (
            <Wordmark className="text-[2.7rem]" />
          ) : (
            <Link
              href="/"
              onClick={() => play("tap")}
              className="press flex h-16 items-center gap-3 rounded-2xl bg-cream px-6 text-xl font-extrabold text-night shadow-lift"
            >
              <Icon.Home className="h-7 w-7" strokeWidth={2.4} />
              {t.home}
            </Link>
          )}
          <div className="flex items-center gap-4">
            <div className="flex h-16 items-center gap-3 max-sm:hidden">
              <Image src="/brand/kfupm.png" alt="KFUPM" width={112} height={64} className="h-9 w-auto opacity-90" priority />
              <span className="h-8 w-px bg-cream/30" />
              <Image src="/brand/sac.png" alt="المجلس الطلابي" width={64} height={64} className="h-12 w-auto opacity-90" priority />
            </div>
            <button
              onClick={toggleMute}
              aria-label={t.sound}
              aria-pressed={!muted}
              className="press flex h-16 w-16 items-center justify-center rounded-2xl bg-cream/10 text-cream ring-1 ring-cream/20"
            >
              {muted ? <Icon.SoundOff className="h-7 w-7" /> : <Icon.SoundOn className="h-7 w-7" />}
            </button>
          </div>
        </header>

        <main className="relative z-10 min-h-0 overflow-hidden md:col-start-1 md:row-start-2">{children}</main>

        <Ticket onRegister={() => ctx.openRegister("booth")} />
      </div>

      <AnimatePresence>{sheet && <RegisterSheet src={sheet} onClose={() => setSheet(null)} />}</AnimatePresence>
      <AnimatePresence>
        {attract && (
          <Attract
            onWake={() => {
              setAttract(false);
              armIdle();
            }}
          />
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}

/** Holographic foil shards from the poster corners. */
function Shards() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
      <Image src="/brand/shard1.webp" alt="" width={321} height={479} className="absolute -top-6 -right-10 w-40 opacity-80 md:w-52" priority />
      <Image src="/brand/shard3.webp" alt="" width={351} height={461} className="absolute -bottom-10 left-[18%] w-40 rotate-180 opacity-50 md:w-48" />
    </div>
  );
}

/** The registration pass: always visible, cream paper, printed QR. */
function Ticket({ onRegister }: { onRegister: () => void }) {
  const c = useCountdown();
  const closed = c.ready && c.closed;
  return (
    <aside className="relative z-20 md:row-span-2 md:row-start-1 md:col-start-2 md:p-4 md:ps-0">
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

      {/* Tablet / laptop: ticket stub */}
      <div className="relative hidden h-full w-[214px] flex-col overflow-hidden rounded-[28px] bg-paper text-night shadow-lift md:flex lg:w-[244px]">
        <div className="flex flex-col items-center gap-3 px-5 pt-6 pb-5 text-center">
          <p className="text-[1.65rem] font-black leading-tight">{closed ? t.closed : t.registerNow}</p>
          {!closed && (
            <>
              <button onClick={onRegister} aria-label={t.scanToRegister} className="press rounded-2xl bg-white p-3 ring-1 ring-night/10">
                <QR path={regHref("booth")} size={150} />
              </button>
              <p className="text-sm font-semibold text-night/70">{t.scanToRegister}</p>
            </>
          )}
        </div>
        {/* Perforation */}
        <div className="relative mx-0 my-1 h-0 border-t-[3px] border-dashed border-night/20">
          <span className="absolute -top-[13px] -right-[13px] h-6 w-6 rounded-full bg-deep" />
          <span className="absolute -top-[13px] -left-[13px] h-6 w-6 rounded-full bg-deep" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-between gap-4 px-4 pt-5 pb-5 text-center">
          <div className="flex flex-col items-center gap-2">
            {!closed && <p className="text-xs font-bold text-night/60">{t.countdownLabel}</p>}
            {closed ? <p className="text-sm font-semibold text-night/70">{t.closedSub}</p> : <Countdown />}
          </div>
          <div className="flex w-full flex-col gap-3">
            {!closed && (
              <button onClick={onRegister} className="press h-16 w-full rounded-2xl bg-night text-xl font-extrabold text-cream shadow-lift">
                {t.registerShort}
              </button>
            )}
            <p className="text-[0.78rem] font-semibold leading-relaxed text-night/65">
              {config.eventDates}
              <br />
              {config.eventPlace} · حضوري
            </p>
          </div>
        </div>
      </div>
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

/** Big CTA used at the end of every flow. */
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
