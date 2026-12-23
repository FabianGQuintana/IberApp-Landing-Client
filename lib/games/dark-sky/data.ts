import { createRandom } from "@/lib/games/shared/random";
import type { DesignLayout } from "@/lib/games/shared/layout";

// dark-sky (Cielo oscuro): the night as pure data (no Phaser, importable in Node). Every number of the mechanic lives
// here, so tuning it never touches the scene. Positions: logical design px of each layout (P17); times: game ms.
//
// The play: night over the estero, a small village on the horizon. Its lights turn on one by one, and each badly made
// light pours glow into the sky, which hides the stars. The player picks a tool (shield, warm lamp, sensor) and fixes
// each light with the right one. Too much glow and the sky is lost (outcome "glow").

export type Difficulty = "calm" | "normal" | "fast";
export type ToolId = "shield" | "warm" | "sensor";
export type LightType = "globe" | "uplight" | "dock" | "street" | "sign" | "shed";

/** Which tool fixes each kind of light (one per light; two lights per tool). */
export const FIX: Record<LightType, ToolId> = {
  globe: "shield",
  uplight: "shield",
  dock: "warm",
  street: "warm",
  sign: "sensor",
  shed: "sensor",
};

export const TOOLS: ToolId[] = ["shield", "warm", "sensor"];
export const LIGHT_TYPES = Object.keys(FIX) as LightType[];

/**
 * Per difficulty: lights in the night, time between two lights turning on, glow added per second by each light left
 * unfixed, glow a wrong tool adds at once, and the quiet time after the last light before the night ends.
 */
export const DIFFICULTY: Record<Difficulty, { lights: number; intervalMs: number; glowPerLight: number; wrongGlow: number; tailMs: number }> = {
  calm: { lights: 8, intervalMs: 5_500, glowPerLight: 2.2, wrongGlow: 6, tailMs: 6_000 },
  normal: { lights: 10, intervalMs: 4_500, glowPerLight: 2.8, wrongGlow: 8, tailMs: 6_000 },
  fast: { lights: 12, intervalMs: 3_600, glowPerLight: 3.4, wrongGlow: 10, tailMs: 6_000 },
};

/** The glow, 0–100: at 100 the sky is lost. While every lit light is fixed it clears by itself at `recover` per s. */
export const GLOW = { max: 100, recover: 5 } as const;
/** The first light turns on after this. */
export const FIRST_LIGHT_MS = 2_000;

/** Points: a light fixed with the right tool at the first try, or after a wrong try. */
export const POINTS = { firstTry: 20, later: 10 } as const;

/** Stars in the sky; the counter shows how many are visible, in steps of `counterStep`. */
export const STARS = { count: 240, counterStep: 10 } as const;

export const difficultyOf = (id: string | undefined): Difficulty => (id === "normal" || id === "fast" ? id : "calm");

export interface NightLight {
  /** "light-1"… in the order they turn on. */
  id: string;
  type: LightType;
  /** Index of its slot in the village (geometry().slots). */
  slot: number;
  /** Game ms at which it turns on. */
  onAt: number;
}

export interface Night {
  difficulty: Difficulty;
  durationMs: number;
  lights: NightLight[];
}

/**
 * The planned night. The seed only changes order and places: every light type appears (each tool is needed at least
 * twice), and the lights turn on at a fixed rhythm. `random` defaults to the seeded generator.
 */
export function buildNight({ difficulty, seed }: { difficulty?: string; seed?: number }, random: () => number = createRandom(seed)): Night {
  const level = difficultyOf(difficulty);
  const { lights, intervalMs, tailMs } = DIFFICULTY[level];
  const types: LightType[] = Array.from({ length: lights }, (_, i) => LIGHT_TYPES[i % LIGHT_TYPES.length]);
  shuffle(types, random);
  const slots = Array.from({ length: SLOT_COUNT }, (_, i) => i);
  shuffle(slots, random);
  const plan = types.map((type, i) => ({ id: `light-${i + 1}`, type, slot: slots[i], onAt: FIRST_LIGHT_MS + i * intervalMs }));
  return { difficulty: level, durationMs: FIRST_LIGHT_MS + (lights - 1) * intervalMs + tailMs, lights: plan };
}

/** Glow after `dtMs` with `unfixed` lit lights left unfixed. Pure. */
export function stepGlow(glow: number, unfixed: number, dtMs: number, difficulty: Difficulty): number {
  const rate = unfixed > 0 ? unfixed * DIFFICULTY[difficulty].glowPerLight : -GLOW.recover;
  return Math.max(0, Math.min(GLOW.max, glow + (rate * dtMs) / 1000));
}

/** Stars visible with this glow: each star has a brightness in [0, 1); a star shows while brightness ≥ glow / max. */
export function visibleStars(brightness: readonly number[], glow: number): number {
  const threshold = glow / GLOW.max;
  return brightness.filter((b) => b >= threshold).length;
}

/* ---------------------------------------------- geometry ---------------------------------------------- */

export const SLOT_COUNT = 12;

/** The glow bar, top left, the same in both layouts (design px). Its name is DOM text (overlay). */
export const GLOW_BAR = { x: 28, y: 28, width: 220, height: 14 } as const;

export interface Geometry {
  width: number;
  height: number;
  /** Where the land meets the sky. */
  horizon: number;
  /** Light slots of the village, left to right. `r`: tap radius. */
  slots: { x: number; y: number; r: number }[];
  /** The three tool buttons, in TOOLS order. */
  tools: { x: number; y: number; r: number }[];
}

/** The scene's layout in each design size (16:9: 1280 × 720 · 4:5: 720 × 900). */
export function geometry(layout: DesignLayout): Geometry {
  if (layout === "portrait") {
    const width = 720;
    const height = 900;
    const horizon = 600;
    // Two rows: the back row higher, so 12 lights fit in 720 px with room for a finger.
    const slots = Array.from({ length: SLOT_COUNT }, (_, i) => {
      const back = i % 2 === 1;
      // r is generous for fingers: neighbors may overlap, and a tap takes the nearest light.
      return { x: Math.round(70 + i * 52.7), y: back ? horizon - 74 : horizon - 26, r: 44 };
    });
    const tools = TOOLS.map((_, i) => ({ x: 360 + (i - 1) * 170, y: 790, r: 50 }));
    return { width, height, horizon, slots, tools };
  }
  const width = 1280;
  const height = 720;
  const horizon = 520;
  const slots = Array.from({ length: SLOT_COUNT }, (_, i) => ({ x: Math.round(150 + i * 89), y: horizon - (i % 3 === 1 ? 58 : 28), r: 36 }));
  const tools = TOOLS.map((_, i) => ({ x: 640 + (i - 1) * 180, y: 636, r: 48 }));
  return { width, height, horizon, slots, tools };
}

function shuffle<T>(list: T[], random: () => number) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}
