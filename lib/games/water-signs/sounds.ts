import type { SoundEffect } from "@/lib/games/shared/sound";

// water-signs' sound effects, synthesized (no files), played through shared/sound.ts playEffect (nothing while muted).
// A found signal sounds bright and a healthy element sounds soft: neither is harsh, a false alarm does not subtract.
export const SOUNDS = {
  /** A signal of pollution marked: three quick rising notes, like a discovery. */
  signal: [
    { type: "sine", from: 660, ms: 70 },
    { type: "sine", from: 880, ms: 70 },
    { type: "sine", from: 1175, ms: 110 },
  ],
  /** A healthy element marked (false alarm): a soft low "boop". */
  distractor: [{ type: "triangle", from: 392, to: 294, ms: 180, volume: 0.3 }],
  /** The closing question, answered with the landfill. */
  right: [
    { type: "sine", from: 660, ms: 70 },
    { type: "sine", from: 880, ms: 70 },
  ],
  /** The closing question, answered with another origin. */
  wrong: [{ type: "triangle", from: 330, to: 220, ms: 180 }],
} satisfies Record<string, SoundEffect>;
