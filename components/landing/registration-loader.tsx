"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { logo } from "@/content/logo";
import { useLoaded } from "./story-store";

const seenKey = "hb-registered";
/** The plates slide into line over at least this long, however fast the page loads. */
const slide = 2800;
/** If loading is slower than this, the plates line up anyway and the page carries on. */
const longest = 3600;
/** A moment in perfect register before the page shows through. */
const hold = 600;
/** The fade that opens onto the landing page. */
const fade = 1000;

/** Where each plate starts, out of register, in viewBox units. */
const plates = [
  { colour: "var(--cyan)", x: -46, y: -18 },
  { colour: "var(--magenta)", x: 38, y: 26 },
  { colour: "var(--pencil-yellow)", x: 22, y: -38 },
  { colour: "var(--key)", x: -18, y: 34 },
] as const;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Registration: the four printing plates of the logo slide into line as the
 * landing loads, following its real progress, but never faster than the slide
 * time. They hold in register, then the loader fades away onto the page. About
 * four and a half seconds in all, once per visit.
 */
export function RegistrationLoader() {
  const progress = useLoaded();
  const [seen, setSeen] = useState(false);
  const [calm, setCalm] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  /** When the plates came into register, in milliseconds from the start. */
  const [lined, setLined] = useState<number | null>(null);

  // Seen already this visit: away before the first paint.
  useLayoutEffect(() => {
    let before = false;
    try {
      before = sessionStorage.getItem(seenKey) === "1";
    } catch {
      before = false;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- must happen before the first paint
    setSeen(before);
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // One clock for the whole loader.
  useEffect(() => {
    if (seen) return;
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const now = performance.now() - start;
      setElapsed(now);
      if (now < longest + hold + fade + 200) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen]);

  // Shown progress follows the real one, but takes at least the slide time.
  const shown = Math.min(Math.min(1, progress), elapsed / slide);
  const ready = shown >= 1 || elapsed >= longest;
  useEffect(() => {
    if (!ready || lined !== null || seen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the moment once
    setLined(elapsed);
    try {
      sessionStorage.setItem(seenKey, "1");
    } catch {
      // Private browsing may refuse. It only means the loader shows again.
    }
  }, [ready, lined, seen, elapsed]);

  const since = lined === null ? 0 : elapsed - lined;
  if (seen || since > hold + fade) return null;
  const leaving = lined !== null && since > hold;
  const off = calm || ready ? 0 : 1 - easeOut(shown);
  const { width, height } = logo.viewBox;

  return (
    <div
      className={`registration ${leaving ? "registration-leaving" : ""}`}
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(shown * 100)}
    >
      <svg
        viewBox={`-140 -140 ${width + 280} ${height + 280}`}
        className="registration-mark"
        aria-hidden="true"
      >
        {/* The crosshair the printer lines the plates up on. */}
        <g stroke="var(--key)" strokeWidth="3" fill="none" opacity="0.7">
          <circle cx={width / 2} cy={height / 2} r="60" />
          <line x1={width / 2 - 110} y1={height / 2} x2={width / 2 + 110} y2={height / 2} />
          <line x1={width / 2} y1={height / 2 - 110} x2={width / 2} y2={height / 2 + 110} />
        </g>
        {plates.map((plate) => (
          <g
            key={plate.colour}
            transform={`translate(${(plate.x * off).toFixed(2)} ${(plate.y * off).toFixed(2)})`}
            style={{ mixBlendMode: "multiply" }}
            fill={plate.colour}
          >
            <path d={logo.mark} fillRule="evenodd" />
            <path d={logo.word} />
          </g>
        ))}
      </svg>
    </div>
  );
}
