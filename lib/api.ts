"use client";
/**
 * Network helpers that survive bad booth Wi-Fi:
 * - every request has a timeout,
 * - fire-and-forget writes are queued in localStorage and replayed when the network comes back.
 * Photos are never queued or stored locally.
 */
const QUEUE_KEY = "gx_queue_v1";

type Queued = { path: string; body: unknown; at: number };

function readQueue(): Queued[] {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]") as Queued[]; } catch { return []; }
}
function writeQueue(q: Queued[]) {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-300))); } catch { /* storage full or blocked */ }
}

export async function api<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<{ ok: true; data: T } | { ok: false; status: number; data?: T }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), init?.timeoutMs ?? 5000);
  try {
    const res = await fetch(path, { ...init, signal: ctrl.signal, headers: { "content-type": "application/json", ...(init?.headers || {}) } });
    const data = (await res.json().catch(() => undefined)) as T;
    if (!res.ok) return { ok: false, status: res.status, data };
    void flushQueue();
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}

export const postJSON = <T,>(path: string, body: unknown, timeoutMs?: number) =>
  api<T>(path, { method: "POST", body: JSON.stringify(body), timeoutMs });

/** Write that must eventually reach the server (votes, counters). */
export async function postOrQueue(path: string, body: unknown) {
  const r = await postJSON(path, body);
  if (!r.ok && (r.status === 0 || r.status >= 500)) writeQueue([...readQueue(), { path, body, at: Date.now() }]);
  return r;
}

let flushing = false;
export async function flushQueue() {
  if (flushing || typeof window === "undefined") return;
  const q = readQueue();
  if (!q.length) return;
  flushing = true;
  const rest: Queued[] = [];
  for (const item of q) {
    try {
      const res = await fetch(item.path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...(item.body as object), queuedAt: item.at }) });
      if (!res.ok && res.status >= 500) rest.push(item);
    } catch {
      rest.push(item);
    }
  }
  writeQueue(rest);
  flushing = false;
}

export function track(event: "photo_taken" | "quiz_done", extra?: string) {
  void postOrQueue("/api/event", { event, extra });
}

/** Small local cache for last-known server state, used when offline. */
export const localCache = {
  get<T>(key: string): T | null {
    try { const v = localStorage.getItem(`gx_cache_${key}`); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
  },
  set(key: string, value: unknown) {
    try { localStorage.setItem(`gx_cache_${key}`, JSON.stringify(value)); } catch { /* ignore */ }
  },
};
