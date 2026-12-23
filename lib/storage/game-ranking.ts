import { useSyncExternalStore } from "react";
import { z } from "zod";
import { createLocalStore } from "@/lib/storage/local-store";

// Per-game ranking on this device: localStorage["ibera-games-ranking"] = { [gameId]: RankingEntry[] } (best first, at
// most RANKING_SIZE). Players are kids, so it keeps a nickname only, never a real name, and nothing leaves the device.
export const RANKING_KEY = "ibera-games-ranking";
export const RANKING_SIZE = 5;
export const NICK_MAX = 14;

export const rankingEntrySchema = z.object({
  id: z.string().min(1).max(40),
  nick: z.string().min(1).max(NICK_MAX),
  score: z.number().int().min(0),
  hits: z.number().int().min(0),
  total: z.number().int().min(0),
  /** The difficulty's visible name, e.g. "Tranquilo". */
  difficulty: z.string().max(20).optional(),
  savedAt: z.iso.datetime(),
});
export type RankingEntry = z.infer<typeof rankingEntrySchema>;
export type Ranking = Record<string, RankingEntry[]>;

const store = createLocalStore<Record<string, unknown>>(RANKING_KEY, {});

const validated = new WeakMap<object, Ranking>();
const NO_SOURCE = {};
const readValid = (): Ranking => {
  const raw = store.read();
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : NO_SOURCE;
  let value = validated.get(source);
  if (!value) {
    value = {};
    for (const [game, list] of Object.entries(source)) {
      if (!Array.isArray(list)) continue;
      value[game] = list.flatMap((entry) => {
        const parsed = rankingEntrySchema.safeParse(entry);
        return parsed.success ? [parsed.data] : [];
      });
    }
    validated.set(source, value);
  }
  return value;
};
const EMPTY: Ranking = {};

/** A nickname as stored: trimmed, inner spaces collapsed, letters/digits/spaces/._- only, at most NICK_MAX. Pure. */
export function cleanNick(value: string): string {
  return value
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NICK_MAX)
    .trim();
}

/** Best first: more score, then more hits, then the earlier one. Pure. */
export function sortRanking(list: RankingEntry[]): RankingEntry[] {
  return [...list].sort((a, b) => b.score - a.score || b.hits - a.hits || a.savedAt.localeCompare(b.savedAt));
}

/** Whether a play with this score would enter the game's ranking. Pure. */
export function qualifies(list: RankingEntry[] | undefined, score: number): boolean {
  if (score <= 0) return false;
  const current = list ?? [];
  return current.length < RANKING_SIZE || score > current[current.length - 1].score;
}

/** Adds the entry to the game's ranking (kept sorted and cut to RANKING_SIZE). Null if it did not make the top. */
export function addToRanking(gameId: string, entry: Omit<RankingEntry, "id" | "savedAt">): RankingEntry | null {
  const nick = cleanNick(entry.nick);
  if (!nick) return null;
  const saved: RankingEntry = { ...entry, nick, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, savedAt: new Date().toISOString() };
  const current = readValid();
  const next = sortRanking([...(current[gameId] ?? []), saved]).slice(0, RANKING_SIZE);
  store.write({ ...current, [gameId]: next });
  return next.some((e) => e.id === saved.id) ? saved : null;
}

/** The ranking of every game (empty on the server and before hydration). */
export function useRanking(): Ranking {
  return useSyncExternalStore(store.subscribe, readValid, () => EMPTY);
}
