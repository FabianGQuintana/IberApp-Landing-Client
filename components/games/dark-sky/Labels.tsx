"use client";

import { useEffect, useRef, useState } from "react";
import { DESIGN_SIZES, layoutFor } from "@/lib/games/shared/layout";
import { geometry, GLOW_BAR, TOOLS } from "@/lib/games/dark-sky/data";
import { TOOL_LABELS } from "@/lib/games/dark-sky/meta";

const GAP_PX = 6;

// dark-sky overlay (ReadyEntry.overlay): the canvas draws no text, so the tool names (with their key) and the glow
// bar's name are DOM text over it. Pointer events are off (the wrapper renders overlays that way): taps reach the canvas.
export function Overlay() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setBox({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (!box || box.width <= 0 || box.height <= 0) return <div ref={ref} data-testid="sky-labels" className="absolute inset-0" />;
  const layout = layoutFor(box.width, box.height);
  const scale = box.width / DESIGN_SIZES[layout].width;
  const geo = geometry(layout);
  const chip = "absolute whitespace-nowrap rounded-[4px] bg-black/60 px-1.5 py-0.5 text-[12px] font-medium leading-tight text-white";
  return (
    <div ref={ref} data-testid="sky-labels" className="absolute inset-0">
      <span className={chip} style={{ left: (GLOW_BAR.x + GLOW_BAR.width + 14) * scale, top: (GLOW_BAR.y - 3) * scale }}>
        Resplandor
      </span>
      {TOOLS.map((tool, i) => {
        const p = geo.tools[i];
        return (
          <span key={tool} data-tool-label={tool} className={`${chip} -translate-x-1/2`} style={{ left: p.x * scale, top: (p.y + p.r) * scale + GAP_PX }}>
            {TOOL_LABELS[tool].key} · {TOOL_LABELS[tool].label}
          </span>
        );
      })}
    </div>
  );
}
