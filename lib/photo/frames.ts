/**
 * Carnival cut-out boards drawn as original SVG, 1080×1350 (4:5).
 * Colours follow the real KFUPM graduation uniform shown in the council's deck:
 * white thobe + white ghutra + black iqal, black graduation shawl with orange/gold trim.
 * Each figure is drawn in a local space where the face opening is centred on (0,0).
 */
import type { FrameId } from "@/lib/content";

export const W = 1080;
export const H = 1350;

export type Hole = { cx: number; cy: number; rx: number; ry: number };
export type FrameDef = { id: FrameId; holes: Hole[]; zoom: number; svg: string };

const C = {
  thobe: "#FBF8F2",
  thobeShade: "#E6DED0",
  ghutra: "#FFFFFF",
  fold: "#DAD3E6",
  iqal: "#121016",
  bisht: "#16111F",
  bishtHi: "#2C2340",
  abaya: "#15101E",
  hijab: "#30244A",
  hijabHi: "#4C3D6C",
  trim: "#F08A24",
  gold: "#F8C53C",
  green: "#0E8A4A",
  gown: "#1D1430",
  gownHi: "#32264B",
  capTop: "#17112A",
  capEdge: "#5B4A86",
};

/** Mortarboard centred on (0,0); tassel falls to +x. */
function cap(tassel: "right" | "left" = "right") {
  const s = tassel === "right" ? 1 : -1;
  return `
  <path d="M-98 6 L-98 58 C-98 92 98 92 98 58 L98 6 Z" fill="${C.capTop}"/>
  <path d="M-98 30 C-60 46 60 46 98 30" stroke="${C.capEdge}" stroke-width="4" fill="none" opacity=".6"/>
  <path d="M0 -74 L178 0 L0 74 L-178 0 Z" fill="${C.capTop}" stroke="${C.capEdge}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M0 -58 L140 0" stroke="#fff" stroke-opacity=".08" stroke-width="10"/>
  <path d="M0 0 C${40 * s} 6 ${110 * s} 18 ${150 * s} 34 L${150 * s} 122" stroke="${C.gold}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M${142 * s} 118 h${16 * s} l${6 * s} 60 h${-28 * s} Z" fill="${C.gold}"/>
  <circle cx="0" cy="0" r="10" fill="${C.gold}"/>`;
}

/** Graduation shawl trim: orange band with a gold pinstripe, running down a front edge. */
function trim(d: string) {
  return `<path d="${d}" stroke="${C.trim}" stroke-width="30" fill="none" stroke-linecap="round"/>
  <path d="${d}" stroke="${C.gold}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="0" transform="translate(0,0)"/>`;
}

function emblem(x: number, y: number) {
  return `<g transform="translate(${x} ${y})"><circle r="34" fill="none" stroke="${C.gold}" stroke-width="6"/><path d="M0 -18 L14 8 H-14 Z" fill="${C.gold}"/><circle r="5" cy="14" fill="${C.gold}"/></g>`;
}

const MALE_HOLE = { rx: 132, ry: 168 };
function male() {
  return `
  <path d="M-340 330 C-250 262 -150 246 -80 240 L80 240 C150 246 250 262 340 330 L470 1100 L-470 1100 Z" fill="${C.thobe}"/>
  <path d="M0 250 V760" stroke="${C.thobeShade}" stroke-width="6"/>
  <path d="M-80 238 C-180 252 -300 284 -370 352 L-500 1100 L-120 1100 C-130 860 -110 560 -60 300 Z" fill="${C.bisht}"/>
  <path d="M80 238 C180 252 300 284 370 352 L500 1100 L120 1100 C130 860 110 560 60 300 Z" fill="${C.bisht}"/>
  <path d="M-370 352 L-470 1100" stroke="${C.bishtHi}" stroke-width="10" opacity=".7"/>
  <path d="M370 352 L470 1100" stroke="${C.bishtHi}" stroke-width="10" opacity=".7"/>
  ${trim("M-62 300 C-104 540 -126 840 -118 1100")}
  ${trim("M62 300 C104 540 126 840 118 1100")}
  ${emblem(-230, 560)}
  <path d="M0 -252 C150 -252 222 -150 222 -6 C222 118 248 226 330 322 L244 430 C186 340 150 262 118 206 L-118 206 C-150 262 -186 340 -244 430 L-330 322 C-248 226 -222 118 -222 -6 C-222 -150 -150 -252 0 -252Z" fill="${C.ghutra}"/>
  <path d="M-196 60 C-200 160 -230 250 -292 330" stroke="${C.fold}" stroke-width="6" fill="none"/>
  <path d="M196 60 C200 160 230 250 292 330" stroke="${C.fold}" stroke-width="6" fill="none"/>
  <path d="M-150 206 C-170 280 -200 340 -240 400" stroke="${C.fold}" stroke-width="5" fill="none"/>
  <path d="M-206 -150 C-124 -236 124 -236 206 -150" stroke="${C.iqal}" stroke-width="24" fill="none" stroke-linecap="round"/>
  <path d="M-214 -112 C-128 -198 128 -198 214 -112" stroke="${C.iqal}" stroke-width="24" fill="none" stroke-linecap="round"/>
  <g transform="translate(250 -400) rotate(-20) scale(.95)">${cap("left")}</g>
  <path d="M110 -330 l-28 -22 M150 -350 l-14 -34 M70 -300 l-36 -8" stroke="${C.gold}" stroke-width="7" stroke-linecap="round" opacity=".9"/>`;
}

