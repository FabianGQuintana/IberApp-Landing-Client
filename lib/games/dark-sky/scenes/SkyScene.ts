import * as Phaser from "phaser";
import { createStepper } from "@/lib/games/shared/clock";
import { gameContext, onPalette } from "@/lib/games/shared/context";
import { onKeyDown } from "@/lib/games/shared/keys";
import { layoutFor, type DesignLayout } from "@/lib/games/shared/layout";
import type { Palette } from "@/lib/games/shared/palette";
import { playEffect } from "@/lib/games/shared/sound";
import {
  buildNight,
  DIFFICULTY,
  FIX,
  geometry,
  GLOW,
  GLOW_BAR,
  POINTS,
  STARS,
  stepGlow,
  TOOLS,
  visibleStars,
  type Geometry,
  type LightType,
  type Night,
  type ToolId,
} from "../data";
import { LIGHTS, NOTICES, TOOL_LABELS } from "../meta";
import { SOUNDS } from "../sounds";

interface Live {
  id: string;
  type: LightType;
  slot: number;
  onAt: number;
  on: boolean;
  fixed: boolean;
  wrongTries: number;
  /** Game ms until which the light shows the red "wrong tool" ring. */
  wrongUntil: number;
}

const STEP_MS = 10;
/** bg2 frame around the night, design px (the theme probe reads it). */
const FRAME = 8;
const WRONG_RING_MS = 450;
const GLOW_WARNING = 75;
const GLOW_WARNING_RESET = 50;

const INK = 0x0a1210;
const SKY_TOP = 0x050b1f;
const SKY_BOTTOM = 0x16264a;
const LAND = 0x0c1a12;
const LAND_EDGE = 0x1d3526;
const WATER = 0x0a1a2c;
const HOUSE = 0x13251b;
const HOUSE_EDGE = 0x2a4634;
const WARM = 0xffb347;
const COLD = 0xf2f7ff;
const BLUE_WHITE = 0xd9ecff;
const SIGN = 0x7af2ff;
const GLOW_COLOR = 0xff9d4d;
const MINT = 0x2ee59d;
const WRONG = 0xff5a5f;

// The whole night is drawn in code (no files): sky, stars, village and lights are graphics redrawn only when their
// state changes (a light turns on or is fixed, the glow crosses a step), never per frame with setState (guide §8).
export class SkyScene extends Phaser.Scene {
  private night!: Night;
  private lamps: Live[] = [];
  private stepper!: ReturnType<typeof createStepper>;
  private palette!: Palette;
  private geo!: Geometry;
  private layoutId: DesignLayout = "landscape";
  private star: { u: number; v: number; b: number }[] = [];
  private glow = 0;
  private drawnGlowStep = -1;
  private tool: ToolId | null = null;
  /** Keyboard cursor over the lit, unfixed lights (index into this.lamps). */
  private cursor: number | null = null;
  private hits = 0;
  private score = 0;
  private warned = false;
  private ended = false;
  private layers!: {
    sky: Phaser.GameObjects.Graphics;
    stars: Phaser.GameObjects.Graphics;
    glow: Phaser.GameObjects.Graphics;
    land: Phaser.GameObjects.Graphics;
    lights: Phaser.GameObjects.Graphics;
    ui: Phaser.GameObjects.Graphics;
  };

  constructor() {
    super({ key: "dark-sky" });
  }

