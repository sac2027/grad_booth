"use client";
import { FRAMES, H, W, svgDataUrl, type FrameDef } from "./frames";
import { brand, photo, type FrameId } from "@/lib/content";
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

export type BoardOpts = { frame: FrameId; name?: string; year?: string };

/** Board = poster backdrop + illustration + branding, with transparent face openings. */
export async function renderBoard(opts: BoardOpts): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const def: FrameDef = FRAMES[opts.frame];
  const [bg, fig, shardA, shardB, kfupm, sac] = await Promise.all([
    loadImage("/brand/crowd-port.jpg"),
    loadImage(svgDataUrl(def.svg)),
    loadImage("/brand/shard1.webp"),
    loadImage("/brand/shard2.webp"),
    loadImage("/brand/kfupm.png"),
    loadImage("/brand/sac.png"),
  ]);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  // Backdrop: graduation crowd from the posters, washed deep purple.
  cover(ctx, bg, bg.naturalWidth, bg.naturalHeight, W, H, 1.05);
  const wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, "rgba(26,4,56,0.80)");
  wash.addColorStop(0.55, "rgba(30,8,66,0.72)");
  wash.addColorStop(1, "rgba(18,0,53,0.96)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.42, W * 0.7);
  glow.addColorStop(0, "rgba(155,123,234,0.32)");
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

  // Illustration with a cream "cut-out board" outline so dark gowns read on the night backdrop.
  const sil = document.createElement("canvas");
  sil.width = W;
  sil.height = H;
  const sctx = sil.getContext("2d")!;
  sctx.drawImage(fig, 0, 0, W, H);
  sctx.globalCompositeOperation = "source-in";
  sctx.fillStyle = "#F2EADA";
  sctx.fillRect(0, 0, W, H);
  const o = def.id === "team" ? 5 : 8;
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    ctx.drawImage(sil, Math.cos(ang) * o, Math.sin(ang) * o);
  }
  wipeCanvas(sil);
  ctx.drawImage(fig, 0, 0, W, H);

  // Punch openings through the backdrop too, then rim them like a real cut-out board.
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const h of def.holes) { ctx.beginPath(); ctx.ellipse(h.cx, h.cy, h.rx, h.ry, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  for (const h of def.holes) {
    ctx.beginPath();
    ctx.ellipse(h.cx, h.cy, h.rx + 3, h.ry + 3, 0, 0, Math.PI * 2);
    ctx.lineWidth = def.id === "team" ? 5 : 8;
    ctx.strokeStyle = "rgba(242,234,218,0.9)";
    ctx.stroke();
  }

  drawBranding(ctx, opts, kfupm, sac);
  return c;
}

function drawBranding(ctx: CanvasRenderingContext2D, opts: BoardOpts, kfupm: HTMLImageElement, sac: HTMLImageElement) {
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

  // Class-of badge.
  if (opts.year) {
    ctx.save();
    ctx.direction = "rtl";
    ctx.font = '800 34px "Alexandria", sans-serif';
    const label = photo.classOf(opts.year);
    const tw = ctx.measureText(label).width + 48;
    const bx = W / 2 - tw / 2, by = 160;
    ctx.fillStyle = "#F8C53C";
    roundRect(ctx, bx, by, tw, 56, 28);
    ctx.fill();
    ctx.fillStyle = "#1A0438";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, W / 2, by + 30);
    ctx.restore();
  }

  // Bottom band for legibility.
  const band = ctx.createLinearGradient(0, H - 380, 0, H);
  band.addColorStop(0, "rgba(18,0,53,0)");
  band.addColorStop(0.45, "rgba(18,0,53,0.82)");
  band.addColorStop(1, "rgba(18,0,53,0.97)");
  ctx.fillStyle = band;
  ctx.fillRect(0, H - 380, W, 380);

  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const name = opts.name?.trim();
  if (name) {
    ctx.font = '700 46px "Alexandria", sans-serif';
    ctx.fillStyle = "#F8C53C";
    ctx.fillText(photo.nameLine(opts.frame, name), W / 2, H - 222);
  }
  ctx.font = '900 76px "Alexandria", sans-serif';
  ctx.fillStyle = "#F2EADA";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.fillText(stripEmoji(photo.captions[opts.frame]), W / 2, H - 132);
  ctx.shadowColor = "transparent";

  ctx.font = '600 26px "Alexandria", sans-serif';
  ctx.fillStyle = "rgba(242,234,218,0.72)";
  ctx.fillText(brand.footer, W / 2, H - 46);
  ctx.direction = "ltr";
  ctx.font = '700 34px "Alexandria", sans-serif';
  ctx.fillStyle = "#47B5AE";
  ctx.fillText(config.hashtag, W / 2, H - 86);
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
