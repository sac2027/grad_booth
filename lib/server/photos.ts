import "server-only";
import { randomBytes } from "node:crypto";
import { put, del, list, head } from "@vercel/blob";
import { kv } from "./kv";
import { env } from "./env";

/**
 * Temporary photo storage. Rules (see README "Photo privacy"):
 *  - 160-bit random id, never listed publicly.
 *  - Deleted 60 s after the first successful full-image fetch.
 *  - Hard TTL of 10 minutes, enforced on every access and by sweep().
 *  - Deleted immediately on request.
 * Images never touch logs. Without BLOB_READ_WRITE_TOKEN (local dev, tests) an in-memory store is used.
 */
export const PHOTO_TTL_MS = 10 * 60_000;
export const GRACE_MS = 60_000;
const PREFIX = "gx-photo/";

type Meta = { createdAt: number; firstFetchAt?: number; blobUrl?: string };

interface Backend {
  save(id: string, bytes: Buffer): Promise<string | undefined>;
  load(id: string, meta: Meta): Promise<Buffer | null>;
  remove(id: string, meta?: Meta): Promise<void>;
  sweep(olderThan: number): Promise<number>;
}

const blobBackend: Backend = {
  async save(id, bytes) {
    const res = await put(`${PREFIX}${id}.jpg`, bytes, {
      access: "public",
      contentType: "image/jpeg",
      addRandomSuffix: true,
      cacheControlMaxAge: 60,
      token: env.blobToken,
    });
    return res.url;
  },
  async load(_id, meta) {
    if (!meta.blobUrl) return null;
    const r = await fetch(meta.blobUrl, { cache: "no-store" });
    if (!r.ok) return null;
    return Buffer.from(await r.arrayBuffer());
  },
  async remove(id, meta) {
    if (meta?.blobUrl) {
      await del(meta.blobUrl, { token: env.blobToken });
      return;
    }
    const found = await list({ prefix: `${PREFIX}${id}`, token: env.blobToken });
    if (found.blobs.length) await del(found.blobs.map((b) => b.url), { token: env.blobToken });
  },
  async sweep(olderThan) {
    let cursor: string | undefined;
    const stale: string[] = [];
    do {
      const page = await list({ prefix: PREFIX, cursor, limit: 1000, token: env.blobToken });
      for (const b of page.blobs) if (new Date(b.uploadedAt).getTime() < olderThan) stale.push(b.url);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    if (stale.length) await del(stale, { token: env.blobToken });
    return stale.length;
  },
};

const mem = (globalThis as unknown as { __gxPhotos?: Map<string, { bytes: Buffer; at: number }> });
const memStore = mem.__gxPhotos ?? (mem.__gxPhotos = new Map());
const memoryBackend: Backend = {
  async save(id, bytes) { memStore.set(id, { bytes, at: Date.now() }); return undefined; },
  async load(id) { return memStore.get(id)?.bytes ?? null; },
  async remove(id) { memStore.delete(id); },
  async sweep(olderThan) {
    let n = 0;
    for (const [id, v] of memStore) if (v.at < olderThan) { memStore.delete(id); n++; }
    return n;
  },
};

const backend = env.blobToken ? blobBackend : memoryBackend;
export const photoBackend = env.blobToken ? "blob" : "memory";

const metaKey = (id: string) => `photo:${id}`;
export const newPhotoId = () => randomBytes(20).toString("base64url");
export const isValidId = (id: string) => /^[A-Za-z0-9_-]{26,40}$/.test(id);

async function readMeta(id: string): Promise<Meta | null> {
  const raw = await kv.get(metaKey(id));
  return raw ? (JSON.parse(raw) as Meta) : null;
}

export async function savePhoto(bytes: Buffer) {
  const id = newPhotoId();
  const blobUrl = await backend.save(id, bytes);
  const meta: Meta = { createdAt: Date.now(), blobUrl };
  await kv.set(metaKey(id), JSON.stringify(meta), Math.ceil(PHOTO_TTL_MS / 1000) + 30);
  await kv.sadd("photos:live", id);
  return id;
}

export type PhotoStatus = { state: "ok"; expiresAt: number } | { state: "gone" };

/** Checks TTL + grace rules and deletes when a rule says so. */
export async function photoStatus(id: string, now = Date.now()): Promise<PhotoStatus> {
  if (!isValidId(id)) return { state: "gone" };
  const meta = await readMeta(id);
  if (!meta) return { state: "gone" };
  const ttlEnd = meta.createdAt + PHOTO_TTL_MS;
  const graceEnd = meta.firstFetchAt ? meta.firstFetchAt + GRACE_MS : Infinity;
  const expiresAt = Math.min(ttlEnd, graceEnd);
  if (now >= expiresAt) {
    await deletePhoto(id, meta);
    return { state: "gone" };
  }
  return { state: "ok", expiresAt };
}

/** Returns image bytes and starts the 60 s deletion grace on first fetch. */
export async function fetchPhoto(id: string): Promise<{ bytes: Buffer; firstFetch: boolean } | null> {
  const status = await photoStatus(id);
  if (status.state !== "ok") return null;
  const meta = (await readMeta(id))!;
  const bytes = await backend.load(id, meta);
  if (!bytes) {
    await deletePhoto(id, meta);
    return null;
  }
  const firstFetch = !meta.firstFetchAt;
  if (firstFetch) {
    meta.firstFetchAt = Date.now();
    await kv.set(metaKey(id), JSON.stringify(meta), Math.ceil(GRACE_MS / 1000) + 5);
  }
  return { bytes, firstFetch };
}

export async function deletePhoto(id: string, meta?: Meta | null) {
  if (!isValidId(id)) return;
  const m = meta ?? (await readMeta(id).catch(() => null));
  await Promise.allSettled([backend.remove(id, m ?? undefined), kv.del(metaKey(id)), kv.srem("photos:live", id)]);
}

/** Deletes every stored photo older than the TTL (or all of them with `everything`). */
export async function sweepPhotos(everything = false) {
  const cutoff = everything ? Date.now() + 1000 : Date.now() - PHOTO_TTL_MS;
  let removed = 0;
  try {
    removed = await backend.sweep(cutoff);
  } catch {
    /* blob listing failed; metadata sweep below still runs */
  }
  const ids = await kv.smembers("photos:live").catch(() => [] as string[]);
  for (const id of ids) {
    const meta = await readMeta(id).catch(() => null);
    if (!meta || everything || meta.createdAt < cutoff) await deletePhoto(id, meta);
  }
  return removed;
}

export async function photoExistsInStorage(id: string) {
  if (photoBackend === "memory") return memStore.has(id);
  const found = await list({ prefix: `${PREFIX}${id}`, token: env.blobToken });
  if (!found.blobs.length) return false;
  try { await head(found.blobs[0].url, { token: env.blobToken }); return true; } catch { return false; }
}