  create() {
    const context = gameContext(this);
    if (context.isOver()) return;
    this.night = buildNight({ difficulty: context.difficulty }, context.random);
    this.lamps = this.night.lights.map((l) => ({ ...l, on: false, fixed: false, wrongTries: 0, wrongUntil: 0 }));
    // Stars: positions in [0, 1] of the sky, brightness in [0, 1). The Southern Cross is five bright fixed stars.
    this.star = Array.from({ length: STARS.count - 5 }, () => ({ u: context.random(), v: Math.pow(context.random(), 1.3), b: context.random() * 0.96 }));
    this.star.push(
      { u: 0.74, v: 0.16, b: 0.985 },
      { u: 0.74, v: 0.42, b: 0.99 },
      { u: 0.69, v: 0.27, b: 0.975 },
      { u: 0.79, v: 0.3, b: 0.98 },
      { u: 0.765, v: 0.34, b: 0.97 },
    );
    this.stepper = createStepper(this, STEP_MS);
    this.layers = {
      sky: this.add.graphics(),
      stars: this.add.graphics(),
      glow: this.add.graphics(),
      land: this.add.graphics(),
      lights: this.add.graphics(),
      ui: this.add.graphics(),
    };

    const keyboard = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    const pick = (tool: ToolId) => () => this.pickTool(tool);
    for (const [codes, tool] of [
      [[K.ONE, K.NUMPAD_ONE], "shield"],
      [[K.TWO, K.NUMPAD_TWO], "warm"],
      [[K.THREE, K.NUMPAD_THREE], "sensor"],
    ] as const) {
      for (const code of codes) onKeyDown(keyboard.addKey(code, true), pick(tool));
    }
    onKeyDown(keyboard.addKey(K.LEFT, true), () => this.moveCursor(-1));
    onKeyDown(keyboard.addKey(K.RIGHT, true), () => this.moveCursor(1));
    onKeyDown(keyboard.addKey(K.ENTER, true), () => this.applyAtCursor());
    onKeyDown(keyboard.addKey(K.SPACE, true), () => this.applyAtCursor());
    this.input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => this.tap(pointer.x, pointer.y));

    context.setTargets(() =>
      this.lamps
        .filter((l) => l.on && !l.fixed)
        .map((l) => ({ id: l.id, x: this.geo.slots[l.slot].x, y: this.geo.slots[l.slot].y, kind: "item" as const })),
    );

