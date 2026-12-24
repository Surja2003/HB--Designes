"use client";

import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { builtTo, type Tier } from "@/lib/story";
import { frameStats } from "./frame-stats";
import type { Input } from "./world";

/** Open the page with ?debug. Production builds do not contain this file. */
export default function DebugPanel({
  tier,
  input,
  section,
  held,
}: {
  tier: Tier;
  input: Input;
  section: RefObject<HTMLElement | null>;
  held: RefObject<number | null>;
}) {
  const [, refresh] = useState(0);
  const [frozen, setFrozen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => refresh((n) => n + 1), 250);
    return () => clearInterval(timer);
  }, []);

  function goTo(progress: number) {
    const element = section.current;
    if (!element) return;
    const length = element.offsetHeight - window.innerHeight;
    window.scrollTo({ top: (progress / builtTo) * length, behavior: "instant" });
  }

  const rows = [
    ["progress", input.progress.toFixed(4)],
    ["tier", tier],
    ["frame", `${frameStats.ms.toFixed(1)} ms`],
    ["draw calls", frameStats.calls],
    ["triangles", frameStats.triangles.toLocaleString("en-IN")],
    ["textures", frameStats.textures],
    ["geometries", frameStats.geometries],
  ];

  return createPortal(
    <div
      data-quiet
      data-debug
      className="fixed bottom-3 left-3 z-50 w-64 bg-white p-3 text-sm leading-snug text-ink"
    >
      <dl className="grid grid-cols-2 tabular-nums">
        {rows.map(([name, value]) => (
          <div key={name} className="contents">
            <dt>{name}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>
      <label className="mt-2 block">
        Jump to
        <input
          type="range"
          min={0}
          max={builtTo}
          step={0.0005}
          defaultValue={0}
          onChange={(event) => goTo(Number(event.target.value))}
          className="w-full"
        />
      </label>
      <label className="flex gap-2">
        <input
          type="checkbox"
          checked={frozen}
          onChange={(event) => {
            setFrozen(event.target.checked);
            held.current = event.target.checked ? 6 : null;
          }}
        />
        Hold time still
      </label>
    </div>,
    document.body,
  );
}
