/**
 * Photo-booth boards, 1080×1350 (4:5), built from real cut-out bodies (public/booth/*.webp).
 * Body images are 768×1376; face geometry below is in that image's pixel space.
 * The face area of the source photo is always inside the opening, so no source face ever shows.
 */
import type { FrameId } from "@/lib/content";

export const W = 1080;
export const H = 1350;
export const BODY_W = 768;
export const BODY_H = 1376;

export type Kind = "male" | "female";
export type Hole = { cx: number; cy: number; rx: number; ry: number };
export type Person = { kind: Kind; x: number; y: number; s: number };
export type FrameDef = { id: FrameId; people: Person[]; holes: Hole[]; zoom: number };

/** Face opening per body, in body-image pixels (it extends above the image top). */
export const FACE: Record<Kind, Hole> = {
  male: { cx: 385, cy: -24, rx: 100, ry: 134 },
  female: { cx: 383, cy: -66, rx: 88, ry: 118 },
};

/**
 * Headwear continued above the photo's top edge: outer contour in body-image pixels.
 * Male: white ghutra (with black iqal); female: black tarha.
 */
export const HEADWEAR: Record<Kind, { outer: string; iqal?: string[] }> = {
  male: {
    outer: "M246 4 C236 -96 282 -196 390 -200 C498 -196 544 -96 534 4 Z",
    iqal: ["M258 -118 C300 -176 480 -176 522 -118", "M252 -86 C296 -146 484 -146 528 -86"],
  },
  female: {
    outer: "M262 4 C250 -118 298 -226 383 -230 C468 -226 518 -118 506 4 Z",
  },
};

function person(kind: Kind, faceX: number, holeTop: number, s: number): Person {
  const f = FACE[kind];
  return { kind, s, x: faceX - f.cx * s, y: holeTop - (f.cy - f.ry) * s };
}

function holeOf(p: Person): Hole {
  const f = FACE[p.kind];
  return { cx: p.x + f.cx * p.s, cy: p.y + f.cy * p.s, rx: f.rx * p.s, ry: f.ry * p.s };
}

function frame(id: FrameId, people: Person[], zoom: number): FrameDef {
  return { id, people, holes: people.map(holeOf), zoom };
}

export const FRAMES: Record<FrameId, FrameDef> = {
  male: frame("male", [person("male", 540, 250, 1.3)], 1.1),
  female: frame("female", [person("female", 540, 250, 1.3)], 1.1),
  // Back row first so front shoulders overlap naturally.
  team: frame(
    "team",
    [person("female", 662, 300, 0.64), person("male", 418, 300, 0.64), person("female", 176, 372, 0.64), person("male", 904, 372, 0.64)],
    1,
  ),
};

export const FRAME_ORDER: FrameId[] = ["male", "female", "team"];
