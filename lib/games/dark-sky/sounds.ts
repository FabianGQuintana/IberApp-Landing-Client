import type { SoundEffect } from "@/lib/games/shared/sound";

// dark-sky's sound effects, synthesized (no files), played through shared/sound.ts playEffect (nothing while muted).
export const SOUNDS = {
  /** A light turns on in the village: a soft electric click. */
  lightOn: [{ type: "square", from: 1200, to: 900, ms: 40, volume: 0.08 }],
  /** A tool picked. */
  pick: [{ type: "sine", from: 520, ms: 60, volume: 0.18 }],
  /** A light fixed with the right tool: a bright twinkle. */
  right: [
    { type: "sine", from: 784, ms: 70 },
    { type: "sine", from: 1046, ms: 70 },
    { type: "sine", from: 1568, ms: 120, volume: 0.18 },
  ],
  /** A wrong tool: a short low buzz (never harsh). */
  wrong: [{ type: "triangle", from: 220, to: 180, ms: 180, volume: 0.3 }],
  /** The glow covered the sky. */
  lost: [
    { type: "triangle", from: 392, ms: 160 },
    { type: "triangle", from: 311, ms: 160 },
    { type: "triangle", from: 233, to: 175, ms: 380 },
  ],
  /** Dawn: the night is over with the sky looked after. */
  end: [
    { type: "sine", from: 523, ms: 90 },
    { type: "sine", from: 659, ms: 90 },
    { type: "sine", from: 784, ms: 90 },
    { type: "sine", from: 1046, ms: 200 },
  ],
} satisfies Record<string, SoundEffect>;
