"use client";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { attract, fmt, vote } from "@/lib/content";
import { config, regHref } from "@/lib/config";
import { Wordmark } from "./Wordmark";
import { QR } from "./QR";
import { Countdown, useCountdown } from "./Countdown";
import { useBoothState } from "./useBoothState";

type Slide = { key: string; render: () => React.ReactNode };

/** Full-screen loop shown after 40 s idle. Any touch wakes the kiosk to the home screen. */
export function Attract({ onWake }: { onWake: () => void }) {
  const { state } = useBoothState(15000);
  const cd = useCountdown();
  const closed = cd.ready && cd.closed;

  const slides = useMemo<Slide[]>(() => {
    const s: Slide[] = attract.slides
      .filter((x) => !(x.countdown && closed))
      .map((x, i) => ({
        key: `s${i}`,
        render: () => (
          <>
            <p className="max-w-[16ch] text-balance text-[clamp(3rem,7vw,6rem)] font-black leading-[1.15]">
              {x.big}
              {x.prize && (
                <span className="mt-4 block text-[1.5em] text-gold">
                  <bdi dir="ltr" className="num">{config.prize}</bdi>
                </span>
              )}
            </p>
            {x.countdown && <div className="mt-8"><Countdown size="lg" tone="cream" /></div>}
            <p className="mt-6 text-[clamp(1.4rem,2.6vw,2.2rem)] font-semibold text-cream/80">{x.small}</p>
          </>
        ),
      }));
    const v = state?.votes;
    if (v && v.total >= 5) {
      const leader = vote.options.reduce((a, b) => ((v.counts[b.id] ?? 0) > (v.counts[a.id] ?? 0) ? b : a));
      s.splice(2, 0, {
        key: "votes",
        render: () => (
          <>
            <p className="text-[clamp(1.6rem,3vw,2.6rem)] font-bold text-cream/80">{attract.votesTitle}</p>
            <p className="mt-5 max-w-[18ch] text-balance text-[clamp(2.6rem,5.6vw,4.8rem)] font-black leading-[1.2]">
              {attract.votesLive(fmt(v.total), leader.short)}
            </p>
          </>
        ),
      });
    }
    if (state?.teams && state.teams > 0 && !closed) {
      s.splice(4, 0, {
        key: "teams",
        render: () => <p className="max-w-[16ch] text-balance text-[clamp(3rem,7vw,6rem)] font-black leading-[1.15]">{attract.teams(fmt(state.teams!))}</p>,
      });
    }
    s.push({
      key: "touch",
      render: () => (
        <>
          <Wordmark className="text-[clamp(4rem,10vw,8rem)]" />
          <p className="mt-10 text-[clamp(2.4rem,5vw,4rem)] font-black">{attract.touch}</p>
        </>
      ),
    });
    return s;
  }, [state, closed]);

  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => n + 1), 4200);
    return () => clearInterval(id);
  }, []);
  const slide = slides[i % slides.length];

  return (
    <motion.div
      className="kiosk fixed inset-0 z-[60] overflow-hidden bg-deep text-cream"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.6 } }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      onPointerDown={(e) => { e.preventDefault(); onWake(); }}
      role="button"
      aria-label={attract.touch}
    >
      <div className="absolute inset-0 animate-[kenburns_24s_ease-in-out_infinite_alternate]">
        <Image src="/brand/crowd-land.jpg" alt="" fill priority className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(26,4,56,0.72),rgba(18,0,53,0.92))]" />
      <Image src="/brand/shard1.webp" alt="" width={321} height={479} className="absolute -top-8 -right-8 w-64 opacity-90" />
      <Image src="/brand/shard2.webp" alt="" width={377} height={461} className="absolute -bottom-10 -left-10 w-72 rotate-180 opacity-80" />

      <div className="relative flex h-full flex-col items-center justify-center px-12 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.key}
            className="flex flex-col items-center"
            initial={{ opacity: 0, filter: "blur(10px)", transform: "translateY(16px)" }}
            animate={{ opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" }}
            exit={{ opacity: 0, filter: "blur(8px)", transform: "translateY(-10px)" }}
            transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
          >
            {slide.render()}
          </motion.div>
        </AnimatePresence>
      </div>

      {!closed && (
        <div className="absolute bottom-8 left-8 flex items-center gap-4 rounded-[26px] bg-paper p-4 pe-6 text-night shadow-lift">
          <div className="rounded-xl bg-white p-2"><QR path={regHref("attract")} size={120} /></div>
          <p className="max-w-[9ch] text-xl font-black leading-snug">امسح وسجّل فريقك</p>
        </div>
      )}
      <div className="absolute bottom-10 right-10 flex items-center gap-3 text-xl font-bold text-cream/90">
        <span className="relative flex h-5 w-5">
          <span className="absolute inset-0 animate-[pulse-ring_1.6s_ease-out_infinite] rounded-full bg-gold" />
          <span className="relative h-5 w-5 rounded-full bg-gold" />
        </span>
        {attract.touch}
      </div>
    </motion.div>
  );
}
