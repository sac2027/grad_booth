import "server-only";
import { Redis } from "@upstash/redis";
import { env } from "./env";

/**
 * Tiny key-value surface we actually use. Backed by Upstash Redis in production,
 * and by an in-memory map in local dev / tests (or when Redis is not configured).
 * Every call has a hard timeout so a flaky booth network never hangs a request.
 */
export interface KV {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, exSeconds?: number): Promise<void>;
  getdel(key: string): Promise<string | null>;
  del(...keys: string[]): Promise<void>;
  incr(key: string, by?: number): Promise<number>;
  expire(key: string, seconds: number): Promise<void>;
  hget(key: string, field: string): Promise<string | null>;
  hset(key: string, values: Record<string, string>): Promise<void>;
  hdel(key: string, field: string): Promise<void>;
  hgetall(key: string): Promise<Record<string, string>>;
  hincrby(key: string, field: string, by: number): Promise<number>;
  zadd(key: string, score: number, member: string): Promise<void>;
  /** Highest scores first. */
  ztop(key: string, count: number): Promise<{ member: string; score: number }[]>;
  zcountAbove(key: string, score: number): Promise<number>;
  lpush(key: string, value: string): Promise<void>;
  lrange(key: string, start: number, stop: number): Promise<string[]>;
  sadd(key: string, member: string): Promise<void>;
  srem(key: string, member: string): Promise<void>;
  smembers(key: string): Promise<string[]>;
  scanKeys(prefix: string): Promise<string[]>;
}

const TIMEOUT_MS = 3000;
function withTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error("kv-timeout")), TIMEOUT_MS)),
  ]);
}

class UpstashKV implements KV {
  private r: Redis;
  constructor(url: string, token: string) {
    this.r = new Redis({ url, token, automaticDeserialization: false, retry: { retries: 1 } });
  }
  async get(k: string) { return (await withTimeout(this.r.get<string>(k))) ?? null; }
  async set(k: string, v: string, ex?: number) {
    await withTimeout(ex ? this.r.set(k, v, { ex }) : this.r.set(k, v));
  }
  async getdel(k: string) { return (await withTimeout(this.r.getdel<string>(k))) ?? null; }
  async del(...ks: string[]) { if (ks.length) await withTimeout(this.r.del(...ks)); }
  async incr(k: string, by = 1) { return Number(await withTimeout(this.r.incrby(k, by))); }
  async expire(k: string, s: number) { await withTimeout(this.r.expire(k, s)); }
  async hget(k: string, f: string) { return (await withTimeout(this.r.hget<string>(k, f))) ?? null; }
  async hset(k: string, v: Record<string, string>) { await withTimeout(this.r.hset(k, v)); }
  async hdel(k: string, f: string) { await withTimeout(this.r.hdel(k, f)); }
  async hgetall(k: string) {
    const res = await withTimeout(this.r.hgetall<Record<string, string>>(k));
    const out: Record<string, string> = {};
    for (const [f, v] of Object.entries(res ?? {})) out[f] = String(v);
    return out;
  }
  async hincrby(k: string, f: string, by: number) { return Number(await withTimeout(this.r.hincrby(k, f, by))); }
  async zadd(k: string, score: number, member: string) { await withTimeout(this.r.zadd(k, { score, member })); }
  async ztop(k: string, count: number) {
    const raw = (await withTimeout(this.r.zrange(k, 0, count - 1, { rev: true, withScores: true }))) as (string | number)[];
    const out: { member: string; score: number }[] = [];
    for (let i = 0; i < raw.length; i += 2) out.push({ member: String(raw[i]), score: Number(raw[i + 1]) });
    return out;
  }
  async zcountAbove(k: string, score: number) {
    return Number(await withTimeout(this.r.zcount(k, `(${score}`, "+inf")));
  }
  async lpush(k: string, v: string) { await withTimeout(this.r.lpush(k, v)); }
  async lrange(k: string, a: number, b: number) {
    return ((await withTimeout(this.r.lrange<string>(k, a, b))) ?? []).map(String);
  }
  async sadd(k: string, m: string) { await withTimeout(this.r.sadd(k, m)); }
  async srem(k: string, m: string) { await withTimeout(this.r.srem(k, m)); }
  async smembers(k: string) { return ((await withTimeout(this.r.smembers<string[]>(k))) ?? []).map(String); }
  async scanKeys(prefix: string) {
    const keys: string[] = [];
    let cursor: string | number = 0;
    do {
      const [next, batch] = (await withTimeout(this.r.scan(cursor, { match: `${prefix}*`, count: 200 }))) as [string | number, string[]];
      keys.push(...batch);
      cursor = next;
    } while (String(cursor) !== "0");
    return keys;
  }
}

