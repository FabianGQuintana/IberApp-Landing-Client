import type { MountGame } from "@/lib/games/contract";
import type { ManifestEntry } from "@/lib/games/shared/assets";
import { mountPhaserGame } from "@/lib/games/shared/runtime";
import manifest from "./assets.manifest.json";
import { meta } from "./meta";
import { SkyScene } from "./scenes/SkyScene";

// Importing this module loads Phaser but runs nothing: no canvas, no requests, no listeners until mountGame().
// The night is drawn in code: the manifest is empty.
export const mountGame: MountGame = (container, config) =>
  mountPhaserGame(container, config, { scenes: [SkyScene], manifest: manifest as ManifestEntry[], total: meta.total });