const FEMALE_HOLE = { rx: 128, ry: 162 };
function female() {
  return `
  <path d="M-350 336 C-260 262 -160 244 -70 236 L70 236 C160 244 260 262 350 336 L480 1100 L-480 1100 Z" fill="${C.abaya}"/>
  <path d="M-350 336 L-480 1100" stroke="${C.bishtHi}" stroke-width="10" opacity=".7"/>
  <path d="M350 336 L480 1100" stroke="${C.bishtHi}" stroke-width="10" opacity=".7"/>
  <path d="M0 -236 C140 -236 206 -140 206 -10 C206 120 236 230 300 320 C220 400 110 430 0 432 C-110 430 -220 400 -300 320 C-236 230 -206 120 -206 -10 C-206 -140 -140 -236 0 -236Z" fill="${C.hijab}"/>
  <path d="M-170 70 C-176 170 -210 250 -262 318" stroke="${C.hijabHi}" stroke-width="7" fill="none"/>
  <path d="M170 70 C176 170 210 250 262 318" stroke="${C.hijabHi}" stroke-width="7" fill="none"/>
  <path d="M-120 330 C-60 380 60 380 120 330" stroke="${C.hijabHi}" stroke-width="6" fill="none"/>
  ${trim("M-150 300 C-170 520 -170 820 -160 1100")}
  ${trim("M150 300 C170 520 170 820 160 1100")}
  ${emblem(-250, 620)}
  <g transform="translate(0 -232) rotate(-5)">${cap("right")}</g>`;
}

const CLASSIC_HOLE = { rx: 142, ry: 182 };
function classic() {
  return `
  <path d="M-350 330 C-260 262 -160 244 -76 238 L76 238 C160 244 260 262 350 330 L480 1100 L-480 1100 Z" fill="${C.gown}"/>
  <path d="M-76 238 L0 380 L76 238 Z" fill="${C.thobe}"/>
  <path d="M-350 330 L-480 1100" stroke="${C.gownHi}" stroke-width="10"/>
  <path d="M350 330 L480 1100" stroke="${C.gownHi}" stroke-width="10"/>
  <path d="M-96 236 C-140 300 -160 420 -170 560 L-176 1100 L-96 1100 L-90 560 C-80 440 -40 340 0 380 Z" fill="${C.green}"/>
  <path d="M96 236 C140 300 160 420 170 560 L176 1100 L96 1100 L90 560 C80 440 40 340 0 380 Z" fill="${C.green}"/>
  <path d="M-170 560 L-176 1100 M170 560 L176 1100" stroke="${C.gold}" stroke-width="7"/>
  <path d="M-96 1100 L-90 560 M96 1100 L90 560" stroke="${C.gold}" stroke-width="7"/>
  <path d="M-150 182 C-150 236 -110 252 -76 258 M150 182 C150 236 110 252 76 258" stroke="${C.gown}" stroke-width="40" fill="none"/>
  <g transform="translate(0 -196) rotate(4)">${cap("right")}</g>`;
}

function figure(kind: "male" | "female" | "classic") {
  return kind === "male" ? male() : kind === "female" ? female() : classic();
}
const holeOf = (kind: "male" | "female" | "classic") => (kind === "male" ? MALE_HOLE : kind === "female" ? FEMALE_HOLE : CLASSIC_HOLE);

function wrap(groups: string, holes: Hole[]) {
  const cut = holes.map((h) => `<ellipse cx="${h.cx}" cy="${h.cy}" rx="${h.rx}" ry="${h.ry}" fill="#000"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${cut}</mask></defs>
<g mask="url(#m)">${groups}</g></svg>`;
}

function single(id: Exclude<FrameId, "team">, kind: "male" | "female" | "classic"): FrameDef {
  const cx = 540, cy = 590, s = 1;
  const h = holeOf(kind);
  const holes = [{ cx, cy, rx: h.rx * s, ry: h.ry * s }];
  return { id, holes, zoom: 1.5, svg: wrap(`<g transform="translate(${cx} ${cy}) scale(${s})">${figure(kind)}</g>`, holes) };
}

function team(): FrameDef {
  // Back row first so front shoulders overlap naturally.
  const people: { kind: "male" | "female" | "classic"; cx: number; cy: number; s: number }[] = [
    { kind: "female", cx: 668, cy: 560, s: 0.6 },
    { kind: "male", cx: 412, cy: 560, s: 0.6 },
    { kind: "classic", cx: 170, cy: 640, s: 0.6 },
    { kind: "male", cx: 910, cy: 640, s: 0.6 },
  ];
  const holes = people.map((p) => {
    const h = holeOf(p.kind);
    return { cx: p.cx, cy: p.cy, rx: h.rx * p.s, ry: h.ry * p.s };
  });
  const groups = people.map((p) => `<g transform="translate(${p.cx} ${p.cy}) scale(${p.s})">${figure(p.kind)}</g>`).join("");
  return { id: "team", holes, zoom: 1, svg: wrap(groups, holes) };
}

export const FRAMES: Record<FrameId, FrameDef> = {
  male: single("male", "male"),
  female: single("female", "female"),
  classic: single("classic", "classic"),
  team: team(),
};

export const FRAME_ORDER: FrameId[] = ["male", "female", "classic", "team"];

export const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
