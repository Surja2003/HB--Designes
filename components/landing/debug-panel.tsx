"use client";

import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { debugLink, frameStats } from "@/components/three/frame-stats";
import { builtTo, type StartingTier } from "@/lib/story";

const tiers = ["high", "medium", "low", "film", "still"] as const;

/**
 * Open the page with ?debug. It is there even when the 3D is not, and says why.
 * Production builds do not contain this file.
 */
export default function DebugPanel({
  tier,
  reason,
  running,
  section,
}: {
  tier: StartingTier;
  reason: string;
  running: boolean;
  section: RefObject<HTMLElement | null>;
}) {
  const [, refresh] = useState(0);
  const [frozen, setFrozen] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setHidden(document.hidden);
      refresh((n) => n + 1);
    }, 250);
    return () => clearInterval(timer);
  }, []);

  function goTo(progress: number) {
    const element = section.current;
    if (!element) return;
    const length = element.offsetHeight - window.innerHeight;
    window.scrollTo({ top: (progress / builtTo) * length, behavior: "instant" });
  }

  const status = running
    ? tier === "film" ? "recorded story running" : "3D running"
    : tier === "still"
      ? "still version"
      : hidden
        ? "waiting: this tab is hidden"
        : "3D loading";

  const rows: [string, string | number][] = [
    ["status", status],
    ["tier", tier],
    ["because", reason],
  ];
  if (running) {
    rows.push(
      ["progress", (debugLink.input?.progress ?? 0).toFixed(4)],
      ["frame", `${frameStats.ms.toFixed(1)} ms`],
      ["frames a second", frameStats.ms > 0 ? Math.round(1000 / frameStats.ms) : 0],
      ["draw calls", frameStats.calls],
      ["triangles", frameStats.triangles.toLocaleString("en-IN")],
      ["textures", frameStats.textures],
      ["geometries", frameStats.geometries],
    );
  }

  return createPortal(
    <div
      data-quiet
      data-debug
      className="fixed bottom-20 left-3 z-50 w-72 bg-white p-3 text-sm leading-snug text-ink"
    >
      <dl className="space-y-0.5 tabular-nums">
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3">
            <dt>{name}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 flex gap-2.5">
        Force
        {tiers.map((name) => (
          <a key={name} href={`?debug&tier=${name}`} className="underline">
            {name}
          </a>
        ))}
      </p>
      {running ? (
        <>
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
                if (debugLink.held) {
                  debugLink.held.current = event.target.checked ? 6 : null;
                }
              }}
            />
            Hold time still
          </label>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