    onPalette(this, (palette) => {
      this.palette = palette;
      this.cameras.main.setBackgroundColor(palette.bg2.color);
      this.layout();
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this));
    this.layout();
    context.counter(this.starCount(), STARS.count);
    context.ready();
  }

  update() {
    if (!this.night || this.ended || gameContext(this).isOver()) return;
    this.stepper.advance((dt, t) => this.simulate(dt, t));
    const step = Math.floor(this.glow / 2);
    if (step !== this.drawnGlowStep) this.drawNight();
  }

  /* ------------------------------------------- simulation ------------------------------------------- */

  private simulate(dt: number, t: number) {
    if (this.ended) return;
    const context = gameContext(this);
    for (const light of this.lamps) {
      if (light.on || t < light.onAt) continue;
      light.on = true;
      playEffect(context.audio, SOUNDS.lightOn);
      context.announce(NOTICES.lightOn(LIGHTS[light.type].name));
      this.drawLights();
    }
    for (const light of this.lamps) {
      if (light.wrongUntil && t >= light.wrongUntil) {
        light.wrongUntil = 0;
        this.drawLights();
      }
    }
    const unfixed = this.lamps.filter((l) => l.on && !l.fixed).length;
    this.setGlow(stepGlow(this.glow, unfixed, dt, this.night.difficulty));
    if (this.ended) return;
    if (t >= this.night.durationMs) this.finish();
  }

  private setGlow(next: number) {
    const context = gameContext(this);
    this.glow = next;
    context.counter(this.starCount(), STARS.count);
    if (!this.warned && this.glow >= GLOW_WARNING) {
      this.warned = true;
      context.announce(NOTICES.glowHigh);
    } else if (this.warned && this.glow < GLOW_WARNING_RESET) this.warned = false;
    if (this.glow >= GLOW.max) this.lose();
  }

  private starCount() {
    const visible = visibleStars(
      this.star.map((s) => s.b),
      this.glow,
    );
    return Math.round(visible / STARS.counterStep) * STARS.counterStep;
  }

  private pickTool(tool: ToolId) {
    if (this.ended) return;
    this.tool = tool;
    playEffect(gameContext(this).audio, SOUNDS.pick);
    gameContext(this).announce(NOTICES.toolPicked(tool));
    this.drawUi();
  }

  private moveCursor(direction: 1 | -1) {
    if (this.ended) return;
    const open = this.lamps
      .map((l, i) => ({ l, i }))
      .filter(({ l }) => l.on && !l.fixed)
      .sort((a, b) => this.geo.slots[a.l.slot].x - this.geo.slots[b.l.slot].x);
    if (!open.length) return;
    const at = open.findIndex(({ i }) => i === this.cursor);
    const next = at === -1 ? (direction === 1 ? 0 : open.length - 1) : (at + direction + open.length) % open.length;
    this.cursor = open[next].i;
    gameContext(this).announce(`Marcaste ${LIGHTS[this.lamps[this.cursor].type].name}.`);
    this.drawLights();
  }

  private applyAtCursor() {
    if (this.cursor === null) return this.moveCursor(1);
    this.apply(this.lamps[this.cursor]);
  }

  private tap(x: number, y: number) {
    if (this.ended || gameContext(this).isOver()) return;
    const toolAt = this.geo.tools.findIndex((p) => Math.hypot(x - p.x, y - p.y) <= p.r);
    if (toolAt !== -1) return this.pickTool(TOOLS[toolAt]);
    // The nearest lit, unfixed light within its tap radius (radii may overlap in 4:5).
    const near = this.lamps
      .filter((l) => l.on && !l.fixed)
      .map((l) => ({ l, d: Math.hypot(x - this.geo.slots[l.slot].x, y - this.geo.slots[l.slot].y) }))
      .filter(({ l, d }) => d <= this.geo.slots[l.slot].r)
      .sort((a, b) => a.d - b.d)[0];
    if (near) this.apply(near.l);
  }

  private apply(light: Live) {
    const context = gameContext(this);
    if (this.ended || !light.on || light.fixed) return;
    if (!this.tool) {
      context.announce(NOTICES.pickTool);
      return;
    }
    const info = LIGHTS[light.type];
    if (FIX[light.type] !== this.tool) {
      light.wrongTries += 1;
      light.wrongUntil = this.stepper.time() + WRONG_RING_MS;
      playEffect(context.audio, SOUNDS.wrong);
      context.announce(`${TOOL_LABELS[this.tool].label} no alcanza. ${info.wrong}`);
      this.drawLights();
      this.setGlow(Math.min(GLOW.max, this.glow + DIFFICULTY[this.night.difficulty].wrongGlow));
      return;
    }
    light.fixed = true;
    light.wrongUntil = 0;
    if (light.wrongTries === 0) {
      this.hits += 1;
      context.progress(this.hits, this.lamps.length);
    }
    this.score += light.wrongTries === 0 ? POINTS.firstTry : POINTS.later;
    if (this.cursor !== null && this.lamps[this.cursor] === light) this.cursor = null;
    playEffect(context.audio, SOUNDS.right);
    context.announce(`¡Bien! ${info.right}`);
    this.drawLights();
  }

  private lose() {
    if (this.ended) return;
    this.ended = true;
    const context = gameContext(this);
    playEffect(context.audio, SOUNDS.lost);
    context.announce(NOTICES.lost);
    this.drawNight();
    const fixed = this.lamps.filter((l) => l.fixed).length;
    this.time.delayedCall(1_100, () => context.complete({ completed: false, hits: 0, total: Math.max(fixed, 0), score: 0, outcome: "glow" }));
  }

  private finish() {
    if (this.ended) return;
    this.ended = true;
    const context = gameContext(this);
    playEffect(context.audio, SOUNDS.end);
    context.announce(NOTICES.end);
    context.complete({ completed: true, hits: this.hits, total: this.lamps.length, score: this.score });
  }

  /* --------------------------------------------- drawing --------------------------------------------- */

  private layout() {
    if (!this.palette || !this.layers) return;
    const { width, height } = this.scale.gameSize;
    this.layoutId = layoutFor(width, height);
    this.geo = geometry(this.layoutId);
    this.drawStatic();
    this.drawNight();
    this.drawLights();
    this.drawUi();
  }

  private drawStatic() {
    const { width, height, horizon } = this.geo;
    const sky = this.layers.sky.clear();
    sky.fillGradientStyle(SKY_TOP, SKY_TOP, SKY_BOTTOM, SKY_BOTTOM, 1);
    sky.fillRect(0, 0, width, horizon);

    const land = this.layers.land.clear();
    // Lomas y monte del fondo, el pueblo sobre la costa y el estero adelante (con el reflejo del cielo).
    land.fillStyle(LAND, 1).lineStyle(3, LAND_EDGE, 1);
    land.beginPath();
    land.moveTo(0, horizon);
    for (let x = 0; x <= width; x += 40) land.lineTo(x, horizon - 18 - 14 * Math.sin(x / 90) - 10 * Math.sin(x / 37));
    land.lineTo(width, horizon + 30).lineTo(0, horizon + 30).closePath().fillPath().strokePath();
    land.fillStyle(WATER, 1).fillRect(0, horizon + 30, width, height - horizon - 30);
    land.lineStyle(3, 0x24456a, 0.8);
    for (let i = 0; i < 9; i++) {
      const y = horizon + 50 + i * 26;
      if (y > height - 20) break;
      const x = ((i * 173) % (width - 200)) + 60;
      land.lineBetween(x, y, x + 90, y);
    }
    // Pastos de la orilla.
    land.lineStyle(4, 0x2b5a3a, 1);
    for (let x = 12; x < width; x += 22) land.lineBetween(x, horizon + 32, x + ((x / 22) % 2 ? 6 : -6), horizon + 14);
    // Casitas del pueblo detrás de cada lugar de luz.
    for (const slot of this.geo.slots) {
      land.fillStyle(HOUSE, 1).lineStyle(3, HOUSE_EDGE, 1);
      const w = 46;
      const h = 30;
      const baseY = slot.y + 34;
      land.fillRect(slot.x - w / 2, baseY - h, w, h).strokeRect(slot.x - w / 2, baseY - h, w, h);
      land.fillTriangle(slot.x - w / 2 - 6, baseY - h, slot.x + w / 2 + 6, baseY - h, slot.x, baseY - h - 20);
      land.strokeTriangle(slot.x - w / 2 - 6, baseY - h, slot.x + w / 2 + 6, baseY - h, slot.x, baseY - h - 20);
    }
    // bg2 frame (the theme probe reads it).
    land.lineStyle(FRAME * 2, this.palette.bg2.color, 1).strokeRect(0, 0, width, height);
  }

  /** Stars, Milky Way and the glow dome: redrawn when the glow crosses a 2-point step. */
  private drawNight() {
    const { width, horizon } = this.geo;
    this.drawnGlowStep = Math.floor(this.glow / 2);
    const g = this.layers.stars.clear();
    const level = this.glow / GLOW.max;
    // Vía Láctea: a soft diagonal band that fades first.
    const milky = Math.max(0, 1 - level * 2.2);
    if (milky > 0) {
      for (let i = 0; i < 26; i++) {
        const k = i / 25;
        g.fillStyle(0xcfd8ff, 0.05 * milky);
        g.fillEllipse(width * (0.08 + 0.84 * k), horizon * (0.95 - 0.8 * k) - 10, 150, 70);
      }
    }
    const top = FRAME + 6;
    const skyH = horizon - 60 - top;
    for (const s of this.star) {
      if (s.b < level) continue;
      const x = FRAME + 6 + s.u * (width - 2 * (FRAME + 6));
      const y = top + s.v * skyH;
      const size = s.b > 0.965 ? 3.4 : s.b > 0.8 ? 2.4 : s.b > 0.5 ? 1.7 : 1.2;
      g.fillStyle(0xffffff, 0.45 + 0.55 * s.b).fillCircle(x, y, size);
    }
    // Resplandor: an orange dome over the village, growing with the glow.
    const dome = this.layers.glow.clear();
    if (level > 0) {
      for (let i = 1; i <= 6; i++) {
        dome.fillStyle(GLOW_COLOR, 0.07 * level);
        dome.fillEllipse(width / 2, horizon, width * (0.3 + 0.16 * i * level), horizon * (0.25 + 0.3 * i * level));
      }
    }
    this.drawUi();
  }

  private drawLights() {
    const g = this.layers.lights.clear();
    for (let i = 0; i < this.lamps.length; i++) {
      const light = this.lamps[i];
      const { x, y, r } = this.geo.slots[light.slot];
      drawFixture(g, light, x, y);
      const ring = Math.min(r, 36) + 2;
      if (light.wrongUntil) g.lineStyle(5, WRONG, 1).strokeCircle(x, y, ring);
      else if (this.cursor === i) g.lineStyle(4, 0xffffff, 1).strokeCircle(x, y, ring);
    }
  }

  private drawUi() {
    if (!this.geo) return;
    const g = this.layers.ui.clear();
    // Glow bar.
    const { x, y, width, height } = GLOW_BAR;
    g.fillStyle(0x000000, 0.45).fillRoundedRect(x - 6, y - 6, width + 12, height + 12, 6);
    g.lineStyle(2, 0xffffff, 0.6).strokeRoundedRect(x, y, width, height, 4);
    const level = this.glow / GLOW.max;
    if (level > 0) g.fillStyle(level > GLOW_WARNING / 100 ? WRONG : GLOW_COLOR, 1).fillRoundedRect(x, y, Math.max(8, width * level), height, 4);
    // Tool buttons.
    TOOLS.forEach((tool, i) => {
      const p = this.geo.tools[i];
      const selected = this.tool === tool;
      g.fillStyle(selected ? 0x1f3b2c : 0x0f1d17, 1).fillCircle(p.x, p.y, p.r);
      g.lineStyle(selected ? 6 : 3, selected ? MINT : 0x8fa89a, 1).strokeCircle(p.x, p.y, p.r);
      drawToolIcon(g, tool, p.x, p.y);
    });
  }
}

