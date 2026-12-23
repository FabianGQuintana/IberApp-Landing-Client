"use client";

import { useId, useState } from "react";
import { addToRanking, cleanNick, NICK_MAX, qualifies, sortRanking, useRanking } from "@/lib/storage/game-ranking";

interface Props {
  gameId: string;
  /** The play just finished: it can be saved only when it was completed with points. */
  play: { completed: boolean; score: number; hits: number; total: number } | null;
  difficulty?: string;
}

const MEDALS = ["🥇", "🥈", "🥉"];

// The result screen's ranking (replaces the old "Reportar" button): the top plays of this game on this device, with a
// nickname. A completed play with points that enters the top can be saved once. Nothing is sent anywhere.
export function Ranking({ gameId, play, difficulty }: Props) {
  const ranking = useRanking();
  const list = sortRanking(ranking[gameId] ?? []);
  // Asked only once the game is over, empty every time (the device may be shared between kids).
  const [nick, setNick] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const inputId = useId();
  const canSave = !!play && play.completed && !savedId && qualifies(list, play.score);
  const value = nick;

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!play || !cleanNick(value)) return;
    const saved = addToRanking(gameId, { nick: value, score: play.score, hits: play.hits, total: play.total, difficulty });
    if (saved) setSavedId(saved.id);
  };

  return (
    <div data-testid="ranking" className="flex w-full max-w-[460px] flex-col gap-3 rounded-[12px] border border-rule p-4">
      <span className="eyebrow text-mute">Ranking de este juego</span>
      {canSave && (
        <form onSubmit={save} className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-[15px] text-fg">
            ¡Entraste al ranking! Escribí un apodo (no tu nombre real):
          </label>
          <div className="flex gap-2">
            <input
              id={inputId}
              data-testid="ranking-nick"
              value={value}
              onChange={(e) => setNick(e.target.value)}
              maxLength={NICK_MAX + 6}
              autoComplete="off"
              placeholder="Ej.: Yacaré veloz"
              className="h-11 min-w-0 flex-1 rounded-[10px] border border-rule bg-transparent px-3 text-[15px] text-fg outline-offset-2"
            />
            <button
              type="submit"
              data-testid="ranking-save"
              disabled={!cleanNick(value)}
              className="flex h-11 items-center rounded-[10px] border-0 bg-btn px-4 text-[15px] font-medium text-btn-fg disabled:opacity-50"
            >
              Guardar
            </button>
          </div>
        </form>
      )}
      {list.length === 0 ? (
        <p className="m-0 text-[15px] text-mute">Todavía no hay puntajes. ¡Terminá una partida y sé el primero!</p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-1 p-0">
          {list.map((entry, i) => (
            <li
              key={entry.id}
              data-testid="ranking-row"
              data-mine={entry.id === savedId || undefined}
              className={`flex items-baseline justify-between gap-3 rounded-[4px] px-2 py-1 text-[15px] ${entry.id === savedId ? "bg-mint/15 text-head" : "text-fg"}`}
            >
              <span className="flex min-w-0 items-baseline gap-2">
                <span aria-hidden="true" className="w-6 shrink-0 text-center">
                  {MEDALS[i] ?? `${i + 1}.`}
                </span>
                <span className="truncate font-semibold">{entry.nick}</span>
                {entry.difficulty && <span className="shrink-0 text-[13px] text-mute">{entry.difficulty}</span>}
              </span>
              <span className="shrink-0 tabular-nums">
                {entry.score} <span className="text-[13px] text-mute">pts</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="m-0 text-[12px] text-mute">Se guarda solo en este dispositivo.</p>
    </div>
  );
}
