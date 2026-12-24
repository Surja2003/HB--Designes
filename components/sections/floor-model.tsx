"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";

const layers = 9;
const start = { turn: -28, tip: 54 };

/**
 * The plan of The Floor, stood up. The walls are the plan's own lines, laid one
 * above another, so there is nothing to download. It turns a little under a
 * finger, the mouse or the arrow keys. The flat plan stays one press away.
 */
export function FloorModel({ flat, walls }: { flat: ReactNode; walls: ReactNode }) {
  const [raised, setRaised] = useState(true);
  const [view, setView] = useState(start);
  const from = useRef<{ x: number; y: number; turn: number; tip: number } | null>(null);

  const look = (turn: number, tip: number) =>
    setView({ turn: Math.min(8, Math.max(-62, turn)), tip: Math.min(66, Math.max(30, tip)) });
  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (!raised) return;
    from.current = { x: event.clientX, y: event.clientY, ...view };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    const { current } = from;
    if (current) look(current.turn + (event.clientX - current.x) * 0.25, current.tip - (event.clientY - current.y) * 0.15);
  };

  return (
    <div>
      <div
        className={`floor-model ${raised ? "is-raised" : ""}`}
        style={{ "--turn": `${view.turn}deg`, "--tip": `${view.tip}deg` } as React.CSSProperties}
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={() => (from.current = null)}
        onPointerCancel={() => (from.current = null)}
      >
        <div className="floor-model-plan">
          {flat}
          {Array.from({ length: layers }, (_, i) => (
            <div key={i} aria-hidden="true" className="floor-model-wall" style={{ "--up": i + 1 } as React.CSSProperties}>
              {walls}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button
          type="button"
          aria-pressed={raised}
          onClick={() => setRaised(!raised)}
          className="min-h-11 font-semibold underline decoration-pencil-yellow decoration-2 underline-offset-4"
        >
          {raised ? "Show the flat plan" : "Show it in 3D"}
        </button>
        {raised ? (
          <label className="small flex items-center gap-3 text-fg-soft">
            Turn it
            <input
              type="range"
              min={-62}
              max={8}
              value={view.turn}
              onChange={(event) => look(Number(event.target.value), view.tip)}
              className="w-36 accent-(--pencil-red-text)"
            />
          </label>
        ) : null}
      </div>
    </div>
  );
}
