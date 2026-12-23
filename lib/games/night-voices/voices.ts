import type { GameAudio } from "@/lib/games/contract";
import type { AnimalId } from "./data";

// The animals' voices. A real recording is used when public/games/night-voices/<id>.mp3 exists (see
// assets-src/night-voices/README.md for sources and licenses); otherwise each voice is synthesized here with Web Audio
// (oscillators, filtered noise and envelopes), so the game always works with no files and no network. No Phaser here.

/** Builds the voice on the context, starting at `at` (context seconds). Returns its length in seconds. */
type Voice = (audio: GameAudio, at: number) => number;

const SILENT = 0.0001;

function tone(
  audio: GameAudio,
  at: number,
  { type = "sine", from, to, ms, volume = 0.25, vibrato = 0, filter }: { type?: OscillatorType; from: number; to?: number; ms: number; volume?: number; vibrato?: number; filter?: number },
) {
  const { context, output } = audio;
  const seconds = ms / 1000;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
  let last: AudioNode = osc;
  const extra: AudioNode[] = [];
  if (vibrato) {
    const lfo = context.createOscillator();
    const depth = context.createGain();
    lfo.frequency.value = 6;
    depth.gain.value = vibrato;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(at);
    lfo.stop(at + seconds);
    extra.push(lfo, depth);
  }
  if (filter) {
    const lp = context.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = filter;
    last.connect(lp);
    last = lp;
    extra.push(lp);
  }
  gain.gain.setValueAtTime(SILENT, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.04, seconds / 4));
  gain.gain.setValueAtTime(volume, at + seconds * 0.7);
  gain.gain.exponentialRampToValueAtTime(SILENT, at + seconds);
  last.connect(gain).connect(output);
  osc.onended = () => [osc, gain, ...extra].forEach((n) => n.disconnect());
  osc.start(at);
  osc.stop(at + seconds);
}

