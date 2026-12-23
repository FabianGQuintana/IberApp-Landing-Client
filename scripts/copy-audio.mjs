#!/usr/bin/env node
// Copia las grabaciones de assets-src/<juego>/*.mp3 a public/games/<juego>/ (public/games/ no se versiona).
//   node scripts/copy-audio.mjs night-voices
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const game = process.argv[2];
if (!game) {
  console.error("Uso: node scripts/copy-audio.mjs <juego>");
  process.exit(1);
}
const src = join("assets-src", game);
const out = join("public", "games", game);
const files = existsSync(src) ? readdirSync(src).filter((f) => f.endsWith(".mp3")) : [];
mkdirSync(out, { recursive: true });
for (const file of files) copyFileSync(join(src, file), join(out, file));
console.log(`  ${game}: ${files.length} grabaciones copiadas`);
