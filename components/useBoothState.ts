"use client";
import { useEffect, useState } from "react";
import { api, localCache } from "@/lib/api";

export type BoothState = {
  topScore: number | null;
  topName: string | null;
  votes: { counts: Record<string, number>; total: number };
  teams: number | null;
  backend?: string;
};

/** Polls the small /api/state endpoint; falls back to the last known value when offline. */
export function useBoothState(pollMs = 20000) {
  const [state, setState] = useState<BoothState | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let alive = true;
    const cached = localCache.get<BoothState>("state");
    if (cached) setState(cached);
    const load = async () => {
      const r = await api<BoothState>("/api/state", { timeoutMs: 4000 });
      if (!alive) return;
      if (r.ok) { setState(r.data); setOffline(false); localCache.set("state", r.data); }
      else setOffline(true);
    };
    void load();
    const id = setInterval(load, pollMs);
    return () => { alive = false; clearInterval(id); };
  }, [pollMs]);
  return { state, offline };
}
