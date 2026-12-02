"use client";
import { BODY_H, BODY_W, FRAMES, H, HEADWEAR, W, type FrameDef, type Kind, type Person } from "./frames";
import { brand, collegeById, DEFAULT_COLLEGE, photo, type CollegeId, type FrameId } from "@/lib/content";
import { config } from "@/lib/config";

const imgCache = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  let p = imgCache.get(src);
  if (!p) {
    p = new Promise((res, rej) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = src;
    });
    imgCache.set(src, p);
  }
  return p;
}

let fontsReady: Promise<unknown> | null = null;
function ensureFonts() {
  fontsReady ??= Promise.all([
    document.fonts.load('900 72px "Alexandria"', "أحلى"),
    document.fonts.load('700 40px "Alexandria"', "هاكاثون 2027"),
    document.fonts.load('italic 800 96px "DM Sans Brand"', "GradXThon"),
  ]).catch(() => undefined);
  return fontsReady;
}

const stripEmoji = (s: string) => s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim();

function cover(ctx: CanvasRenderingContext2D, img: CanvasImageSource, iw: number, ih: number, w: number, h: number, zoom = 1, mirror = false) {
  const scale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * scale, dh = ih * scale;
  const dx = (w - dw) / 2, dy = (h - dh) / 2;
  ctx.save();
  if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

export type BoardOpts = { frame: FrameId; name?: string; college?: CollegeId | null; year?: string | null };

const assets = (kind: Kind) => [`/booth/${kind}.webp`, `/booth/${kind}-stripes.webp`];

/** Body with its satin stripes tinted to the college colour (shading kept). */
async function tintedBody(kind: Kind, color: string | null): Promise<CanvasImageSource> {
  const [bodySrc, stripeSrc] = assets(kind);
  const body = await loadImage(bodySrc);
  if (!color) return body;
  const stripes = await loadImage(stripeSrc);
  const c = document.createElement("canvas");
  c.width = BODY_W;
  c.height = BODY_H;
  const x = c.getContext("2d")!;
  // Tint layer = stripe shading × colour, clipped to the stripe mask.
  const t = document.createElement("canvas");
  t.width = BODY_W;
  t.height = BODY_H;
  const tx = t.getContext("2d")!;
  tx.drawImage(stripes, 0, 0);
  tx.globalCompositeOperation = "multiply";
  tx.fillStyle = color;
  tx.fillRect(0, 0, BODY_W, BODY_H);
  tx.globalCompositeOperation = "destination-in";
  tx.drawImage(stripes, 0, 0);
  x.drawImage(body, 0, 0);
  x.drawImage(t, 0, 0);
  wipeCanvas(t);
  return c;
}

/** Ghutra / tarha continued above the photo, textured with fabric sampled from the photo itself. */
async function drawHeadwear(ctx: CanvasRenderingContext2D, p: Person) {
  const hw = HEADWEAR[p.kind];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s, p.s);
  const path = new Path2D(hw.outer);
  if (p.kind === "male") {
    const tex = await loadImage("/booth/ghutra-tex.png");
    ctx.fillStyle = "#F1F1F3";
    ctx.fill(path);
    const pat = ctx.createPattern(tex, "repeat");
    if (pat) {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = pat;
      ctx.fill(path);
      ctx.globalAlpha = 1;
    }
    // Soft volume: lighter crown, darker sides.
    const g = ctx.createRadialGradient(390, -150, 20, 390, -90, 230);
    g.addColorStop(0, "rgba(255,255,255,0.35)");
    g.addColorStop(0.7, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(60,60,80,0.18)");
    ctx.fillStyle = g;
    ctx.fill(path);
    for (const d of hw.iqal ?? []) {
      const ip = new Path2D(d);
      ctx.strokeStyle = "#0D0D10";
      ctx.lineWidth = 17;
      ctx.lineCap = "round";
      ctx.stroke(ip);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 3;
      ctx.stroke(ip);
    }
  } else {
    const g = ctx.createLinearGradient(262, -230, 506, 0);
    g.addColorStop(0, "#1A1A1C");
    g.addColorStop(0.5, "#0E0E10");
    g.addColorStop(1, "#151517");
    ctx.fillStyle = g;
    ctx.fill(path);
    const tex = await loadImage("/booth/hijab-tex.png");
    const pat = ctx.createPattern(tex, "repeat");
    if (pat) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = pat;
      ctx.fill(path);
      ctx.globalAlpha = 1;
    }
    const sheen = ctx.createRadialGradient(330, -170, 10, 360, -140, 160);
    sheen.addColorStop(0, "rgba(255,255,255,0.10)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fill(path);
  }
  ctx.restore();
}

/** Board = poster backdrop + real bodies + branding, with transparent face openings. */
export async function renderBoard(opts: BoardOpts, scale = 1): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const def: FrameDef = FRAMES[opts.frame];
  const college = collegeById(opts.college ?? DEFAULT_COLLEGE);
  const [bg, shardA, shardB, kfupm, sac] = await Promise.all([
    loadImage("/brand/crowd-port.jpg"),
    loadImage("/brand/shard1.webp"),
    loadImage("/brand/shard2.webp"),
    loadImage("/brand/kfupm.png"),
    loadImage("/brand/sac.png"),
  ]);
  const bodies = new Map<Kind, CanvasImageSource>();
  for (const k of new Set(def.people.map((p) => p.kind))) bodies.set(k, await tintedBody(k, college?.tint ?? null));

  const c = document.createElement("canvas");
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);

  // Backdrop: graduation crowd from the posters, washed deep purple.
  cover(ctx, bg, bg.naturalWidth, bg.naturalHeight, W, H, 1.05);
  const wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, "rgba(26,4,56,0.78)");
  wash.addColorStop(0.55, "rgba(30,8,66,0.70)");
  wash.addColorStop(1, "rgba(18,0,53,0.96)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.32, 40, W * 0.5, H * 0.32, W * 0.7);
  glow.addColorStop(0, "rgba(155,123,234,0.30)");
  glow.addColorStop(1, "rgba(155,123,234,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.9;
  ctx.drawImage(shardA, W - 250, -40, 290, 433);
  ctx.save();
  ctx.translate(250, H + 30);
  ctx.rotate(Math.PI);
  ctx.drawImage(shardB, 0, 0, 300, 367);
  ctx.restore();
  ctx.globalAlpha = 1;

  // Real bodies, back to front, each with its headwear and a soft shadow for depth.
  for (const p of def.people) {
    ctx.save();
    ctx.shadowColor = "rgba(5,0,20,0.55)";
    ctx.shadowBlur = 40 * p.s;
    ctx.shadowOffsetY = 12 * p.s;
    ctx.drawImage(bodies.get(p.kind)!, p.x, p.y, BODY_W * p.s, BODY_H * p.s);
    ctx.restore();
    await drawHeadwear(ctx, p);
  }
  for (const b of bodies.values()) if (b instanceof HTMLCanvasElement) wipeCanvas(b);

  // Punch the face openings, then a soft inner edge so faces blend into the headwear.
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000"; // opaque source: clears fully
  for (const h of def.holes) { ctx.beginPath(); ctx.ellipse(h.cx, h.cy, h.rx, h.ry, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  for (const h of def.holes) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(h.cx, h.cy, h.rx + 2, h.ry + 2, 0, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(3, h.rx * 0.05);
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();
  }

  drawBranding(ctx, opts, kfupm, sac, college?.name ?? null);
  return c;
}

function drawBranding(ctx: CanvasRenderingContext2D, opts: BoardOpts, kfupm: HTMLImageElement, sac: HTMLImageElement, collegeName: string | null) {
  // Wordmark, top centre.
  ctx.save();
  ctx.direction = "ltr";
  ctx.textBaseline = "alphabetic";
  ctx.font = 'italic 800 92px "DM Sans Brand", sans-serif';
  const parts: [string, string][] = [["Grad", "#F2EADA"], ["X", "#47B5AE"], ["Thon", "#F2EADA"]];
  const gap = 14;
  const widths = parts.map(([s]) => ctx.measureText(s).width);
  let x = W / 2 - (widths.reduce((a, b) => a + b, 0) + gap * 2) / 2;
  ctx.shadowColor = "rgba(10,0,30,0.6)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  parts.forEach(([s, col], i) => { ctx.fillStyle = col; ctx.fillText(s, x, 132); x += widths[i] + gap; });
  ctx.restore();

  // Partner logos, top corners.
  ctx.globalAlpha = 0.95;
  ctx.drawImage(kfupm, W - 40 - 120, 46, 120, 120 * (kfupm.naturalHeight / kfupm.naturalWidth));
  ctx.drawImage(sac, 40, 38, 84, 84);
  ctx.globalAlpha = 1;

  // Bottom band for legibility.
  const bandTop = H - 540;
  const band = ctx.createLinearGradient(0, bandTop, 0, H);
  band.addColorStop(0, "rgba(18,0,53,0)");
  band.addColorStop(0.32, "rgba(18,0,53,0.86)");
  band.addColorStop(1, "rgba(18,0,53,1)");
  ctx.fillStyle = band;
  ctx.fillRect(0, bandTop, W, H - bandTop);

  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // The visitor's name, on its own line: big, gold, shrinks to fit long full names.
  const name = opts.name?.trim();
  if (name) {
    let size = 104;
    ctx.font = `900 ${size}px "Alexandria", sans-serif`;
    while (size > 46 && ctx.measureText(name).width > W - 110) {
      size -= 4;
      ctx.font = `900 ${size}px "Alexandria", sans-serif`;
    }
    const y = H - 272;
    const tw = Math.min(ctx.measureText(name).width, W - 110);
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = "#F8C53C";
    ctx.fillText(name, W / 2, y, W - 110);
    // Short gold rules either side of the name.
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "rgba(248,197,60,0.85)";
    const ry = y - size * 0.32;
    if (tw < W - 260) {
      ctx.fillRect(W / 2 + tw / 2 + 24, ry, 60, 5);
      ctx.fillRect(W / 2 - tw / 2 - 84, ry, 60, 5);
    }
  }

  // Class year · college.
  const info = [opts.year ? photo.classOf(opts.frame, opts.year) : null, collegeName ? photo.collegeLine(collegeName) : null].filter(Boolean).join("  ·  ");
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  if (info) {
    ctx.font = '800 40px "Alexandria", sans-serif';
    ctx.fillStyle = "#F2EADA";
    ctx.fillText(info, W / 2, H - 200, W - 80);
  }

  ctx.font = '900 62px "Alexandria", sans-serif';
  ctx.fillStyle = "#F2EADA";
  ctx.shadowBlur = 16;
  ctx.fillText(stripEmoji(photo.captions[opts.frame]), W / 2, H - 128);
  ctx.shadowColor = "transparent";

  // Hashtags: Arabic (RTL) and Latin (LTR) side by side, centred as a group.
  ctx.font = '800 34px "Alexandria", sans-serif';
  ctx.fillStyle = "#47B5AE";
  const tagGap = 40;
  ctx.direction = "rtl";
  const arW = ctx.measureText(config.hashtagAr).width;
  ctx.direction = "ltr";
  const enW = ctx.measureText(config.hashtag).width;
  const start = W / 2 - (arW + tagGap + enW) / 2;
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  ctx.fillText(config.hashtag, start, H - 74);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillText(config.hashtagAr, start + enW + tagGap + arW, H - 74);

  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.font = '600 24px "Alexandria", sans-serif';
  ctx.fillStyle = "rgba(242,234,218,0.72)";
  ctx.fillText(brand.footer, W / 2, H - 30);
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Final 1080×1350 JPEG: mirrored camera frame behind the board. */
export function composeShot(video: HTMLVideoElement, board: HTMLCanvasElement, frame: FrameId): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1A0438";
  ctx.fillRect(0, 0, W, H);
  cover(ctx, video, video.videoWidth, video.videoHeight, W, H, FRAMES[frame].zoom, true);
  ctx.drawImage(board, 0, 0);
  return c;
}

export function canvasToJpeg(c: HTMLCanvasElement, quality = 0.88): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/jpeg", quality));
}

/** Release pixel memory (Safari keeps canvas backing stores alive otherwise). */
export function wipeCanvas(c: HTMLCanvasElement | null | undefined) {
  if (!c) return;
  c.width = 1;
  c.height = 1;
  c.getContext("2d")?.clearRect(0, 0, 1, 1);
}
