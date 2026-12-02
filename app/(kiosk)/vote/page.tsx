"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { fmt, vote, type VoteId } from "@/lib/content";
import { api, localCache, postOrQueue } from "@/lib/api";
import { play } from "@/lib/sound";
import { Icon } from "@/components/Icons";
import { RegisterCTA } from "@/components/Shell";

type Totals = { counts: Record<string, number>; total: number };
const ICONS: Record<VoteId, (p: { className?: string }) => React.ReactElement> = {
  parking: Icon.Car,
  wait54: Icon.Hourglass,
  instructions: Icon.Document,
  gates: Icon.Gate,
  family: Icon.Family,
  exit: Icon.Stadium,
};
const ease = [0.23, 1, 0.32, 1] as const;

export default function VotePage() {
  const [picked, setPicked] = useState<VoteId | null>(null);
  const [already, setAlready] = useState(false);
  const [totals, setTotals] = useState<Totals | null>(null);

  useEffect(() => {
    try {
      const v = sessionStorage.getItem("gx_voted") as VoteId | null;
      if (v) { setPicked(v); setAlready(true); }
    } catch { /* ignore */ }
    const cached = localCache.get<Totals>("votes");
    if (cached) setTotals(cached);
    void api<Totals>("/api/vote").then((r) => { if (r.ok) { setTotals(r.data); localCache.set("votes", r.data); } });
  }, []);

  const cast = async (id: VoteId) => {
    if (picked) return;
    play("catch");
    setPicked(id);
    try { sessionStorage.setItem("gx_voted", id); } catch { /* ignore */ }
    // Optimistic: show our vote immediately, then reconcile with the server.
    setTotals((t) => {
      const base = t ?? { counts: {}, total: 0 };
      return { counts: { ...base.counts, [id]: (base.counts[id] ?? 0) + 1 }, total: base.total + 1 };
    });
    const r = await postOrQueue("/api/vote", { option: id });
    if (r.ok) { setTotals(r.data as Totals); localCache.set("votes", r.data); }
  };

  return (
    <div className="flex h-full flex-col gap-5 px-6 pb-6">
      <div>
        <h1 className="text-[clamp(2.2rem,4vw,3.4rem)] font-black leading-tight">{vote.title}</h1>
        <p className="mt-1 text-xl font-semibold text-cream/80">{vote.sub}</p>
      </div>
      <AnimatePresence mode="wait">
        {!picked ? (
          <motion.div
            key="options"
            className="grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-4 max-md:grid-cols-2"
            exit={{ opacity: 0, transform: "scale(0.98)", transition: { duration: 0.15 } }}
          >
            {vote.options.map((o, i) => {
              const I = ICONS[o.id];
              return (
                <motion.button
                  key={o.id}
                  onClick={() => cast(o.id)}
                  className="press flex flex-col items-start justify-between gap-4 rounded-[26px] bg-night/80 p-6 text-start ring-1 ring-cream/15"
                  initial={{ opacity: 0, transform: "translateY(10px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  transition={{ delay: i * 0.04, duration: 0.35, ease }}
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gold/15 text-gold">
                    <I className="h-9 w-9" />
                  </span>
                  <span className="text-balance text-[clamp(1.25rem,2vw,1.65rem)] font-extrabold leading-snug">{o.label}</span>
                </motion.button>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="results"
            className="grid min-h-0 flex-1 grid-cols-[1.25fr_1fr] gap-6 max-md:grid-cols-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Results totals={totals} picked={picked} already={already} />
            <Payoff picked={picked} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Results({ totals, picked, already }: { totals: Totals | null; picked: VoteId; already: boolean }) {
  const total = totals?.total ?? 0;
  const max = Math.max(1, ...vote.options.map((o) => totals?.counts[o.id] ?? 0));
  const sorted = [...vote.options].sort((a, b) => (totals?.counts[b.id] ?? 0) - (totals?.counts[a.id] ?? 0));
  return (
    <div className="flex flex-col gap-3 rounded-[28px] bg-night/70 p-6 ring-1 ring-cream/15">
      <div className="flex items-baseline justify-between">
        <p className="text-lg font-bold text-cream/80">{already ? vote.already : ""}</p>
        <p className="text-lg font-bold text-cream/80">
          <span className="num text-2xl font-black text-cream">{fmt(total)}</span> صوت
        </p>
      </div>
      <ul className="flex flex-1 flex-col justify-around gap-2">
        {sorted.map((o, i) => {
          const n = totals?.counts[o.id] ?? 0;
          const pct = total ? Math.round((n / total) * 100) : 0;
          const mine = o.id === picked;
          const I = ICONS[o.id];
          return (
            <li key={o.id} className="flex items-center gap-3">
              <I className={`h-7 w-7 shrink-0 ${mine ? "text-gold" : "text-cream/70"}`} />
              <div className="flex-1">
                <div className="mb-1 flex justify-between text-base font-bold">
                  <span className={mine ? "text-gold" : "text-cream"}>{o.short}{mine && <span className="ms-2 rounded-full bg-gold px-2 py-0.5 text-xs font-black text-night">صوتك</span>}</span>
                  <span className="num">{pct}%</span>
                </div>
                {/* Bars grow from the right (RTL start). */}
                <div className="h-4 overflow-hidden rounded-full bg-cream/10">
                  <motion.div
                    className={`h-full rounded-full ${mine ? "bg-gold" : "bg-teal"}`}
                    initial={{ width: "0%" }}
                    animate={{ width: `${(n / max) * 100}%` }}
                    transition={{ delay: 0.1 + i * 0.06, duration: 0.8, ease }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Payoff({ picked }: { picked: VoteId }) {
  const opt = vote.options.find((o) => o.id === picked)!;
  return (
    <motion.div
      className="flex flex-col justify-between gap-5 rounded-[28px] bg-paper p-7 text-night shadow-lift"
      initial={{ opacity: 0, transform: "translateY(14px)" }}
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      transition={{ delay: 0.5, duration: 0.45, ease }}
    >
      <div className="flex flex-col gap-3">
        <p className="text-lg font-bold text-night/60">{vote.yourPick}: {opt.label}</p>
        <p className="text-balance text-[clamp(1.8rem,3vw,2.5rem)] font-black leading-snug">{vote.payoff[opt.track]}</p>
      </div>
      <p className="text-xl font-bold leading-relaxed text-night/80">{vote.closing}</p>
      <div className="[&_button]:w-full">
        <RegisterCTA src="vote" />
      </div>
    </motion.div>
  );
}
