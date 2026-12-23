import type { SoundEffect } from "@/lib/games/shared/sound";

// night-voices' interface sounds (the animals' voices are in voices.ts), synthesized, played through playEffect.
export const SOUNDS = {
  right: [
    { type: "sine", from: 660, ms: 70 },
    { type: "sine", from: 880, ms: 70 },
    { type: "sine", from: 1175, ms: 110, volume: 0.18 },
  ],
  wrong: [{ type: "triangle", from: 260, to: 200, ms: 200, volume: 0.28 }],
  /** The animal was dazzled and left: a quick rustle away. */
  fled: [{ type: "triangle", from: 600, to: 180, ms: 260, volume: 0.22 }],
  lost: [
    { type: "triangle", from: 392, ms: 160 },
    { type: "triangle", from: 311, ms: 160 },
    { type: "triangle", from: 233, to: 175, ms: 380 },
  ],
  end: [
    { type: "sine", from: 523, ms: 90 },
    { type: "sine", from: 659, ms: 90 },
    { type: "sine", from: 784, ms: 90 },
    { type: "sine", from: 1046, ms: 200 },
  ],
} satisfies Record<string, SoundEffect>;
