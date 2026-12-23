import { createRandom } from "@/lib/games/shared/random";
import type { DesignLayout } from "@/lib/games/shared/layout";

// night-voices (Voces de la noche): a night outing with a guide at Cambyretá, as pure data (no Phaser, importable in
// Node). Every number of the mechanic lives here. Positions: logical design px of each layout (P17); times: game ms.
//
// Each round a voice sounds in the dark and the player picks who it was among three options. The flashlight shows a
// hint (the animal's eyeshine), but held too long it dazzles the animal and it leaves. Too many misses and the outing
// ends (outcome "outing").

export type Difficulty = "calm" | "normal" | "fast";
export type AnimalId = "urutau" | "barn-owl" | "great-horned-owl" | "pauraque" | "limpkin" | "maned-wolf" | "frogs" | "lapwing";

export const ANIMAL_IDS: AnimalId[] = ["urutau", "barn-owl", "great-horned-owl", "pauraque", "limpkin", "maned-wolf", "frogs", "lapwing"];

/** Eyeshine under the flashlight: color, eye radius, distance between the eyes and height over the ground (design px). */
export const EYES: Record<AnimalId, { color: number; r: number; gap: number; height: number }> = {
  urutau: { color: 0xffb020, r: 9, gap: 26, height: 210 },
  "barn-owl": { color: 0x9a7a5a, r: 9, gap: 30, height: 190 },
  "great-horned-owl": { color: 0xffd23f, r: 11, gap: 34, height: 230 },
  pauraque: { color: 0xff5a3c, r: 7, gap: 22, height: 40 },
  limpkin: { color: 0xffe08a, r: 6, gap: 18, height: 110 },
  "maned-wolf": { color: 0x9dffb0, r: 8, gap: 34, height: 90 },
  frogs: { color: 0xfff6c8, r: 4, gap: 12, height: 18 },
  lapwing: { color: 0xff6a3d, r: 5, gap: 16, height: 50 },
};

/** Per difficulty: rounds, misses allowed before the outing ends (the outing ends at this many), flashlight budget. */
export const DIFFICULTY: Record<Difficulty, { rounds: number; maxMisses: number; lightMs: number }> = {
  calm: { rounds: 5, maxMisses: 3, lightMs: 2_200 },
  normal: { rounds: 6, maxMisses: 3, lightMs: 1_600 },
  fast: { rounds: 8, maxMisses: 3, lightMs: 1_100 },
};

/** Points: a right answer, and the bonus for answering without using the flashlight. */
export const POINTS = { right: 20, darkBonus: 10 } as const;
/** Pause after an answer before the next round (the panel shows the animal's text meanwhile). */
export const NEXT_ROUND_MS = 3_200;
/** The first voice of a round sounds after this. */
export const VOICE_DELAY_MS = 600;

export const difficultyOf = (id: string | undefined): Difficulty => (id === "normal" || id === "fast" ? id : "calm");

export interface Round {
  answer: AnimalId;
  /** The three options in the order shown, the answer among them. */
  options: AnimalId[];
}

export interface Outing {
  difficulty: Difficulty;
  rounds: Round[];
}

/** The planned outing: every round a different animal; the seed only changes order and options. */
export function buildOuting({ difficulty, seed }: { difficulty?: string; seed?: number }, random: () => number = createRandom(seed)): Outing {
  const level = difficultyOf(difficulty);
  const answers = [...ANIMAL_IDS];
  shuffle(answers, random);
  const rounds = answers.slice(0, DIFFICULTY[level].rounds).map((answer) => {
    const others = ANIMAL_IDS.filter((a) => a !== answer);
    shuffle(others, random);
    const options = [answer, others[0], others[1]];
    shuffle(options, random);
    return { answer, options };
  });
  return { difficulty: level, rounds };
}

/* ---------------------------------------------- geometry ---------------------------------------------- */

export interface Geometry {
  width: number;
  height: number;
  ground: number;
  /** Where the animal hides (x, ground line) and the flashlight's lit circle radius. */
  spot: { x: number; y: number; r: number };
  /** The three option cards. */
  options: { x: number; y: number; w: number; h: number }[];
  /** "Escuchar de nuevo" and "Linterna" buttons. */
  replay: { x: number; y: number; r: number };
  light: { x: number; y: number; r: number };
  /** The flashlight's battery bar. */
  battery: { x: number; y: number; width: number; height: number };
}

export function geometry(layout: DesignLayout): Geometry {
  if (layout === "portrait") {
    const options = [0, 1, 2].map((i) => ({ x: 360, y: 640 + i * 78, w: 560, h: 64 }));
    return {
      width: 720,
      height: 900,
      ground: 470,
      spot: { x: 360, y: 470, r: 150 },
      options,
      replay: { x: 110, y: 90, r: 46 },
      light: { x: 610, y: 90, r: 46 },
      battery: { x: 470, y: 158, width: 200, height: 12 },
    };
  }
  const options = [0, 1, 2].map((i) => ({ x: 640 + (i - 1) * 330, y: 640, w: 300, h: 72 }));
  return {
    width: 1280,
    height: 720,
    ground: 470,
    spot: { x: 640, y: 470, r: 170 },
    options,
    replay: { x: 150, y: 300, r: 52 },
    light: { x: 1130, y: 300, r: 52 },
    battery: { x: 1030, y: 372, width: 200, height: 12 },
  };
}

function shuffle<T>(list: T[], random: () => number) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}
