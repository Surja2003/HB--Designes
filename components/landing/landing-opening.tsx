"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { darkOpeningId } from "@/lib/dark-opening";
import { builtTo, lowerTier, storyLength, type StartingTier } from "@/lib/story";
import { pickTier, type Choice } from "./pick-tier";
import { setLoaded, setStoryView } from "./story-store";
import { StillBoundary } from "./still-boundary";

const Stage = dynamic(() => import("@/components/three/stage"), { ssr: false });

const DebugPanel =
  process.env.NODE_ENV === "production"
    ? null
    : dynamic(() => import("./debug-panel"), { ssr: false });

/** Set by the page's own controls and read by the 3D on every frame. */
export type DrawingControls = {
  /** Touch only: the visitor has switched drawing on. */
  drawing: boolean;
  clear: () => void;
};

/**
 * The first screen. It is always the still version first: text, link and a flat
 * pencil. If the device can run the story, the 3D fades in behind the same
 * words, in the same places, and the section grows to give it room to scroll.
 */
export function LandingOpening({
  skip,
  words,
  picture,
  hint,
  chapters,
}: {
  skip: ReactNode;
  words: ReactNode;
  /** The still pencil. */
  picture: ReactNode;
  hint: string;
  /** The still sections the story takes over, with their own words. */
  chapters: readonly { id: string; node: ReactNode }[];
}) {
  const section = useRef<HTMLDivElement>(null);
  const controls = useRef<DrawingControls>({ drawing: false, clear: () => {} });

  const [tier, setTier] = useState<StartingTier>("still");
  const [reason, setReason] = useState("still choosing");
  const [debug, setDebug] = useState(false);
  /** The story has taken over the page. */
  const [ready, setReady] = useState(false);
  /** The canvas has a finished picture on it. Lost graphics take it away. */
  const [drawn, setDrawn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const story = tier !== "still" && ready;

  const fallBack = useCallback((why: string) => {
    setLoaded(1);
    console.info(`HB Designs: showing the still landing page because ${why}.`);
    setReason(why);
    setStoryView(null);
    setDrawn(false);
    setReady(false);
    setTier("still");
  }, []);

  // Choose once the page itself has finished loading.
  useEffect(() => {
    let cancelled = false;
    const start = () => {
      setLoaded(0.25);
      const run = () => {
        if (cancelled) return;
        const choice = startingTier();
        setReason(choice.reason);
        setTier(choice.tier);
        // The still page is ready as it is. The story still has to build.
        setLoaded(choice.tier === "still" ? 1 : 0.4);
        // Says in the console why, so a still page never leaves anyone guessing.
        console.info(
          choice.tier === "still"
            ? `HB Designs: showing the still landing page because ${choice.reason}.`
            : `HB Designs: 3D story at ${choice.tier} quality (${choice.reason}).`,
        );
        setDebug(DebugPanel !== null && new URLSearchParams(window.location.search).has("debug"));
      };
      if ("requestIdleCallback" in window) {
        requestIdleCallback(run, { timeout: 1200 });
      } else {
        setTimeout(run, 200);
      }
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onCalm = () => calm.matches && fallBack("this device asks for less motion");
    calm.addEventListener("change", onCalm);
    return () => {
      cancelled = true;
      window.removeEventListener("load", start);
      calm.removeEventListener("change", onCalm);
      setStoryView(null);
    };
  }, [fallBack]);

  // The section changes height when the story arrives or leaves. If the
  // visitor is already further down, keep what they are reading in place.
  const heightBefore = useRef<number | null>(null);
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const height = element.offsetHeight;
    const before = heightBefore.current;
    heightBefore.current = height;
    if (before === null || before === height) return;
    const bottom = element.getBoundingClientRect().bottom;
    if (bottom - (height - before) < 0) {
      window.scrollBy({ top: height - before, behavior: "instant" });
    } else if (window.scrollY > 0 && height < before) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [story]);

  const onFail = useCallback(() => fallBack("the 3D could not start"), [fallBack]);
  const onReady = useCallback(() => {
    setLoaded(1);
    setDrawn(true);
    setReady(true);
  }, []);
  const onSlow = useCallback(
    () => {
      setReason("frames were slow for two seconds");
      setTier((now) => {
        const next = now === "still" ? now : lowerTier[now];
        console.info(`HB Designs: frames were slow, so the story drops from ${now} to ${next}.`);
        return next;
      });
    },
    [],
  );

  function toggleDrawing() {
    const next = !drawing;
    controls.current.drawing = next;
    setDrawing(next);
  }

  // Lost graphics: try once more from the beginning, then stay still.
  const onLost = useCallback(() => {
    if (attempt > 0) fallBack("the graphics were lost twice");
    else {
      setDrawn(false);
      setAttempt(1);
    }
  }, [attempt, fallBack]);

  return (
    <div
      ref={section}
      data-story={story ? "on" : undefined}
      data-drawn={story && hasDrawn ? "on" : undefined}
      className="story"
      style={
        {
          "--wide": `${storyLength.wide * builtTo}lvh`,
          "--phone": `${storyLength.phone * builtTo}lvh`,
          touchAction: drawing ? "none" : undefined,
        } as React.CSSProperties
      }
    >
      <div className="story-stage" aria-hidden="true">
        {/* Stays where it is. The 3D is laid over it only once a frame has really
            been drawn, so a slow start never shows an empty screen. */}
        <div data-still-picture>{picture}</div>
        {tier !== "still" ? (
          <div
            className={`absolute inset-0 transition-opacity duration-500 ${drawn ? "" : "opacity-0"}`}
          >
            <StillBoundary key={attempt} onFail={onFail}>
              <Stage
                key={attempt}
                tier={tier}
                section={section}
                controls={controls}
                onReady={onReady}
                onSlow={onSlow}
                onLost={onLost}
                onFail={onFail}
                onDrawn={setHasDrawn}
                onView={setStoryView}
              />
            </StillBoundary>
          </div>
        ) : null}
      </div>

      <section id={darkOpeningId} data-surface="slate" className="opening">
        <div className="opening-words wrap">
          {/* Room for the pencil on a phone. Not part of the words, so it can
              be drawn on. */}
          <div className="pointer-events-none! pt-[calc(clamp(6rem,100svh-31rem,14rem)+5rem)] nav:pt-0">
            <div data-quiet data-headline className="pointer-events-auto w-fit max-w-full">
              {words}
            </div>
          </div>
        </div>

        {story ? (
          <div className="opening-controls wrap">
            <div data-quiet className="flex w-full items-center gap-x-4 nav:w-auto">
              <Button
                look={drawing ? "primary" : "secondary"}
                aria-pressed={drawing}
                onClick={toggleDrawing}
                className="flex-none px-4! nav:hidden pointer-fine:hidden"
              >
                {drawing ? "Done drawing" : "Draw your mark"}
              </Button>
              <p className="small min-w-0 flex-1 text-fg-soft nav:flex-none">{hint}</p>
              {hasDrawn ? (
                <button
                  type="button"
                  onClick={() => controls.current.clear()}
                  className="min-h-11 flex-none font-semibold underline decoration-pencil-yellow decoration-2 underline-offset-4"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>

      {chapters.map((chapter) => (
        <div key={chapter.id} className="chapter" data-chapter={chapter.id}>
          {chapter.node}
        </div>
      ))}

      <div className="story-skip wrap" data-surface="slate">
        <div data-quiet>{skip}</div>
      </div>

      {debug && DebugPanel ? (
        <DebugPanel tier={tier} reason={reason} running={story} section={section} />
      ) : null}
    </div>
  );
}

function startingTier(): Choice {
  if (process.env.NODE_ENV !== "production") {
    const asked = new URLSearchParams(window.location.search).get("tier");
    if (asked === "high" || asked === "medium" || asked === "low" || asked === "still") {
      return { tier: asked, reason: "chosen in the address" };
    }
  }
  try {
    return pickTier();
  } catch {
    return { tier: "still", reason: "the graphics test failed" };
  }
}
