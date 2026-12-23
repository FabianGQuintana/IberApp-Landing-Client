import { expect, test, type Page } from "@playwright/test";
import { SCENE, ZONES } from "../../lib/games/water-signs/rules";

// Phase 4: "Aprender jugando" (#jugar). The minigames' own behavior is covered by the conformance suite of the separate
// project (iberapp-games); here, only how the section lives inside the landing.

const play = (page: Page) => page.locator("#jugar");
const stage = (page: Page) => play(page).getByTestId("game-stage");

async function toPlay(page: Page) {
  await page.goto("/");
  await play(page).scrollIntoViewIfNeeded();
}

test.describe("desktop 1440", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the section lists the four topics, all playable", async ({ page }) => {
    await toPlay(page);
    await expect(play(page).locator("[data-game-card]")).toHaveCount(4);
    await expect(play(page).locator("[data-game-card]")).toContainText(["Canales limpios", "Señales del agua", "Cielo oscuro", "Voces de la noche"]);
    await expect(stage(page)).toHaveAttribute("data-game", "clean-channels");
    await expect(stage(page).getByRole("button", { name: "Empezar", exact: true })).toBeVisible();
  });

  test("Voces de la noche: a round names its three options, and answering shows who it was", async ({ page }) => {
    await toPlay(page);
    await play(page).locator('[data-game-card="night-voices"]').click();
    await stage(page).getByRole("button", { name: "Empezar", exact: true }).click();
    await expect(stage(page)).toHaveAttribute("data-state", "playing", { timeout: 30_000 });
    await expect(play(page).locator("canvas")).toHaveCount(1);
    await expect(stage(page).locator("[data-option-label]")).toHaveCount(3);
    await expect(stage(page).getByTestId("text-panel")).toContainText("Ronda 1 de 5");
    await expect(stage(page).getByTestId("counter")).toHaveText("0 / 3");
    if (process.env.SHOT_NIGHT) {
      await play(page).locator("canvas").focus();
      await page.keyboard.down("l");
      await page.waitForTimeout(500);
      await play(page).locator("canvas").screenshot({ path: process.env.SHOT_NIGHT });
      await page.keyboard.up("l");
    }
    await play(page).locator("canvas").focus();
    await page.keyboard.press("1");
    await expect(stage(page).getByTestId("text-panel")).toContainText(/^(¡Sí! Era|No, era)/);
  });

  test("Voces de la noche shows its animal gallery: eight real photos, voices that play, and credits", async ({ page }) => {
    await toPlay(page);
    await expect(play(page).getByTestId("night-gallery")).toHaveCount(0);
    await play(page).locator('[data-game-card="night-voices"]').click();
    const gallery = play(page).getByTestId("night-gallery");
    await gallery.scrollIntoViewIfNeeded();
    await expect(gallery.locator("[data-gallery-animal]")).toHaveCount(8);
    await expect(gallery.locator("img")).toHaveCount(8);
    await expect(gallery.getByRole("link", { name: /CC/ })).toHaveCount(16);
    for (const id of ["urutau", "barn-owl", "great-horned-owl", "pauraque", "limpkin", "maned-wolf", "frogs", "lapwing"]) {
      const response = await page.request.get(`/games/night-voices/${id}.mp3`);
      expect(response.ok(), id).toBe(true);
      expect((await response.body()).byteLength, id).toBeGreaterThan(10_000);
    }
    const button = gallery.locator('[data-gallery-play="lapwing"]');
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "false");
    if (process.env.SHOT_GALLERY) await gallery.screenshot({ path: process.env.SHOT_GALLERY });
  });

  test('"Empezar" in Canales limpios mounts one canvas', async ({ page }) => {
    await toPlay(page);
    await stage(page).getByRole("button", { name: "Empezar", exact: true }).click();
    await expect(stage(page)).toHaveAttribute("data-state", "playing", { timeout: 30_000 });
    await expect(play(page).locator("canvas")).toHaveCount(1);
  });

  test("Canales limpios can be lost: without paddling the kayak sinks or the channel gets polluted", async ({ page }) => {
    test.setTimeout(120_000);
    await toPlay(page);
    await stage(page).getByTestId("difficulty-fast").click();
    await stage(page).getByRole("button", { name: "Empezar", exact: true }).click();
    await expect(stage(page)).toHaveAttribute("data-state", "playing", { timeout: 30_000 });
    await expect(stage(page).getByTestId("counter")).toHaveText("0 / 5");
    if (process.env.SHOT_RUN) {
      await page.waitForTimeout(9_000);
      await play(page).locator("canvas").screenshot({ path: process.env.SHOT_RUN });
    }
    const lost = stage(page).getByTestId("result-lost");
    await expect(lost).toBeVisible({ timeout: 70_000 });
    await expect(lost).toHaveAttribute("data-outcome", /^(sunk|polluted)$/);
    await expect(stage(page).getByRole("button", { name: "Intentar de nuevo" })).toBeVisible();
    if (process.env.SHOT_LOST) await stage(page).screenshot({ path: process.env.SHOT_LOST });
  });

  test("Señales del agua: marking a zone of the scene shows what it is", async ({ page }) => {
    await toPlay(page);
    await play(page).locator('[data-game-card="water-signs"]').click();
    await stage(page).getByRole("button", { name: "Empezar", exact: true }).click();
    await expect(stage(page)).toHaveAttribute("data-state", "playing", { timeout: 30_000 });
    const canvas = play(page).locator("canvas");
    await expect(canvas).toHaveCount(1);
    await expect(stage(page).getByTestId("scene-labels").locator("[data-label]")).toHaveCount(ZONES.length);
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    // 16:9: the 720 × 900 scene fills the canvas height, centered between side bands.
    const scale = box.height / SCENE.height;
    const tap = async (id: string) => {
      const zone = ZONES.find((z) => z.id === id)!;
      await page.mouse.click(box.x + (box.width - SCENE.width * scale) / 2 + zone.x * scale, box.y + zone.y * scale);
    };
    await tap("dead-fish");
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await expect(stage(page).getByTestId("text-panel")).toContainText("Peces muertos flotando");
    await tap("caiman");
    await expect(stage(page).getByTestId("text-panel")).toContainText("Yacaré asoleándose");
  });

  test("Cielo oscuro: the tools are labeled, and leaving the lights unfixed loses the sky", async ({ page }) => {
    test.setTimeout(90_000);
    await toPlay(page);
    await play(page).locator('[data-game-card="dark-sky"]').click();
    await stage(page).getByTestId("difficulty-fast").click();
    await stage(page).getByRole("button", { name: "Empezar", exact: true }).click();
    await expect(stage(page)).toHaveAttribute("data-state", "playing", { timeout: 30_000 });
    await expect(play(page).locator("canvas")).toHaveCount(1);
    await expect(stage(page).locator("[data-tool-label]")).toHaveText(["1 · Pantalla", "2 · Luz cálida", "3 · Sensor"]);
    await expect(stage(page).getByTestId("counter")).toHaveText("240 / 240");
    await play(page).locator("canvas").focus();
    await page.keyboard.press("1");
    await expect(stage(page).getByTestId("text-panel")).toContainText("Elegiste Pantalla");
    if (process.env.SHOT_SKY) {
      await page.waitForTimeout(9_000);
      await play(page).locator("canvas").screenshot({ path: process.env.SHOT_SKY });
    }
    const lost = stage(page).getByTestId("result-lost");
    await expect(lost).toBeVisible({ timeout: 45_000 });
    await expect(lost).toHaveAttribute("data-outcome", "glow");
  });

  test("finishing a game asks for a nickname and puts it in that game's ranking", async ({ page }) => {
    await toPlay(page);
    await play(page).locator('[data-game-card="water-signs"]').click();
    await stage(page).getByRole("button", { name: "Empezar", exact: true }).click();
    await expect(stage(page)).toHaveAttribute("data-state", "playing", { timeout: 30_000 });
    const canvas = play(page).locator("canvas");
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const scale = box.height / SCENE.height;
    for (const zone of ZONES.filter((z) => z.kind === "signal")) {
      await page.mouse.click(box.x + (box.width - SCENE.width * scale) / 2 + zone.x * scale, box.y + zone.y * scale);
    }
    await stage(page).getByTestId("review-option-landfill").click();
    await stage(page).getByTestId("review-next").click();
    await expect(stage(page).getByTestId("result-title")).toHaveText("¡Desafío completo!");
    await expect(stage(page).getByRole("button", { name: "Reportar" })).toHaveCount(0);
    const ranking = stage(page).getByTestId("ranking");
    await expect(ranking.getByTestId("ranking-row")).toHaveCount(0);
    await expect(ranking.getByTestId("ranking-nick")).toHaveValue("");
    await ranking.getByTestId("ranking-nick").fill("Pancho");
    await ranking.getByTestId("ranking-save").click();
    await expect(ranking.locator('[data-testid="ranking-row"][data-mine]')).toContainText("Pancho");
    await expect(ranking.getByTestId("ranking-nick")).toHaveCount(0);
    if (process.env.SHOT_RANK) await stage(page).screenshot({ path: process.env.SHOT_RANK });
  });

  test('"Aprendelo jugando" from the sheet opens that game with the sheet\'s portal', async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ver portal San Nicolás" }).click();
    await page.locator("#ficha").getByRole("button", { name: /Aprendelo jugando: Señales del agua/ }).click();
    await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById("jugar")!.getBoundingClientRect().top))).toBeLessThan(5);
    await expect(stage(page)).toHaveAttribute("data-game", "water-signs");
    await expect(stage(page)).toContainText("San Nicolás");
  });
});

for (const width of [360, 768, 1024, 1440]) {
  test(`no horizontal scroll around the games at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await toPlay(page);
    await expect(stage(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}
