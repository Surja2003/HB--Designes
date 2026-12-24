"use client";

import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import { logo } from "@/content/logo";
import { useLoaded } from "./story-store";

const seenKey = "hb-registered";
/** The plates have lined up and rested by now, however fast the page loads. */
const least = 3300;
/** Nobody waits longer than this. The story then arrives behind the page. */
const longest = 9000;
/** As long as the fade in globals.css. */
const fade = 1100;

/** Where each plate starts, out of register, as shares of the logo's width. */
const plates = [
  { colour: "var(--cyan)", x: "-15%", y: "-9%", turn: "-3deg" },
  { colour: "var(--magenta)", x: "13%", y: "11%", turn: "2.5deg" },
  { colour: "var(--pencil-yellow)", x: "9%", y: "-14%", turn: "2deg" },
  { colour: "var(--key)", x: "-8%", y: "13%", turn: "-1.5deg" },
] as const;

/**
 * Registration: the four printing plates of the logo slide into line while the
 * landing loads, rest, and fade away onto the page. Once per visit.
 *
 * All the movement is CSS on whole layers, which the browser runs apart from
 * the page's own work. It stays smooth while the story is being built.
 */
export function RegistrationLoader() {
  const progress = useLoaded();
  const [state, setState] = useState<"showing" | "leaving" | "gone">("showing");
  const [rested, setRested] = useState(false);

  // Seen already this visit: away before the first paint.
  useLayoutEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- must happen before the first paint
      if (sessionStorage.getItem(seenKey) === "1") setState("gone");
    } catch {
      // Private browsing may refuse. It only means the loader shows again.
    }
  }, []);

  // Counted from when the page appeared, which is when the CSS began to move.
  useEffect(() => {
    const wait = (until: number) => Math.max(0, until - performance.now());
    const rest = setTimeout(() => setRested(true), wait(least));
    const enough = setTimeout(() => setState((now) => (now === "gone" ? now : "leaving")), wait(longest));
    return () => {
      clearTimeout(rest);
      clearTimeout(enough);
    };
  }, []);

  const leaving = state === "leaving" || (state === "showing" && rested && progress >= 1);
  useEffect(() => {
    if (!leaving) return;
    try {
      sessionStorage.setItem(seenKey, "1");
    } catch {
      // As above.
    }
    const timer = setTimeout(() => setState("gone"), fade);
    return () => clearTimeout(timer);
  }, [leaving]);

  if (state === "gone") return null;
  const { width, height } = logo.viewBox;

  return (
    <div
      className={`registration ${leaving ? "registration-leaving" : ""}`}
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
    >
      <div className="registration-mark" style={{ aspectRatio: `${width} / ${height}` }}>
        {plates.map((plate) => (
          <svg
            key={plate.colour}
            viewBox={`0 0 ${width} ${height}`}
            className="registration-plate"
            style={{ "--x": plate.x, "--y": plate.y, "--turn": plate.turn } as CSSProperties}
            fill={plate.colour}
            aria-hidden="true"
          >
            <path d={logo.mark} fillRule="evenodd" />
            <path d={logo.word} />
          </svg>
        ))}
      </div>
      <div className="registration-line">
        <div style={{ transform: `scaleX(${Math.max(0.06, progress)})` }} />
      </div>
    </div>
  );
}
