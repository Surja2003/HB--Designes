"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { logo } from "@/content/logo";
import { useLoaded } from "./story-store";

const seenKey = "hb-registered";
/** The longest the loader may hold anyone up. */
const longest = 2500;

/** Where each plate starts, out of register, in viewBox units. */
const plates = [
  { colour: "var(--cyan)", x: -46, y: -18 },
  { colour: "var(--magenta)", x: 38, y: 26 },
  { colour: "var(--pencil-yellow)", x: 22, y: -38 },
  { colour: "var(--key)", x: -18, y: 34 },
] as const;

/**
 * Registration: the four printing plates of the logo slide into line as the
 * landing loads, using its real progress. Once per visit, never more than two
 * and a half seconds, and then the page carries on regardless.
 */
export function RegistrationLoader() {
  const progress = useLoaded();
  const [phase, setPhase] = useState<"on" | "leaving" | "gone">("on");
  const [timedOut, setTimedOut] = useState(false);
  const [calm, setCalm] = useState(false);
  const started = useRef(0);

  // Seen already this visit: away before the first paint.
  useLayoutEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(seenKey) === "1";
    } catch {
      seen = false;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- must happen before the first paint
    if (seen) setPhase("gone");
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    started.current = performance.now();
  }, []);

  useEffect(() => {
    if (phase !== "on") return;
    const timer = window.setTimeout(() => setTimedOut(true), longest);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const done = progress >= 1 || timedOut;
  useEffect(() => {
    if (!done || phase !== "on") return;
    try {
      sessionStorage.setItem(seenKey, "1");
    } catch {
      // Private browsing may refuse. It only means the loader shows again.
    }
    // A moment in perfect register, then away.
    const held = window.setTimeout(() => setPhase("leaving"), calm ? 0 : 260);
    return () => window.clearTimeout(held);
  }, [done, phase, calm]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const away = window.setTimeout(() => setPhase("gone"), 420);
    return () => window.clearTimeout(away);
  }, [phase]);

  if (phase === "gone") return null;
  const off = calm || done ? 0 : 1 - Math.min(1, progress);
  const { width, height } = logo.viewBox;

  return (
    <div
      className={`registration ${phase === "leaving" ? "registration-leaving" : ""}`}
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(Math.min(1, progress) * 100)}
    >
      <svg viewBox={`-140 -140 ${width + 280} ${height + 280}`} className="registration-mark" aria-hidden="true">
        {/* The crosshair the printer lines the plates up on. */}
        <g stroke="var(--key)" strokeWidth="3" fill="none" opacity="0.7">
          <circle cx={width / 2} cy={height / 2} r="60" />
          <line x1={width / 2 - 110} y1={height / 2} x2={width / 2 + 110} y2={height / 2} />
          <line x1={width / 2} y1={height / 2 - 110} x2={width / 2} y2={height / 2 + 110} />
        </g>
        {plates.map((plate) => (
          <g
            key={plate.colour}
            style={{
              transform: `translate(${plate.x * off}px, ${plate.y * off}px)`,
              transition: calm ? "none" : "transform 380ms var(--ease-out)",
              mixBlendMode: "multiply",
            }}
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
