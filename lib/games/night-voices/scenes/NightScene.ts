import * as Phaser from "phaser";
import type { GameAudio } from "@/lib/games/contract";
import { createStepper } from "@/lib/games/shared/clock";
import { gameContext, onPalette } from "@/lib/games/shared/context";
import { onKeyDown } from "@/lib/games/shared/keys";
import { layoutFor } from "@/lib/games/shared/layout";
import type { Palette } from "@/lib/games/shared/palette";
import { playEffect } from "@/lib/games/shared/sound";
import { buildOuting, DIFFICULTY, EYES, geometry, NEXT_ROUND_MS, POINTS, VOICE_DELAY_MS, type AnimalId, type Geometry, type Outing } from "../data";
import { ANIMALS, NOTICES } from "../meta";
import { SOUNDS } from "../sounds";
import { loadRecording, playRecording, SYNTH } from "../voices";

/** What the overlay shows: this round's option names and, once answered, which was right and which was picked. */
export interface NightOverlayState {
  options: string[];
  answer: number | null;
  picked: number | null;
}

const STEP_MS = 10;
const FRAME = 8;
const LOSE_HOLD_MS = 1_600;
const WAVE_BARS = 28;

const SKY_TOP = 0x03070f;
const SKY_BOTTOM = 0x0c1a2c;
const MONTE = 0x061209;
const MONTE_EDGE = 0x123a22;
const GROUND = 0x08140c;
const CARD = 0x0f1d17;
const CARD_EDGE = 0x8fa89a;
const MINT = 0x2ee59d;
const WRONG = 0xff5a5f;
const LIGHT = 0xfff2b0;

type Phase = "waiting" | "listening" | "answered" | "over";

// The whole night is drawn in code (no image files). The voices are Web Audio (voices.ts). Graphics are redrawn only
// when something changes (round, answer, flashlight on/off, the wave's progress), never with setState per frame.
export class NightScene extends Phaser.Scene {
  private outing!: Outing;
  private stepper!: ReturnType<typeof createStepper>;
  private palette!: Palette;
  private geo!: Geometry;
  private round = -1;
  private phase: Phase = "waiting";
  private voiceAt: number | null = null;
  private voiceEnds = 0;
  private nextAt: number | null = null;
  private lightUsed = 0;
  private lightHeld = false;
  private lightKey!: Phaser.Input.Keyboard.Key;
  private eyeOffset = 0;
  private picked: number | null = null;
  private hits = 0;
  private misses = 0;
  private score = 0;
  private recordings = new Map<AnimalId, AudioBuffer>();
  /** Stops the recording that is sounding, if any (answering cuts it, so the right/wrong sound is heard). */
  private stopVoice: (() => void) | null = null;
  private drawnWave = -1;
  private layers!: { back: Phaser.GameObjects.Graphics; spot: Phaser.GameObjects.Graphics; ui: Phaser.GameObjects.Graphics };

  constructor() {
    super({ key: "night-voices" });
  }

  create() {
    const context = gameContext(this);
    if (context.isOver()) return;
    this.outing = buildOuting({ difficulty: context.difficulty }, context.random);
    this.stepper = createStepper(this, STEP_MS);
    this.layers = { back: this.add.graphics(), spot: this.add.graphics(), ui: this.add.graphics() };
    const audio = context.audio;
    if (audio) {
      for (const id of new Set(this.outing.rounds.map((round) => round.answer))) {
        loadRecording(audio, context.assetBase, id).then((buffer) => {
          if (buffer) this.recordings.set(id, buffer);
        });
      }
    }

    const keyboard = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    [
      [K.ONE, K.NUMPAD_ONE],
      [K.TWO, K.NUMPAD_TWO],
      [K.THREE, K.NUMPAD_THREE],
    ].forEach((codes, i) => codes.forEach((code) => onKeyDown(keyboard.addKey(code, true), () => this.answer(i))));
    onKeyDown(keyboard.addKey(K.R, true), () => this.replay());
    onKeyDown(keyboard.addKey(K.ENTER, true), () => this.skipWait());
    this.lightKey = keyboard.addKey(K.L, true);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (Math.hypot(p.x - this.geo.light.x, p.y - this.geo.light.y) <= this.geo.light.r) this.setLightHeld(true);
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, (p: Phaser.Input.Pointer) => {
      if (this.lightHeld) return this.setLightHeld(false);
      this.tap(p.x, p.y);
    });
    this.input.on(Phaser.Input.Events.GAME_OUT, () => this.setLightHeld(false));

    context.setTargets(() =>
      this.phase === "listening" ? this.geo.options.map((o, i) => ({ id: `option-${i + 1}`, x: o.x, y: o.y, kind: "item" as const })) : [],
    );

