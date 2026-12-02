"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { config } from "@/lib/config";
import { wheel } from "@/lib/content";
import { postJSON } from "@/lib/api";
import { play } from "@/lib/sound";
import { celebrate } from "@/lib/confetti";
import { Btn } from "@/components/ui";
import { Icon } from "@/components/Icons";
import { RegisterCTA } from "@/components/Shell";

type Seg = { id: string; name: string };
type Phase = "locked" | "ready" | "spinning" | "won" | "empty" | "offline";
const COLORS = ["#573C88", "#47B5AE", "#F8C53C", "#311747", "#F2EADA", "#2B8A84", "#9B7BEA", "#F08A24"];
const INK: Record<string, string> = { "#F8C53C": "#1A0438", "#F2EADA": "#1A0438", "#47B5AE": "#1A0438", "#F08A24": "#1A0438", "#9B7BEA": "#1A0438" };
const MYSTERY: Seg[] = Array.from({ length: 8 }, (_, i) => ({ id: `m${i}`, name: "؟" }));
const ease = [0.23, 1, 0.32, 1] as const;

/** Repeat segments so the wheel always has at least 8 slices. */
function buildSlices(segs: Seg[]) {
  if (!segs.length) return MYSTERY;
  const out: Seg[] = [];
  while (out.length < 8) out.push(...segs);
  return out;
}

