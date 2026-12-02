"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { fmt, game } from "@/lib/content";
import { api, localCache, postJSON } from "@/lib/api";
import { cleanNameInput, isCleanName } from "@/lib/profanity";
import { celebrate } from "@/lib/confetti";
import { play } from "@/lib/sound";
import { Btn } from "@/components/ui";
import { Icon } from "@/components/Icons";
import { RegisterCTA, useShell } from "@/components/Shell";
import type { EndReason, HudState } from "./CapGame";

const CapGame = dynamic(() => import("./CapGame").then((m) => m.CapGame), { ssr: false });
const ease = [0.23, 1, 0.32, 1] as const;

type Board = { today: { id: string; name: string; score: number }[]; allTime: { id: string; name: string; score: number }[] };
type Phase = "intro" | "play" | "end";
type Result = { score: number; reason: EndReason; rank: number | null; qualifies: boolean; offline: boolean };

export default function GamePage() {
  const { setIdlePaused } = useShell();
  const [phase, setPhase] = useState<Phase>("intro");
  const [hud, setHud] = useState<HudState>({ time: 30, score: 0, lives: 3, combo: 0 });
  const [result, setResult] = useState<Result | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [round, setRound] = useState(0);
  const token = useRef<string | null>(null);

  const loadBoard = useCallback(async () => {
    const r = await api<Board>("/api/leaderboard");
    if (r.ok) { setBoard(r.data); localCache.set("board", r.data); }
    else setBoard(localCache.get<Board>("board"));
  }, []);
  useEffect(() => { void loadBoard(); }, [loadBoard]);
  useEffect(() => { setIdlePaused(phase === "play"); return () => setIdlePaused(false); }, [phase, setIdlePaused]);

  const start = async () => {
    play("go");
    token.current = null;
    setHud({ time: 30, score: 0, lives: 3, combo: 0 });
    setResult(null);
    setRound((n) => n + 1);
    setPhase("play");
    const r = await postJSON<{ token: string }>("/api/game/start", {});
    if (r.ok) token.current = r.data.token;
  };

  const onEnd = async (score: number, reason: EndReason) => {
    setPhase("end");
    let rank: number | null = null, qualifies = false, offline = true;
    if (token.current) {
      const r = await postJSON<{ rank: number; qualifies: boolean }>("/api/game/finish", { token: token.current, score });
      if (r.ok) { rank = r.data.rank; qualifies = r.data.qualifies; offline = false; }
    }
    if (offline) {
      const local = localCache.get<Board>("board")?.today ?? [];
      rank = local.filter((e) => e.score > score).length + 1;
    }
    setResult({ score, reason, rank, qualifies, offline });
    if (qualifies) { play("win"); celebrate("big"); } else play("beep");
  };

  return (
    <div className="grid h-full grid-cols-[1fr_300px] gap-5 px-6 pb-6 max-lg:grid-cols-[1fr_260px] max-md:grid-cols-1">
      <div className="relative min-h-0 overflow-hidden rounded-[28px] bg-night/60 ring-1 ring-cream/15">
        {phase === "play" && <CapGame key={round} onHud={setHud} onEnd={onEnd} />}
        {phase !== "intro" && <Hud hud={hud} />}
        <AnimatePresence>
          {phase === "intro" && <Intro key="intro" onStart={start} />}
          {phase === "end" && result && (
            <EndCard key="end" result={result} token={token.current} onAgain={start} onSaved={loadBoard} />
          )}
        </AnimatePresence>
      </div>
      <Leaderboard board={board} />
    </div>
  );
}

function Hud({ hud }: { hud: HudState }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-5">
      <div className="flex flex-col items-start rounded-2xl bg-night/80 px-5 py-2">
        <span className="text-sm font-bold text-cream/70">{game.score}</span>
        <span className="num text-4xl font-black text-gold">{fmt(hud.score)}</span>
      </div>
      {hud.combo >= 3 && (
        <span className="rounded-full bg-teal px-4 py-2 text-xl font-black text-night">{game.combo(hud.combo)}</span>
      )}
      <div className="flex flex-col items-end gap-2">
        <div className="flex items-center gap-1 rounded-2xl bg-night/80 px-4 py-2">
          {[0, 1, 2].map((i) => (
            <Icon.Heart key={i} className={`h-8 w-8 ${i < hud.lives ? "text-danger" : "text-cream/20"}`} />
          ))}
        </div>
        <div className={`rounded-2xl px-5 py-2 ${hud.time <= 5 ? "bg-danger text-night" : "bg-night/80"}`}>
          <span className="text-sm font-bold opacity-75">{game.time} </span>
          <span className="num text-3xl font-black">{hud.time}</span>
        </div>
      </div>
    </div>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-night/70 p-8 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      onClick={onStart}
    >
      <h1 className="text-[3rem] font-black">{game.title}</h1>
      <p className="max-w-[30ch] text-balance text-2xl font-bold leading-relaxed">{game.howto}</p>
      <div className="flex flex-wrap items-center justify-center gap-3 text-lg font-bold">
        <span className="flex items-center gap-2 rounded-full bg-cream/10 px-4 py-2"><Icon.Cap className="h-6 w-6 text-cream" /> <span className="num">{game.legend.cap}</span></span>
        <span className="flex items-center gap-2 rounded-full bg-gold/20 px-4 py-2 text-gold"><Icon.Cap className="h-6 w-6" /> <span className="num">{game.legend.gold}</span></span>
        <span className="flex items-center gap-2 rounded-full bg-danger/20 px-4 py-2 text-danger">
          <Icon.Car className="h-6 w-6" /><Icon.Hourglass className="h-6 w-6" /><Icon.Document className="h-6 w-6" /> {game.legend.bad}
        </span>
      </div>
      <div className="relative h-16 w-64" aria-hidden>
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-cream/15" />
        <span className="absolute left-1/2 top-1/2 -ml-7 -mt-7 flex h-14 w-14 animate-[hint-drag_1.8s_ease-in-out_infinite] items-center justify-center rounded-full bg-cream text-night">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0v3.5a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L4 14.5a1.5 1.5 0 0 1 2.5-1.6L9 15" /></svg>
        </span>
      </div>
      <Btn variant="gold" size="lg" onClick={(e) => { e.stopPropagation(); onStart(); }}>{game.start}</Btn>
    </motion.div>
  );
}

