"use client";
/**
 * Tiny Web Audio synth: no audio files to download over booth Wi-Fi.
 * Quiet by default; the shell's mute toggle sets `muted`.
 */
type Kind = "tap" | "spin" | "tick" | "win" | "beep" | "go" | "hit" | "catch" | "gold";

let ctx: AudioContext | null = null;
let muted = false;
const VOLUME = 0.12;

export function setMuted(m: boolean) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 1, at = 0, slideTo?: number) {
  const c = ac();
  if (!c || muted) return;
  const t0 = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(VOLUME * gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export function play(kind: Kind) {
  switch (kind) {
    case "tap": return tone(660, 0.06, "triangle", 0.6);
    case "tick": return tone(1500, 0.025, "square", 0.25);
    case "beep": return tone(880, 0.14, "sine", 0.9);
    case "go": return tone(1320, 0.3, "sine", 1);
    case "catch": return tone(740, 0.08, "triangle", 0.7, 0, 1100);
    case "gold": [880, 1175, 1568].forEach((f, i) => tone(f, 0.12, "triangle", 0.8, i * 0.06)); return;
    case "hit": return tone(180, 0.22, "sawtooth", 0.7, 0, 70);
    case "spin": return tone(300, 0.5, "triangle", 0.5, 0, 900);
    case "win": [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, "triangle", 0.9, i * 0.09)); return;
  }
}

/** Call on the first touch so iOS allows audio. */
export function unlockAudio() { ac(); }