export default function WheelPage() {
  const [phase, setPhase] = useState<Phase>("locked");
  const [pinOpen, setPinOpen] = useState(false);
  const [segs, setSegs] = useState<Seg[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [won, setWon] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [tick, setTick] = useState(0);
  const rotRef = useRef(0);
  const slices = useMemo(() => buildSlices(phase === "locked" ? [] : segs), [segs, phase]);

  const onUnlocked = (t: string | null, s: Seg[], empty: boolean) => {
    setPinOpen(false);
    if (empty) { setPhase("empty"); return; }
    setToken(t);
    setSegs(s);
    setPhase("ready");
    play("go");
  };

  const spin = async () => {
    if (phase !== "ready" || !token) return;
    setPhase("spinning");
    play("spin");
    const r = await postJSON<{ gift?: Seg; empty?: boolean }>("/api/wheel/spin", { token });
    setToken(null);
    if (!r.ok) { setPhase("offline"); return; }
    if (r.data.empty || !r.data.gift) { setPhase("empty"); return; }
    const gift = r.data.gift;
    const matches = slices.map((s, i) => (s.id === gift.id ? i : -1)).filter((i) => i >= 0);
    const idx = matches.length ? matches[Math.floor(Math.random() * matches.length)] : 0;
    const a = 360 / slices.length;
    const center = idx * a + a / 2;
    const jitter = (Math.random() - 0.5) * a * 0.55;
    const from = rotRef.current;
    const to = from + 360 * 6 + ((((-center - from) % 360) + 360) % 360) + jitter;
    const dur = 5600;
    const t0 = performance.now();
    let lastSlice = Math.floor(from / a);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = (now: number) => {
      const t = Math.min(1, (now - t0) / (reduce ? 900 : dur));
      const k = 1 - Math.pow(1 - t, 4);
      const ang = from + (to - from) * k;
      rotRef.current = ang;
      setRotation(ang);
      const sl = Math.floor(ang / a);
      if (sl !== lastSlice) { lastSlice = sl; play("tick"); setTick((n) => n + 1); }
      if (t < 1) requestAnimationFrame(frame);
      else {
        setWon(gift.name);
        setPhase("won");
        play("win");
        celebrate("big");
      }
    };
    requestAnimationFrame(frame);
  };

  return (
    <div className="grid h-full grid-cols-[auto_1fr] items-center gap-10 px-6 pb-6 max-lg:gap-6 max-md:grid-cols-1">
      <WheelSvg slices={slices} rotation={rotation} tick={tick} idle={phase === "locked"} />

      <div className="flex min-w-0 max-w-[460px] flex-col gap-5">
        <h1 className="text-[clamp(2.2rem,3.6vw,3rem)] font-black leading-tight">{wheel.title}</h1>
        <AnimatePresence mode="wait">
          <motion.div
            key={phase}
            className="flex flex-col gap-5"
            initial={{ opacity: 0, transform: "translateY(10px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.3, ease }}
          >
            {phase === "locked" && (
              <>
                <p className="text-[clamp(1.5rem,2.4vw,1.9rem)] font-black leading-snug">{wheel.locked}</p>
                <p className="text-xl leading-relaxed text-cream/85">{wheel.lockedSub}</p>
                <RegisterCTA src="wheel" />
              </>
            )}
            {(phase === "ready" || phase === "spinning") && (
              <>
                <p className="text-[2rem] font-black">{wheel.ready}</p>
                <Btn variant="gold" size="lg" onClick={spin} disabled={phase === "spinning"} className="h-24 text-[2rem]">
                  {phase === "spinning" ? wheel.spinning : wheel.spin}
                </Btn>
              </>
            )}
            {phase === "won" && won && (
              <div className="flex flex-col gap-4 rounded-[28px] bg-paper p-7 text-night shadow-lift">
                <p className="text-xl font-extrabold text-night/70">{wheel.won}</p>
                <p className="text-balance text-[2.6rem] font-black leading-tight">{won}</p>
                <p className="text-lg font-semibold leading-relaxed text-night/80">{wheel.handover}</p>
                <p className="text-lg font-bold text-teal-deep">{wheel.luck}</p>
                <Btn variant="cream" className="!bg-night !text-cream" onClick={() => { setWon(null); setPhase("locked"); }}>
                  <Icon.Check className="h-6 w-6" />{wheel.done}
                </Btn>
              </div>
            )}
            {phase === "empty" && (
              <>
                <p className="text-balance text-[2rem] font-black leading-snug">{wheel.out(config.prize)}</p>
                <Btn variant="ghost" onClick={() => setPhase("locked")}>{wheel.done}</Btn>
              </>
            )}
            {phase === "offline" && (
              <>
                <p className="text-[1.8rem] font-black leading-snug">{wheel.offline}</p>
                <Btn variant="ghost" onClick={() => setPhase("locked")}>{wheel.done}</Btn>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {phase === "locked" && (
        <button
          onClick={() => { play("tap"); setPinOpen(true); }}
          className="press absolute bottom-6 left-6 flex h-16 items-center gap-2 rounded-2xl px-4 text-sm font-bold text-cream/45"
          aria-label={wheel.staff}
        >
          <Icon.Lock className="h-5 w-5" />
          {wheel.staff}
        </button>
      )}
      <AnimatePresence>{pinOpen && <PinPad onClose={() => setPinOpen(false)} onUnlocked={onUnlocked} />}</AnimatePresence>
    </div>
  );
}

function WheelSvg({ slices, rotation, tick, idle }: { slices: Seg[]; rotation: number; tick: number; idle: boolean }) {
  const n = slices.length;
  const a = 360 / n;
  const R = 300;
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const pt = (d: number, r = R) => `${r * Math.cos(rad(d))} ${r * Math.sin(rad(d))}`;
  return (
    <div className="relative aspect-square h-[min(580px,calc(100dvh-190px),calc(100vw-600px))] max-md:h-auto max-md:w-full">
      <div className={`absolute inset-0 ${idle ? "animate-[spin_40s_linear_infinite]" : ""}`}>
        <svg viewBox="-330 -330 660 660" className="h-full w-full drop-shadow-[0_20px_40px_rgba(5,0,20,0.6)]" style={{ transform: `rotate(${rotation}deg)` }}>
          <circle r="322" fill="#F2EADA" />
          <circle r="310" fill="#1A0438" />
          {slices.map((s, i) => {
            const fill = COLORS[i % COLORS.length];
            const ink = INK[fill] ?? "#F2EADA";
            const mid = i * a + a / 2;
            return (
              <g key={i}>
                <path d={`M0 0 L${pt(i * a)} A${R} ${R} 0 0 1 ${pt((i + 1) * a)} Z`} fill={fill} stroke="#1A0438" strokeWidth="3" />
                <g transform={`rotate(${mid}) translate(0 ${-R * 0.62})${s.name === "؟" ? "" : " rotate(-90)"}`}>
                  <text
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={ink}
                    fontFamily="Alexandria"
                    fontWeight={900}
                    fontSize={s.name === "؟" ? 64 : Math.max(18, Math.min(30, 220 / Math.max(4, s.name.length)))}
                    direction="rtl"
                  >
                    {s.name.length > 16 ? `${s.name.slice(0, 15)}…` : s.name}
                  </text>
                </g>
              </g>
            );
          })}
          {Array.from({ length: n }, (_, i) => (
            <circle key={i} cx={(R + 6) * Math.cos(rad(i * a))} cy={(R + 6) * Math.sin(rad(i * a))} r="7" fill="#F8C53C" />
          ))}
          <circle r="58" fill="#F2EADA" />
          <circle r="46" fill="#1A0438" />
          <path d="M0 -20 L28 -8 0 4 -28 -8Z" fill="#F2EADA" />
          <path d="M-14 -4v10c0 4 28 4 28 0V-4l-14 6Z" fill="#F2EADA" />
        </svg>
      </div>
      {/* Pointer, nudged on every tick */}
      <svg
        key={tick}
        viewBox="0 0 60 70"
        className="absolute left-1/2 -top-3 w-16 -translate-x-1/2 animate-[pointer-kick_160ms_ease-out]"
        style={{ transformOrigin: "50% 20%" }}
      >
        <path d="M30 66 6 14a26 26 0 1 1 48 0Z" fill="#F8C53C" stroke="#1A0438" strokeWidth="4" />
        <circle cx="30" cy="22" r="8" fill="#1A0438" />
      </svg>
    </div>
  );
}

function PinPad({ onClose, onUnlocked }: { onClose: () => void; onUnlocked: (token: string | null, segs: Seg[], empty: boolean) => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (pin.length !== 4) return;
    setBusy(true);
    postJSON<{ token?: string; segments?: Seg[]; empty?: boolean }>("/api/wheel/unlock", { pin }).then((r) => {
      setBusy(false);
      if (r.ok) onUnlocked(r.data.token ?? null, r.data.segments ?? [], !!r.data.empty);
      else {
        play("hit");
        setErr(r.status === 429 ? wheel.pinLimited : r.status === 0 || r.status >= 500 ? wheel.offline : wheel.pinWrong);
        setPin("");
      }
    });
  }, [pin, onUnlocked]);

  const press = (d: string) => { play("tap"); setErr(null); setPin((p) => (p.length < 4 ? p + d : p)); };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-deep/85 p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      onClick={onClose}
    >
      <motion.div
        className="flex w-[360px] flex-col items-center gap-5 rounded-[30px] bg-paper p-7 text-night shadow-lift"
        initial={{ transform: "scale(0.96)", opacity: 0 }}
        animate={{ transform: "scale(1)", opacity: 1 }}
        transition={{ duration: 0.25, ease }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={wheel.pinTitle}
      >
        <p className="text-2xl font-black">{wheel.pinTitle}</p>
        <div className="flex gap-3" dir="ltr">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-5 w-5 rounded-full ${i < pin.length ? "bg-night" : "bg-night/15"}`} />
          ))}
        </div>
        <p className="h-6 text-base font-bold text-danger">{err}</p>
        <div className="grid grid-cols-3 gap-3" dir="ltr">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} disabled={busy} onClick={() => press(d)} className="press num h-[72px] w-[84px] rounded-2xl bg-night/[0.07] text-3xl font-black">{d}</button>
          ))}
          <button onClick={() => { play("tap"); setPin((p) => p.slice(0, -1)); }} className="press h-[72px] w-[84px] rounded-2xl text-lg font-bold" aria-label="مسح">⌫</button>
          <button disabled={busy} onClick={() => press("0")} className="press num h-[72px] w-[84px] rounded-2xl bg-night/[0.07] text-3xl font-black">0</button>
          <button onClick={onClose} className="press h-[72px] w-[84px] rounded-2xl text-lg font-bold">{wheel.cancel}</button>
        </div>
      </motion.div>
    </motion.div>
  );
}