    onPalette(this, (palette) => {
      this.palette = palette;
      this.cameras.main.setBackgroundColor(palette.bg2.color);
      this.layout();
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
      this.stopVoice?.();
    });
    this.layout();
    context.counter(0, DIFFICULTY[this.outing.difficulty].maxMisses);
    context.ready();
    this.startRound(0);
  }

  update() {
    if (!this.outing || this.phase === "over" || gameContext(this).isOver()) return;
    this.stepper.advance((dt, t) => this.simulate(dt, t));
    const wave = this.waveStep();
    if (wave !== this.drawnWave) this.drawSpot();
    const battery = this.batteryStep();
    if (battery !== this.drawnBattery) this.drawUi();
  }

  private drawnBattery = -1;

  private batteryStep() {
    return Math.floor((this.lightUsed / DIFFICULTY[this.outing.difficulty].lightMs) * 20);
  }

  /* ------------------------------------------- simulation ------------------------------------------- */

  private simulate(dt: number, t: number) {
    if (this.phase === "over") return;
    if (this.voiceAt !== null && t >= this.voiceAt) {
      this.voiceAt = null;
      this.playVoice();
    }
    const held = this.lightHeld || this.lightKey.isDown;
    if (held !== this.lit) {
      this.lit = held;
      this.drawSpot();
    }
    if (this.phase === "listening" && held) {
      this.lightUsed += dt;
      if (this.lightUsed >= DIFFICULTY[this.outing.difficulty].lightMs) this.flee();
    }
    if (this.phase === "answered" && this.nextAt !== null && t >= this.nextAt) this.advance();
  }

  private lit = false;

  private current() {
    return this.outing.rounds[this.round];
  }

  private startRound(index: number) {
    const context = gameContext(this);
    this.round = index;
    this.phase = "listening";
    this.picked = null;
    this.lightUsed = 0;
    this.nextAt = null;
    this.eyeOffset = Math.round((context.random() - 0.5) * this.geo.spot.r);
    const round = this.current();
    const names = round.options.map((id) => ANIMALS[id].name);
    context.overlay({ options: names, answer: null, picked: null } satisfies NightOverlayState);
    let text = `${NOTICES.roundStart(index + 1, this.outing.rounds.length)} ${NOTICES.options(names)}`;
    if (this.silent(context.audio)) text += ` ${NOTICES.silent(ANIMALS[round.answer].sound)}`;
    context.announce(text);
    this.voiceAt = this.stepper.time() + VOICE_DELAY_MS;
    this.drawSpot();
    this.drawUi();
  }

  private silent(audio: GameAudio | undefined) {
    return !audio || audio.muted();
  }

  private playVoice() {
    const audio = gameContext(this).audio;
    if (!audio || audio.context.state === "closed") return;
    const id = this.current().answer;
    const recording = this.recordings.get(id);
    const at = audio.context.currentTime + 0.02;
    let seconds: number;
    if (recording) {
      const played = playRecording(audio, recording);
      seconds = played.seconds;
      this.stopVoice = played.stop;
    } else {
      seconds = SYNTH[id](audio, at);
    }
    this.voiceEnds = this.stepper.time() + seconds * 1000;
  }

  private replay() {
    if (this.phase !== "listening") return;
    const context = gameContext(this);
    if (this.silent(context.audio)) context.announce(NOTICES.silent(ANIMALS[this.current().answer].sound));
    if (this.stepper.time() < this.voiceEnds) return; // still sounding
    this.playVoice();
  }

  private setLightHeld(held: boolean) {
    this.lightHeld = held;
  }

  private tap(x: number, y: number) {
    if (gameContext(this).isOver()) return;
    const { replay, options } = this.geo;
    if (Math.hypot(x - replay.x, y - replay.y) <= replay.r) return this.replay();
    const index = options.findIndex((o) => Math.abs(x - o.x) <= o.w / 2 && Math.abs(y - o.y) <= o.h / 2);
    if (index !== -1) this.answer(index);
  }

  private answer(index: number) {
    if (this.phase !== "listening") return;
    const context = gameContext(this);
    const round = this.current();
    const info = ANIMALS[round.answer];
    const right = round.options[index] === round.answer;
    this.picked = index;
    if (right) {
      this.hits += 1;
      this.score += POINTS.right + (this.lightUsed === 0 ? POINTS.darkBonus : 0);
      context.progress(this.hits, this.outing.rounds.length);
      playEffect(context.audio, SOUNDS.right);
      context.announce(NOTICES.right(info.name, info.fact));
    } else {
      playEffect(context.audio, SOUNDS.wrong);
      this.miss(NOTICES.wrong(info.name, info.fact));
    }
    this.endRound();
  }

  /** The flashlight stayed on too long: the animal leaves, and the round counts as a miss. */
  private flee() {
    const context = gameContext(this);
    playEffect(context.audio, SOUNDS.fled);
    this.miss(NOTICES.fled(ANIMALS[this.current().answer].name));
    this.endRound();
  }

  private miss(text: string) {
    const context = gameContext(this);
    this.misses += 1;
    const max = DIFFICULTY[this.outing.difficulty].maxMisses;
    context.counter(this.misses, max);
    const left = max - this.misses;
    context.announce(left > 0 ? `${text} ${NOTICES.missesLeft(left)}` : text);
  }

  private endRound() {
    const context = gameContext(this);
    this.phase = "answered";
    this.stopVoice?.();
    this.stopVoice = null;
    const round = this.current();
    context.overlay({ options: round.options.map((id) => ANIMALS[id].name), answer: round.options.indexOf(round.answer), picked: this.picked } satisfies NightOverlayState);
    const lost = this.misses >= DIFFICULTY[this.outing.difficulty].maxMisses;
    this.nextAt = this.stepper.time() + (lost ? LOSE_HOLD_MS : NEXT_ROUND_MS);
    this.drawSpot();
    this.drawUi();
  }

  private skipWait() {
    if (this.phase === "answered" && this.misses < DIFFICULTY[this.outing.difficulty].maxMisses) this.advance();
  }

  private advance() {
    const context = gameContext(this);
    if (this.misses >= DIFFICULTY[this.outing.difficulty].maxMisses) {
      this.phase = "over";
      playEffect(context.audio, SOUNDS.lost);
      context.announce(NOTICES.lost);
      context.complete({ completed: false, hits: 0, total: this.round + 1, score: 0, outcome: "outing" });
      return;
    }
    if (this.round + 1 >= this.outing.rounds.length) {
      this.phase = "over";
      playEffect(context.audio, SOUNDS.end);
      context.announce(NOTICES.end);
      context.complete({ completed: true, hits: this.hits, total: this.outing.rounds.length, score: this.score });
      return;
    }
    this.startRound(this.round + 1);
  }

  /* --------------------------------------------- drawing --------------------------------------------- */

  private waveStep() {
    const t = this.stepper.time();
    if (t >= this.voiceEnds) return -1;
    return Math.floor(t / 80);
  }

  private layout() {
    if (!this.palette || !this.layers) return;
    const { width, height } = this.scale.gameSize;
    this.geo = geometry(layoutFor(width, height));
    this.drawBack();
    this.drawSpot();
    this.drawUi();
  }

  private drawBack() {
    const { width, height, ground } = this.geo;
    const g = this.layers.back.clear();
    g.fillGradientStyle(SKY_TOP, SKY_TOP, SKY_BOTTOM, SKY_BOTTOM, 1).fillRect(0, 0, width, ground);
    // Moon and a few stars.
    g.fillStyle(0xf4f1d8, 1).fillCircle(width * 0.82, 70, 26);
    g.fillStyle(SKY_TOP, 1).fillCircle(width * 0.82 + 12, 62, 22);
    for (let i = 0; i < 60; i++) {
      const x = FRAME + ((i * 977) % (width - 2 * FRAME));
      const y = FRAME + ((i * 613) % Math.max(1, ground - 200));
      g.fillStyle(0xffffff, 0.3 + ((i * 37) % 60) / 100).fillCircle(x, y, i % 7 === 0 ? 2 : 1.2);
    }
    // Monte: round treetops and palms against the sky.
    g.fillStyle(MONTE, 1).lineStyle(3, MONTE_EDGE, 1);
    g.beginPath();
    g.moveTo(0, ground);
    for (let x = 0; x <= width; x += 30) g.lineTo(x, ground - 120 - 40 * Math.sin(x / 70) - 30 * Math.sin(x / 23));
    g.lineTo(width, ground).closePath().fillPath().strokePath();
    g.fillStyle(GROUND, 1).fillRect(0, ground, width, height - ground);
    // Pastos and fireflies.
    g.lineStyle(3, 0x15301f, 1);
    for (let x = 10; x < width; x += 18) g.lineBetween(x, ground + 10, x + (x % 36 ? 5 : -5), ground - 8);
    for (let i = 0; i < 14; i++) {
      const x = 40 + ((i * 331) % (width - 80));
      const y = ground - 60 + ((i * 53) % 120);
      g.fillStyle(0xd8ff6a, 0.25).fillCircle(x, y, 7);
      g.fillStyle(0xeaff9a, 0.9).fillCircle(x, y, 2.4);
    }
    g.lineStyle(FRAME * 2, this.palette.bg2.color, 1).strokeRect(0, 0, width, height);
  }

  /** The dark spot where the animal hides: lit circle and eyeshine while the flashlight is on, and the voice's wave. */
  private drawSpot() {
    if (!this.geo || this.round < 0) return;
    const g = this.layers.spot.clear();
    const { spot } = this.geo;
    const lit = this.lit && this.phase === "listening";
    const reveal = this.phase === "answered";
    if (lit || reveal) {
      g.fillStyle(LIGHT, lit ? 0.16 : 0.08).fillCircle(spot.x + this.eyeOffset, spot.y - 90, spot.r);
      const eyes = EYES[this.current().answer];
      const ex = spot.x + this.eyeOffset;
      const ey = spot.y - eyes.height;
      g.fillStyle(eyes.color, 0.3).fillCircle(ex - eyes.gap / 2, ey, eyes.r * 2.2).fillCircle(ex + eyes.gap / 2, ey, eyes.r * 2.2);
      g.fillStyle(eyes.color, 1).fillCircle(ex - eyes.gap / 2, ey, eyes.r).fillCircle(ex + eyes.gap / 2, ey, eyes.r);
    }
    // The voice's wave: bars that light up while it sounds (still when it is not sounding).
    this.drawnWave = this.waveStep();
    const sounding = this.drawnWave !== -1;
    const width = spot.r * 1.6;
    const left = spot.x - width / 2;
    const top = this.geo.ground + 70;
    for (let i = 0; i < WAVE_BARS; i++) {
      const h = 8 + 30 * Math.abs(Math.sin(i * 1.7 + this.round * 2.3));
      const on = sounding && (this.drawnWave + i) % 4 !== 0;
      g.fillStyle(on ? MINT : 0x2b3a33, on ? 1 : 0.8).fillRoundedRect(left + i * (width / WAVE_BARS), top - h / 2, width / WAVE_BARS - 4, h, 2);
    }
  }

  private drawUi() {
    if (!this.geo || this.round < 0) return;
    const g = this.layers.ui.clear();
    this.drawnBattery = this.batteryStep();
    const { replay, light, battery, options } = this.geo;
    // Replay (a speaker) and flashlight buttons.
    for (const [b, kind] of [
      [replay, "replay"],
      [light, "light"],
    ] as const) {
      g.fillStyle(CARD, 1).fillCircle(b.x, b.y, b.r);
      g.lineStyle(3, CARD_EDGE, 1).strokeCircle(b.x, b.y, b.r);
      g.lineStyle(3, 0x0a1210, 1);
      if (kind === "replay") {
        g.fillStyle(0xdfe7e3, 1).fillRect(b.x - 20, b.y - 9, 12, 18).fillTriangle(b.x - 8, b.y - 9, b.x - 8, b.y + 9, b.x + 8, b.y - 20);
        g.fillTriangle(b.x - 8, b.y + 9, b.x + 8, b.y + 20, b.x + 8, b.y - 20);
        g.lineStyle(3, MINT, 1);
        g.beginPath().arc(b.x + 10, b.y, 10, -0.8, 0.8).strokePath();
        g.beginPath().arc(b.x + 10, b.y, 18, -0.8, 0.8).strokePath();
      } else {
        g.fillStyle(0x8fa89a, 1).fillRect(b.x - 22, b.y - 7, 26, 14);
        g.fillStyle(0xdfe7e3, 1).fillTriangle(b.x + 4, b.y - 12, b.x + 4, b.y + 12, b.x + 16, b.y + 16).fillTriangle(b.x + 4, b.y - 12, b.x + 16, b.y + 16, b.x + 16, b.y - 16);
        g.fillStyle(LIGHT, 0.5).fillTriangle(b.x + 16, b.y - 16, b.x + 16, b.y + 16, b.x + 34, b.y);
      }
    }
    // Battery: how much flashlight is left this round.
    const used = Math.min(1, this.lightUsed / DIFFICULTY[this.outing.difficulty].lightMs);
    g.fillStyle(0x000000, 0.45).fillRoundedRect(battery.x - 4, battery.y - 4, battery.width + 8, battery.height + 8, 6);
    g.lineStyle(2, 0xffffff, 0.6).strokeRoundedRect(battery.x, battery.y, battery.width, battery.height, 4);
    if (used < 1) g.fillStyle(used > 0.6 ? WRONG : 0xffd23f, 1).fillRoundedRect(battery.x, battery.y, Math.max(6, battery.width * (1 - used)), battery.height, 4);
    // Option cards: the names are DOM text (overlay); after the answer, the right one turns mint and a wrong pick red.
    const round = this.current();
    options.forEach((o, i) => {
      const isAnswer = this.phase === "answered" && round.options[i] === round.answer;
      const isWrongPick = this.phase === "answered" && this.picked === i && !isAnswer;
      g.fillStyle(isAnswer ? 0x16402c : isWrongPick ? 0x401619 : CARD, 1).fillRoundedRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, 10);
      g.lineStyle(isAnswer || isWrongPick ? 5 : 3, isAnswer ? MINT : isWrongPick ? WRONG : CARD_EDGE, 1).strokeRoundedRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, 10);
    });
  }
}