let noiseBuffer: AudioBuffer | null = null;
function noise(audio: GameAudio, at: number, { ms, low, high, volume = 0.3 }: { ms: number; low: number; high: number; volume?: number }) {
  const { context, output } = audio;
  if (!noiseBuffer || noiseBuffer.sampleRate !== context.sampleRate) {
    noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const seconds = ms / 1000;
  const source = context.createBufferSource();
  source.buffer = noiseBuffer;
  const band = context.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = Math.sqrt(low * high);
  band.Q.value = Math.sqrt(low * high) / (high - low);
  const gain = context.createGain();
  gain.gain.setValueAtTime(SILENT, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.05);
  gain.gain.exponentialRampToValueAtTime(volume * 0.5, at + seconds * 0.6);
  gain.gain.exponentialRampToValueAtTime(SILENT, at + seconds);
  source.connect(band).connect(gain).connect(output);
  source.onended = () => [source, band, gain].forEach((n) => n.disconnect());
  source.start(at);
  source.stop(at + seconds);
}

/**
 * A pulsed call (frogs' "crrrc"): `pulses` very short clicks of a tone at `rate` per second, rising or falling from
 * `from` to `to` over the call. Each click has its own envelope, which is what makes it sound grainy and not whistled.
 */
function trill(audio: GameAudio, at: number, { from, to = from, pulses, rate, volume = 0.22, type = "triangle" }: { from: number; to?: number; pulses: number; rate: number; volume?: number; type?: OscillatorType }) {
  for (let i = 0; i < pulses; i++) {
    const k = pulses > 1 ? i / (pulses - 1) : 0;
    const f = from * Math.pow(to / from, k);
    // Louder in the middle of the call, like a real croak.
    const v = volume * (0.55 + 0.45 * Math.sin(Math.PI * k));
    tone(audio, at + i / rate, { type, from: f, to: f * 0.92, ms: Math.max(6, 1000 / rate - 6), volume: v });
  }
  return pulses / rate;
}

/** A harsh, metallic note (the lapwing's "kek"): a buzzy sawtooth plus a detuned square, through a bright filter. */
function harsh(audio: GameAudio, at: number, { from, to, ms, volume }: { from: number; to: number; ms: number; volume: number }) {
  tone(audio, at, { type: "sawtooth", from, to, ms, volume, filter: 5_200 });
  tone(audio, at, { type: "square", from: from * 1.02, to: to * 1.02, ms, volume: volume * 0.55, filter: 4_200 });
  tone(audio, at, { type: "sine", from: from / 2, to: to / 2, ms, volume: volume * 0.6 });
}

export const SYNTH: Record<AnimalId, Voice> = {
  // Five descending, wavering notes.
  urutau: (audio, at) => {
    const notes = [760, 640, 560, 480, 400];
    notes.forEach((f, i) => tone(audio, at + i * 0.62, { from: f, to: f * 0.94, ms: 520, vibrato: 6, volume: 0.22 }));
    return notes.length * 0.62;
  },
  // A long rough screech.
  "barn-owl": (audio, at) => {
    noise(audio, at, { ms: 1_300, low: 2_200, high: 5_500, volume: 0.45 });
    noise(audio, at + 1.8, { ms: 1_100, low: 2_400, high: 6_000, volume: 0.4 });
    return 2.9;
  },
  // Deep hoots: hu, hu-hu, huuu.
  "great-horned-owl": (audio, at) => {
    const beats: [number, number][] = [
      [0, 260],
      [0.55, 180],
      [0.8, 180],
      [1.15, 700],
    ];
    for (const [t, ms] of beats) tone(audio, at + t, { from: 300, to: 270, ms, volume: 0.32, filter: 900 });
    return 1.9;
  },
  // "cu-ri-áo", twice.
  pauraque: (audio, at) => {
    for (const offset of [0, 1.4]) {
      tone(audio, at + offset, { from: 1_300, ms: 110, volume: 0.2 });
      tone(audio, at + offset + 0.18, { from: 1_500, to: 2_500, ms: 380, volume: 0.22 });
      tone(audio, at + offset + 0.56, { from: 2_500, to: 1_600, ms: 380, volume: 0.2 });
    }
    return 2.4;
  },
  // A loud wailing "carrr-ao", twice.
  limpkin: (audio, at) => {
    for (const offset of [0, 1.2]) {
      tone(audio, at + offset, { type: "sawtooth", from: 900, to: 1_350, ms: 320, volume: 0.18, vibrato: 60, filter: 2_600 });
      tone(audio, at + offset + 0.32, { type: "sawtooth", from: 1_350, to: 700, ms: 520, volume: 0.18, filter: 2_200 });
    }
    return 2.1;
  },
  // A low hoarse "uoh", three times, slowly.
  "maned-wolf": (audio, at) => {
    for (const offset of [0, 1.1, 2.2]) {
      tone(audio, at + offset, { type: "sawtooth", from: 210, to: 150, ms: 480, volume: 0.3, filter: 700 });
      noise(audio, at + offset, { ms: 420, low: 200, high: 900, volume: 0.12 });
    }
    return 2.8;
  },
  // A night chorus of the estero: small tree frogs' grainy "crrrc-crrrc" at three pitches, overlapping, and the rana
  // criolla's low "toc" underneath.
  frogs: (audio, at) => {
    const voices = [
      { from: 1_900, to: 2_150, start: 0, every: 0.62, pulses: 9, rate: 55 },
      { from: 1_350, to: 1_500, start: 0.21, every: 0.78, pulses: 12, rate: 48 },
      { from: 2_500, to: 2_700, start: 0.4, every: 0.55, pulses: 7, rate: 62 },
    ];
    for (const v of voices) {
      for (let t = v.start; t < 2.7; t += v.every) trill(audio, at + t, { from: v.from, to: v.to, pulses: v.pulses, rate: v.rate, volume: 0.16 });
    }
    for (const t of [0.3, 1.25, 2.1]) tone(audio, at + t, { from: 420, to: 260, ms: 90, volume: 0.34 });
    return 3;
  },
  // The tero's alarm: loud, metallic and hurried "kek-kek… tero-tero-tero", each note sliding down.
  lapwing: (audio, at) => {
    const notes: [number, number][] = [
      [0, 130],
      [0.24, 130],
      [0.62, 110],
      [0.8, 110],
      [0.98, 110],
      [1.16, 110],
      [1.5, 150],
      [1.74, 150],
    ];
    for (const [t, ms] of notes) harsh(audio, at + t, { from: 2_900, to: 2_150, ms, volume: 0.1 });
    return 2;
  },
};

/**
 * Animals with a real recording in assets-src/night-voices/ (copied to public/games/night-voices/ by the build). Only
 * these are requested, so a missing file never costs a request; an animal left out uses its synthesized voice (also
 * the fallback while a recording is still loading or fails to decode). Authors and licenses: assets-src/night-voices/README.md.
 */
export const RECORDINGS: readonly AnimalId[] = [
  "urutau",
  "barn-owl",
  "great-horned-owl",
  "pauraque",
  "limpkin",
  "maned-wolf",
  "frogs",
  "lapwing",
];

/** A recording for `id` under assetBase, decoded, or null when there is none (the synthesized voice is used). */
export async function loadRecording(audio: GameAudio, assetBase: string, id: AnimalId): Promise<AudioBuffer | null> {
  if (!RECORDINGS.includes(id)) return null;
  try {
    const response = await fetch(`${assetBase}${id}.mp3`);
    if (!response.ok) return null;
    return await audio.context.decodeAudioData(await response.arrayBuffer());
  } catch {
    return null;
  }
}

/** Plays a decoded recording now (at most `maxSeconds`). Returns its length in seconds and a stop (short fade out). */
export function playRecording(audio: GameAudio, buffer: AudioBuffer, maxSeconds = 6): { seconds: number; stop: () => void } {
  const { context, output } = audio;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  const seconds = Math.min(buffer.duration, maxSeconds);
  const at = context.currentTime;
  gain.gain.setValueAtTime(1, at);
  gain.gain.setValueAtTime(1, at + seconds - 0.25);
  gain.gain.linearRampToValueAtTime(0, at + seconds);
  source.connect(gain).connect(output);
  source.onended = () => [source, gain].forEach((n) => n.disconnect());
  source.start(at);
  source.stop(at + seconds);
  const stop = () => {
    if (context.state === "closed") return;
    const now = context.currentTime;
    if (now >= at + seconds) return;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.2);
    source.stop(now + 0.2);
  };
  return { seconds, stop };
}