/** One fixture at its slot: off (dark), on and wrong (bright, with its glow), or fixed (the right tool applied). */
function drawFixture(g: Phaser.GameObjects.Graphics, light: Live, x: number, y: number) {
  const bad = light.on && !light.fixed;
  const fixed = light.fixed;
  const line = () => g.lineStyle(3, INK, 1);
  switch (light.type) {
    case "globe": {
      line();
      g.lineBetween(x, y + 6, x, y + 34);
      if (bad) g.fillStyle(COLD, 0.18).fillCircle(x, y - 4, 34);
      if (fixed) {
        g.fillStyle(WARM, 0.25).fillTriangle(x - 10, y, x + 10, y, x, y + 34);
        g.fillTriangle(x - 18, y + 34, x + 18, y + 34, x, y);
      }
      g.fillStyle(light.on ? (fixed ? WARM : COLD) : 0x3a4a44, 1).fillCircle(x, y - 4, 10);
      line();
      g.strokeCircle(x, y - 4, 10);
      if (fixed) g.fillStyle(0x2b3a33, 1).fillRect(x - 13, y - 17, 26, 8).strokeRect(x - 13, y - 17, 26, 8);
      break;
    }
    case "uplight": {
      // A small sign with a reflector at its foot.
      g.fillStyle(0x3b2a1a, 1).fillRect(x - 20, y - 12, 40, 22);
      line();
      g.strokeRect(x - 20, y - 12, 40, 22);
      g.lineBetween(x, y + 10, x, y + 34);
      if (bad) g.fillStyle(COLD, 0.2).fillTriangle(x - 6, y + 26, x + 6, y + 26, x, y - 80).fillTriangle(x - 30, y - 80, x + 30, y - 80, x, y + 26);
      if (fixed) g.fillStyle(WARM, 0.35).fillRect(x - 20, y - 12, 40, 22);
      g.fillStyle(light.on ? (fixed ? WARM : COLD) : 0x3a4a44, 1).fillRect(x - 6, y + 22, 12, 8);
      line();
      g.strokeRect(x - 6, y + 22, 12, 8);
      break;
    }
    case "dock": {
      g.fillStyle(0x4a3220, 1).fillRect(x - 3, y - 2, 6, 38);
      if (bad) {
        g.fillStyle(BLUE_WHITE, 0.22).fillCircle(x, y - 8, 32);
        g.fillStyle(0xffffff, 0.9);
        for (const [dx, dy] of [
          [-18, -20],
          [16, -24],
          [22, -2],
          [-20, 4],
          [4, -30],
        ]) g.fillCircle(x + dx, y + dy, 2.2);
      }
      if (fixed) g.fillStyle(WARM, 0.18).fillCircle(x, y - 8, 20);
      g.fillStyle(light.on ? (fixed ? WARM : BLUE_WHITE) : 0x3a4a44, 1).fillRoundedRect(x - 8, y - 16, 16, 14, 4);
      line();
      g.strokeRoundedRect(x - 8, y - 16, 16, 14, 4);
      break;
    }
    case "street": {
      line();
      g.lineBetween(x - 6, y + 34, x - 6, y - 14);
      g.lineBetween(x - 6, y - 14, x + 10, y - 14);
      if (bad) g.fillStyle(COLD, 0.22).fillTriangle(x + 10, y - 10, x - 18, y + 34, x + 38, y + 34).fillCircle(x + 10, y - 10, 22);
      if (fixed) g.fillStyle(WARM, 0.25).fillTriangle(x + 10, y - 10, x - 6, y + 34, x + 26, y + 34);
      g.fillStyle(light.on ? (fixed ? WARM : COLD) : 0x3a4a44, 1).fillRect(x + 2, y - 16, 16, 7);
      line();
      g.strokeRect(x + 2, y - 16, 16, 7);
      break;
    }
    case "sign": {
      const lit = bad;
      if (lit) g.fillStyle(SIGN, 0.2).fillRoundedRect(x - 30, y - 22, 60, 36, 8);
      g.fillStyle(lit ? SIGN : 0x22333a, 1).fillRoundedRect(x - 22, y - 14, 44, 20, 4);
      line();
      g.strokeRoundedRect(x - 22, y - 14, 44, 20, 4);
      g.fillStyle(lit ? 0xff6fb5 : 0x3a3040, 1).fillCircle(x - 10, y - 4, 4).fillCircle(x + 2, y - 4, 4).fillCircle(x + 14, y - 4, 4);
      if (fixed) g.fillStyle(MINT, 1).fillCircle(x + 20, y - 18, 4);
      break;
    }
    case "shed": {
      const lit = bad;
      if (lit) g.fillStyle(COLD, 0.2).fillCircle(x, y, 30);
      g.fillStyle(lit ? COLD : 0x2b3a33, 1).fillRect(x - 12, y - 10, 24, 18);
      line();
      g.strokeRect(x - 12, y - 10, 24, 18);
      g.lineBetween(x, y - 10, x, y + 8);
      g.lineBetween(x - 12, y - 1, x + 12, y - 1);
      if (fixed) g.fillStyle(MINT, 1).fillCircle(x + 16, y - 14, 4);
      break;
    }
  }
}