type Entry = { v: unknown; exp?: number };
class MemoryKV implements KV {
  private m = new Map<string, Entry>();
  private live(k: string): Entry | undefined {
    const e = this.m.get(k);
    if (e?.exp && e.exp < Date.now()) { this.m.delete(k); return undefined; }
    return e;
  }
  private obj<T>(k: string, init: () => T): T {
    const e = this.live(k);
    if (e) return e.v as T;
    const v = init();
    this.m.set(k, { v });
    return v;
  }
  async get(k: string) { const e = this.live(k); return e ? String(e.v) : null; }
  async set(k: string, v: string, ex?: number) { this.m.set(k, { v, exp: ex ? Date.now() + ex * 1000 : undefined }); }
  async getdel(k: string) { const v = await this.get(k); this.m.delete(k); return v; }
  async del(...ks: string[]) { ks.forEach((k) => this.m.delete(k)); }
  async incr(k: string, by = 1) {
    const e = this.live(k);
    const n = Number(e?.v ?? 0) + by;
    this.m.set(k, { v: String(n), exp: e?.exp });
    return n;
  }
  async expire(k: string, s: number) { const e = this.live(k); if (e) e.exp = Date.now() + s * 1000; }
  async hget(k: string, f: string) { return this.obj<Record<string, string>>(k, () => ({}))[f] ?? null; }
  async hset(k: string, v: Record<string, string>) { Object.assign(this.obj<Record<string, string>>(k, () => ({})), v); }
  async hdel(k: string, f: string) { delete this.obj<Record<string, string>>(k, () => ({}))[f]; }
  async hgetall(k: string) { return { ...this.obj<Record<string, string>>(k, () => ({})) }; }
  async hincrby(k: string, f: string, by: number) {
    const h = this.obj<Record<string, string>>(k, () => ({}));
    h[f] = String(Number(h[f] ?? 0) + by);
    return Number(h[f]);
  }
  async zadd(k: string, score: number, member: string) { this.obj<Map<string, number>>(k, () => new Map()).set(member, score); }
  async ztop(k: string, count: number) {
    return [...this.obj<Map<string, number>>(k, () => new Map()).entries()]
      .sort((a, b) => b[1] - a[1]).slice(0, count).map(([member, score]) => ({ member, score }));
  }
  async zcountAbove(k: string, score: number) {
    return [...this.obj<Map<string, number>>(k, () => new Map()).values()].filter((s) => s > score).length;
  }
  async lpush(k: string, v: string) { this.obj<string[]>(k, () => []).unshift(v); }
  async lrange(k: string, a: number, b: number) {
    const l = this.obj<string[]>(k, () => []);
    return l.slice(a, b < 0 ? l.length + b + 1 : b + 1);
  }
  async sadd(k: string, m: string) { this.obj<Set<string>>(k, () => new Set()).add(m); }
  async srem(k: string, m: string) { this.obj<Set<string>>(k, () => new Set()).delete(m); }
  async smembers(k: string) { return [...this.obj<Set<string>>(k, () => new Set())]; }
  async scanKeys(prefix: string) { return [...this.m.keys()].filter((k) => k.startsWith(prefix) && this.live(k)); }
}

const g = globalThis as unknown as { __gxKV?: KV };
export const kv: KV =
  g.__gxKV ?? (g.__gxKV = env.redisUrl && env.redisToken ? new UpstashKV(env.redisUrl, env.redisToken) : new MemoryKV());
export const kvBackend = env.redisUrl && env.redisToken ? "redis" : "memory";
