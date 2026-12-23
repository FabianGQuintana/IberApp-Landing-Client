// Generado por scripts/water-signs (spots.mjs + emit.mjs) — no editar a mano.
// La escena (scene.webp) se dibuja a partir de estas mismas coordenadas,
// asi que no hace falta medir nada sobre la imagen.

export const SCENE_WIDTH = 720;
export const SCENE_HEIGHT = 900;

export type HotspotKind = "signal" | "distractor";

export interface Hotspot {
  id: string;
  kind: HotspotKind;
  x: number;
  y: number;
  r: number;
}

export const HOTSPOTS: readonly Hotspot[] = [
  { id: "buried-waste",      kind: "signal",     x: 112, y: 196, r: 58 },
  { id: "dead-vegetation",   kind: "signal",     x: 276, y: 190, r: 56 },
  { id: "stirred-mud",       kind: "distractor", x: 462, y: 262, r: 50 },
  { id: "capybara",          kind: "distractor", x: 604, y: 186, r: 56 },
  { id: "algae-bloom",       kind: "signal",     x: 108, y: 346, r: 56 },
  { id: "oil-sheen",         kind: "signal",     x: 328, y: 384, r: 58 },
  { id: "tannin-water",      kind: "distractor", x: 606, y: 366, r: 62 },
  { id: "camalote",          kind: "distractor", x: 476, y: 478, r: 56 },
  { id: "persistent-foam",   kind: "signal",     x:  96, y: 526, r: 56 },
  { id: "dead-fish",         kind: "signal",     x: 272, y: 552, r: 58 },
  { id: "irupe",             kind: "distractor", x: 620, y: 566, r: 58 },
  { id: "sunken-log",        kind: "distractor", x: 436, y: 650, r: 54 },
  { id: "bottom-bubbling",   kind: "signal",     x: 196, y: 690, r: 54 },
  { id: "murky-patch",       kind: "signal",     x: 604, y: 716, r: 58 },
  { id: "caiman",            kind: "distractor", x: 350, y: 818, r: 54 },
] as const;