function drawToolIcon(g: Phaser.GameObjects.Graphics, tool: ToolId, x: number, y: number) {
  g.lineStyle(3, INK, 1);
  if (tool === "shield") {
    // A lamp with a cap: the light only goes down.
    g.fillStyle(WARM, 0.35).fillTriangle(x - 8, y, x + 8, y, x, y + 26).fillTriangle(x - 20, y + 26, x + 20, y + 26, x, y + 2);
    g.fillStyle(COLD, 1).fillCircle(x, y - 2, 9).strokeCircle(x, y - 2, 9);
    g.fillStyle(0x8fa89a, 1).fillRect(x - 16, y - 16, 32, 9).strokeRect(x - 16, y - 16, 32, 9);
  } else if (tool === "warm") {
    g.fillStyle(WARM, 1).fillCircle(x, y - 6, 15).strokeCircle(x, y - 6, 15);
    g.fillStyle(0x8fa89a, 1).fillRect(x - 7, y + 9, 14, 12).strokeRect(x - 7, y + 9, 14, 12);
  } else {
    // A sensor: a bulb with motion waves.
    g.fillStyle(0xdfe7e3, 1).fillCircle(x - 6, y, 10).strokeCircle(x - 6, y, 10);
    g.fillStyle(MINT, 1).fillCircle(x - 6, y, 4);
    g.lineStyle(3, MINT, 1);
    g.beginPath().arc(x + 4, y, 12, -0.7, 0.7).strokePath();
    g.beginPath().arc(x + 4, y, 20, -0.7, 0.7).strokePath();
  }
}
