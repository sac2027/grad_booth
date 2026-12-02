"use client";
import { useEffect, useRef } from "react";
import { game as copy } from "@/lib/content";
import { config } from "@/lib/config";
import { play } from "@/lib/sound";

export type HudState = { time: number; score: number; lives: number; combo: number };
export type EndReason = "time" | "lives";

type Kind = "cap" | "gold" | "car" | "wait" | "doc";
type Item = { kind: Kind; x: number; y: number; vy: number; rot: number; vr: number; size: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; r: number };
type Floater = { x: number; y: number; text: string; color: string; life: number };

const PATHS: Record<"car" | "wait" | "doc", string[]> = {
  car: ["M4 15.5V12l2-5h12l2 5v3.5", "M3 15.5h18v2.5H3z", "M5 12h14"],
  wait: ["M6.5 3.5h11M6.5 20.5h11", "M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5"],
  doc: ["M6 3.5h8l4 4v13H6z", "M14 3.5v4h4"],
};

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Plain <canvas> + requestAnimationFrame. The component owns the loop; React only receives
 * throttled HUD updates and the final result.
 */
export function CapGame({ onHud, onEnd }: { onHud: (h: HudState) => void; onEnd: (score: number, reason: EndReason) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cbs = useRef({ onHud, onEnd });
  cbs.current = { onHud, onEnd };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const icons = Object.fromEntries(Object.entries(PATHS).map(([k, ps]) => [k, ps.map((p) => new Path2D(p))])) as Record<"car" | "wait" | "doc", Path2D[]>;
    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const DURATION = config.gameSeconds * 1000;
    const pw = () => Math.min(130, Math.max(84, w * 0.12));
    const player = { x: w / 2, target: w / 2 };
    let items: Item[] = [];
    let parts: Particle[] = [];
    let floats: Floater[] = [];
    let score = 0, lives = 3, combo = 0;
    let elapsed = 0, spawnIn = 400, shake = 0, hurt = 0;
    let last = performance.now();
    let raf = 0, ended = false, lastHud = 0;
    const keys = { left: false, right: false };
    const calm = reduced();

    const spawn = () => {
      const p = Math.min(1, elapsed / DURATION);
      const badChance = 0.24 + p * 0.16;
      const r = Math.random();
      let kind: Kind = "cap";
      if (r < 0.07) kind = "gold";
      else if (r < 0.07 + badChance) kind = (["car", "wait", "doc"] as const)[Math.floor(Math.random() * 3)];
      const size = Math.min(70, Math.max(48, w * 0.055));
      items.push({
        kind,
        x: size + Math.random() * (w - size * 2),
        y: -size,
        vy: (230 + p * 300) * (0.85 + Math.random() * 0.3) * (kind === "gold" ? 1.15 : 1),
        rot: (Math.random() - 0.5) * 0.6,
        vr: (Math.random() - 0.5) * 2,
        size,
      });
    };

    const burst = (x: number, y: number, color: string, n = 14) => {
      if (calm) n = Math.min(n, 4);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = 120 + Math.random() * 260;
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0.6 + Math.random() * 0.4, color, r: 2 + Math.random() * 3 });
      }
    };

    const end = (reason: EndReason) => {
      if (ended) return;
      ended = true;
      cbs.current.onHud({ time: Math.max(0, Math.ceil((DURATION - elapsed) / 1000)), score, lives, combo });
      setTimeout(() => cbs.current.onEnd(score, reason), 450);
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!ended) {
        elapsed += dt * 1000;
        if (elapsed >= DURATION) end("time");
        spawnIn -= dt * 1000;
        const p = Math.min(1, elapsed / DURATION);
        if (spawnIn <= 0) { spawn(); spawnIn = 680 - p * 360; }
        const speed = 1400;
        if (keys.left) player.target -= speed * dt;
        if (keys.right) player.target += speed * dt;
        const half = pw() / 2;
        player.target = Math.max(half, Math.min(w - half, player.target));
        player.x += (player.target - player.x) * Math.min(1, dt * 18);

        const py = h - pw() * 1.05;
        for (const it of items) {
          it.y += it.vy * dt;
          it.rot += it.vr * dt;
          const caught = Math.abs(it.x - player.x) < half + it.size * 0.25 && it.y + it.size * 0.4 > py && it.y - it.size * 0.4 < py + pw() * 0.4;
          if (caught) {
            it.y = h * 3; // mark for removal
            if (it.kind === "cap" || it.kind === "gold") {
              combo += 1;
              const pts = it.kind === "gold" ? 5 : 1 + Math.floor(combo / 5);
              score += pts;
              play(it.kind === "gold" ? "gold" : "catch");
              burst(player.x, py, it.kind === "gold" ? "#F8C53C" : "#F2EADA", it.kind === "gold" ? 24 : 12);
              floats.push({ x: player.x, y: py - 20, text: `+${pts}`, color: it.kind === "gold" ? "#F8C53C" : "#F2EADA", life: 0.8 });
              if (combo > 0 && combo % 5 === 0) floats.push({ x: player.x, y: py - 70, text: copy.combo(combo), color: "#47B5AE", life: 1 });
            } else {
              lives -= 1;
              combo = 0;
              shake = calm ? 0 : 14;
              hurt = 0.35;
              play("hit");
              burst(player.x, py, "#FF6B6B", 18);
              floats.push({ x: player.x, y: py - 30, text: copy.hits[it.kind], color: "#FF6B6B", life: 1 });
              if (lives <= 0) end("lives");
            }
          } else if (it.y > h + it.size && it.y < h * 2) {
            if (it.kind === "cap" || it.kind === "gold") combo = 0;
            it.y = h * 3;
          }
        }
        items = items.filter((it) => it.y < h * 2);
      }
      for (const pa of parts) { pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.vy += 700 * dt; pa.life -= dt; }
      parts = parts.filter((pa) => pa.life > 0);
      for (const f of floats) { f.y -= 60 * dt; f.life -= dt; }
      floats = floats.filter((f) => f.life > 0);
      shake *= 0.86;
      hurt = Math.max(0, hurt - dt);

      draw();
      if (now - lastHud > 100 && !ended) {
        lastHud = now;
        cbs.current.onHud({ time: Math.max(0, Math.ceil((DURATION - elapsed) / 1000)), score, lives, combo });
      }
      raf = requestAnimationFrame(step);
    };

    const drawCap = (x: number, y: number, s: number, rot: number, gold: boolean) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const k = s / 100;
      ctx.scale(k, k);
      if (gold) { ctx.shadowColor = "rgba(248,197,60,0.9)"; ctx.shadowBlur = 24; }
      ctx.fillStyle = gold ? "#C98F12" : "#CFC4B0";
      ctx.beginPath();
      ctx.moveTo(-28, 4); ctx.lineTo(-28, 22); ctx.quadraticCurveTo(0, 36, 28, 22); ctx.lineTo(28, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = gold ? "#F8C53C" : "#F2EADA";
      ctx.strokeStyle = gold ? "#FFE7A3" : "#FFFFFF";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(50, 0); ctx.lineTo(0, 24); ctx.lineTo(-50, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = gold ? "#fff" : "#47B5AE";
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(30, 6, 40, 12); ctx.lineTo(40, 34); ctx.stroke();
      ctx.fillStyle = gold ? "#fff" : "#47B5AE";
      ctx.fillRect(36, 32, 8, 14);
      ctx.restore();
    };

    const drawBad = (it: Item) => {
      const s = it.size;
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.rot * 0.5);
      ctx.fillStyle = it.kind === "doc" ? "#F2EADA" : "#FF6B6B";
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.28);
      ctx.fill();
      ctx.strokeStyle = it.kind === "doc" ? "#1A0438" : "#fff";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const k = (s * 0.66) / 24;
      ctx.save();
      ctx.translate(-12 * k, -12 * k);
      ctx.scale(k, k);
      for (const p of icons[it.kind as "car" | "wait" | "doc"]) ctx.stroke(p);
      ctx.restore();
      if (it.kind === "doc") {
        ctx.fillStyle = "#FF6B6B";
        ctx.font = `900 ${Math.round(s * 0.3)}px Alexandria, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("20", 0, s * 0.12);
      }
      if (it.kind === "car") {
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(-4.5 * k, 6.5 * k, 1.6 * k, 0, 7); ctx.arc(4.5 * k, 6.5 * k, 1.6 * k, 0, 7); ctx.fill();
      }
      ctx.restore();
    };

    const drawPlayer = () => {
      const s = pw();
      const x = player.x, base = h - 6;
      ctx.save();
      ctx.translate(x, base);
      // gown
      ctx.fillStyle = "#16111F";
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, 0); ctx.lineTo(-s * 0.36, -s * 0.62); ctx.quadraticCurveTo(0, -s * 0.74, s * 0.36, -s * 0.62); ctx.lineTo(s * 0.5, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#F08A24"; ctx.lineWidth = s * 0.07;
      ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.66); ctx.lineTo(-s * 0.14, 0); ctx.moveTo(s * 0.1, -s * 0.66); ctx.lineTo(s * 0.14, 0); ctx.stroke();
      ctx.fillStyle = "#FBF8F2";
      ctx.beginPath(); ctx.moveTo(-s * 0.08, -s * 0.66); ctx.lineTo(0, -s * 0.4); ctx.lineTo(s * 0.08, -s * 0.66); ctx.fill();
      // ghutra + face
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.ellipse(0, -s * 0.86, s * 0.25, s * 0.27, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#E8B98F";
      ctx.beginPath(); ctx.ellipse(0, -s * 0.84, s * 0.15, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#121016"; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.ellipse(0, -s * 1.0, s * 0.2, s * 0.06, 0, Math.PI, Math.PI * 2); ctx.stroke();
      // smile
      ctx.strokeStyle = "#5a3418"; ctx.lineWidth = s * 0.025;
      ctx.beginPath(); ctx.arc(0, -s * 0.82, s * 0.06, 0.2, Math.PI - 0.2); ctx.stroke();
      // catching hands
      ctx.fillStyle = "#E8B98F";
      ctx.beginPath(); ctx.arc(-s * 0.46, -s * 0.66, s * 0.07, 0, 7); ctx.arc(s * 0.46, -s * 0.66, s * 0.07, 0, 7); ctx.fill();
      ctx.strokeStyle = "#16111F"; ctx.lineWidth = s * 0.1; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-s * 0.32, -s * 0.5); ctx.lineTo(-s * 0.44, -s * 0.64); ctx.moveTo(s * 0.32, -s * 0.5); ctx.lineTo(s * 0.44, -s * 0.64); ctx.stroke();
      ctx.restore();
    };

    const draw = () => {
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      // stadium floor glow
      const g = ctx.createLinearGradient(0, h * 0.7, 0, h);
      g.addColorStop(0, "rgba(87,60,136,0)");
      g.addColorStop(1, "rgba(87,60,136,0.45)");
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.7, w, h * 0.3);
      for (const it of items) {
        if (it.kind === "cap" || it.kind === "gold") drawCap(it.x, it.y, it.size * 1.25, it.rot, it.kind === "gold");
        else drawBad(it);
      }
      drawPlayer();
      for (const pa of parts) { ctx.globalAlpha = Math.max(0, pa.life); ctx.fillStyle = pa.color; ctx.beginPath(); ctx.arc(pa.x, pa.y, pa.r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      ctx.textAlign = "center";
      for (const f of floats) {
        ctx.direction = /[\u0600-\u06FF]/.test(f.text) ? "rtl" : "ltr";
        ctx.globalAlpha = Math.min(1, f.life * 2);
        ctx.font = "900 30px Alexandria, sans-serif";
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      if (hurt > 0) { ctx.fillStyle = `rgba(255,107,107,${hurt * 0.5})`; ctx.fillRect(0, 0, w, h); }
    };

    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      player.target = e.clientX - r.left;
    };
    const onDown = (e: PointerEvent) => { canvas.setPointerCapture(e.pointerId); onPointer(e); };
    const onKey = (e: KeyboardEvent, v: boolean) => {
      if (e.key === "ArrowLeft") { keys.left = v; e.preventDefault(); }
      if (e.key === "ArrowRight") { keys.right = v; e.preventDefault(); }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onPointer);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    raf = requestAnimationFrame((t) => { last = t; step(t); });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onPointer);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" aria-label={copy.howto} />;
}