function EndCard({ result, token, onAgain, onSaved }: { result: Result; token: string | null; onAgain: () => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!isCleanName(name)) { setErr(game.badName); return; }
    setBusy(true);
    const r = await postJSON<{ ok: boolean }>("/api/game/claim", { token, name: name.trim() });
    setBusy(false);
    if (r.ok) { setSaved(true); onSaved(); }
    else if (r.status === 422) setErr(game.badName);
    else setErr(game.offline);
  };

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-night/85 p-8 text-center"
      initial={{ opacity: 0, transform: "scale(0.98)" }}
      animate={{ opacity: 1, transform: "scale(1)" }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ duration: 0.35, ease }}
    >
      <p className="text-2xl font-extrabold text-cream/85">{result.reason === "time" ? game.overTime : game.overLives}</p>
      <div className="flex items-end gap-4">
        <span className="text-2xl font-bold text-cream/80">{game.yourScore}</span>
        <span className="num text-[6rem] font-black leading-none text-gold">{fmt(result.score)}</span>
      </div>
      {result.rank !== null && <p className="text-xl font-bold">{game.rank(result.rank)}</p>}

      {result.qualifies && !saved && (
        <div className="flex flex-col items-center gap-3">
          <p className="text-2xl font-black text-teal">{game.top10}</p>
          <div className="flex gap-3">
            <input
              value={name}
              onChange={(e) => { setErr(null); setName(cleanNameInput(e.target.value)); }}
              placeholder={game.namePh}
              maxLength={12}
              className="h-16 w-72 rounded-[18px] bg-cream px-5 text-xl font-bold text-night placeholder:text-night/45 focus:outline-none focus:ring-4 focus:ring-gold"
              autoComplete="off"
              enterKeyHint="done"
              onKeyDown={(e) => e.key === "Enter" && save()}
            />
            <Btn variant="gold" onClick={save} disabled={busy || !name.trim()}>{game.saveName}</Btn>
          </div>
          {err && <p className="text-lg font-bold text-danger">{err}</p>}
        </div>
      )}
      {saved && <p className="text-xl font-black text-teal">{game.saved}</p>}
      {result.offline && <p className="text-base text-cream/70">{game.offline}</p>}
      <p className="text-lg font-bold text-gold">{game.champPrize}</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
        <RegisterCTA src="game" title={game.cta} className="justify-center" />
      </div>
      <Btn variant="ghost" onClick={onAgain}><Icon.Retake className="h-6 w-6" />{game.again}</Btn>
    </motion.div>
  );
}

function Leaderboard({ board }: { board: Board | null }) {
  const today = board?.today ?? [];
  return (
    <aside className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-[28px] bg-night/70 p-5 ring-1 ring-cream/15 max-md:hidden">
      <h2 className="text-2xl font-black">{game.board}</h2>
      {today.length === 0 ? (
        <p className="text-base font-semibold text-cream/70">{game.empty}</p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {today.map((e, i) => (
            <li key={e.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${i === 0 ? "bg-gold text-night" : "bg-cream/5"}`}>
              <span className="num w-6 text-center text-lg font-black">{i + 1}</span>
              <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-lg font-bold">
                {i === 0 && <Icon.Crown className="h-5 w-5 shrink-0" />}
                <span className="truncate">{e.name}</span>
                {i === 0 && <span className="shrink-0 text-xs font-black opacity-75">{game.champ}</span>}
              </span>
              <span className="num text-lg font-black">{fmt(e.score)}</span>
            </li>
          ))}
        </ol>
      )}
      {board && board.allTime.length > 0 && (
        <div className="mt-auto border-t border-cream/15 pt-3">
          <h3 className="mb-2 text-base font-bold text-cream/75">{game.allTime}</h3>
          <ol className="flex flex-col gap-1">
            {board.allTime.map((e, i) => (
              <li key={e.id} className="flex items-center gap-2 text-base">
                <span className="num w-5 font-black text-gold">{i + 1}</span>
                <span className="flex-1 truncate font-semibold">{e.name}</span>
                <span className="num font-black">{fmt(e.score)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </aside>
  );
}
