"use client";

import { useEffect, useRef, useState } from "react";
import type { OverlayProps } from "@/lib/games/contract";
import { DESIGN_SIZES, layoutFor } from "@/lib/games/shared/layout";
import { geometry } from "@/lib/games/night-voices/data";

// night-voices overlay (ReadyEntry.overlay): the canvas draws no text, so this round's option names (state from the
// game, onOverlay) and the buttons' names are DOM text over it. Pointer events are off: taps reach the canvas.
interface State {
  options: string[];
  answer: number | null;
  picked: number | null;
}

const isState = (value: unknown): value is State =>
  !!value && typeof value === "object" && Array.isArray((value as State).options) && (value as State).options.every((o) => typeof o === "string");

export function Overlay({ state }: OverlayProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setBox({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (!box || box.width <= 0 || box.height <= 0) return <div ref={ref} data-testid="night-labels" className="absolute inset-0" />;
  const layout = layoutFor(box.width, box.height);
  const scale = box.width / DESIGN_SIZES[layout].width;
  const geo = geometry(layout);
  const round = isState(state) ? state : null;
  const chip = "absolute -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-black/60 px-1.5 py-0.5 text-[12px] font-medium leading-tight text-white";
  return (
    <div ref={ref} data-testid="night-labels" className="absolute inset-0">
      <span className={chip} style={{ left: geo.replay.x * scale, top: (geo.replay.y + geo.replay.r) * scale + 6 }}>
        R · Escuchar
      </span>
      <span className={chip} style={{ left: geo.light.x * scale, top: (geo.light.y - geo.light.r) * scale - 26 }}>
        L · Linterna
      </span>
      {round?.options.map((name, i) => {
        const o = geo.options[i];
        if (!o) return null;
        return (
          <span
            key={`${i}-${name}`}
            data-option-label={i + 1}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap font-semibold text-white"
            style={{ left: o.x * scale, top: o.y * scale, fontSize: Math.max(13, 22 * scale) }}
          >
            <span className="rounded-[4px] bg-white/15 px-1.5 text-[0.8em]">{i + 1}</span>
            {name}
            {round.answer === i && <span aria-hidden="true">✓</span>}
          </span>
        );
      })}
    </div>
  );
}
