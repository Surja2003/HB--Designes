"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { darkOpeningId } from "@/lib/dark-opening";
import { builtTo, lowerTier, sceneAt, sceneRest, storyLength, type StartingTier, type StoryScene, type Tier } from "@/lib/story";
import { pickTier, type Choice } from "./pick-tier";
import { hasJustReturned, setLoaded, setStoryView } from "./story-store";
import { StillBoundary } from "./still-boundary";

const Stage = dynamic(() => import("@/components/three/stage"), { ssr: false });
const FilmStage = dynamic(() => import("@/components/film/film-stage"), { ssr: false });

const DebugPanel =
  process.env.NODE_ENV === "production"
    ? null
    : dynamic(() => import("./debug-panel"), { ssr: false });

/** The longest wait for the live 3D, in milliseconds. */
const patience = 8000;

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
  /** The recorded story has a picture up, so the live one can go. */
  const [filmDrawn, setFilmDrawn] = useState(false);
  const [liveTier, setLiveTier] = useState<Tier | null>(null);

  /** Where the story's foot was on the screen just before that. */
  const lastBottom = useRef(0);
  /** Where a visitor who refreshed, or came back, was before. */
  const returning = useRef<number | null>(null);
  /** The scene being read when the page changes shape, to find it again. */
  const reading = useRef<StoryScene | "after" | null>(null);

  const fallBack = useCallback((why: string) => {
    const element = section.current;
    if (element?.dataset.story === "on") reading.current = placeInStory(element);
    setLoaded(1);
    console.info(`HB Designs: showing the still landing page because ${why}.`);
    setReason(why);
    setStoryView(null);
    setDrawn(false);
    setReady(false);
    setFilmDrawn(false);
    setLiveTier(null);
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
        if (choice.tier !== "film" && choice.tier !== "still") setLiveTier(choice.tier);
        // The still page is ready as it is. The story still has to build.
        setLoaded(choice.tier === "still" ? 1 : 0.4);
        // Says in the console why, so a still page never leaves anyone guessing.
        console.info(
          choice.tier === "still"
            ? `HB Designs: showing the still landing page because ${choice.reason}.`
            : choice.tier === "film"
              ? `HB Designs: the recorded story, because ${choice.reason}.`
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

    return () => {
      cancelled = true;
      window.removeEventListener("load", start);
      setStoryView(null);
    };
  }, [fallBack]);

  // The section changes height when the story arrives or leaves. Whatever scene
  // the visitor was reading, they are still reading it afterwards.
  useLayoutEffect(() => {
    const element = section.current;
    const place = reading.current;
    const before = returning.current;
    reading.current = null;
    returning.current = null;
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY;
    if (story && before !== null) {
      // Up to 1 is a share of the story. Beyond it, pixels into the main site.
      const length = element.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + Math.min(1, before) * length + Math.max(0, before - 1), behavior: "instant" });
      return;
    }
    if (!place) return;
    if (place === "after") {
      window.scrollBy({ top: element.getBoundingClientRect().bottom - lastBottom.current, behavior: "instant" });
    } else if (story) {
      const length = element.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + (sceneRest(place) / builtTo) * length, behavior: "instant" });
    } else {
      const chapter = element.querySelector(`[data-chapter="${place}"]`);
      window.scrollTo({ top: chapter ? chapter.getBoundingClientRect().top + window.scrollY : top, behavior: "instant" });
    }
  }, [story]);
  // The live 3D failed, so the recorded story steps in.
  const toFilm = useCallback((why: string) => {
    console.info(`HB Designs: changing to the recorded story because ${why}.`);
    setReason(why);
    setTier("film");
  }, []);
  // Remembered for a refresh and for the Back button. The browser only keeps a
  // number of pixels, and the still page is not as long as the story.
  useEffect(() => {
    if (!story) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const note = () => {
      timer = undefined;
      const element = section.current;
      if (!element?.isConnected) return;
      const y = window.scrollY;
      const gone = y - (element.getBoundingClientRect().top + y);
      const length = element.offsetHeight - window.innerHeight;
      const at = gone <= length ? gone / length : 1 + gone - length;
      try {
        sessionStorage.setItem(placeKey, JSON.stringify(at));
      } catch {
        // Private browsing may refuse. The nearest scene will do.
      }
    };
    const later = () => (timer ??= setTimeout(note, 120));
    window.addEventListener("scroll", later, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", later);
    };
  }, [story]);

  const onFail = useCallback(() => {
    setLiveTier(null);
    toFilm("the 3D could not start");
  }, [toFilm]);
  const onFilmFail = useCallback(() => fallBack("the recorded story could not load"), [fallBack]);
  const onReady = useCallback(() => {
    const element = section.current;
    if (element && element.dataset.story !== "on") {
      returning.current = placeBefore();
      reading.current = returning.current === null ? placeInStill(element) : null;
      lastBottom.current = element.getBoundingClientRect().bottom;
    }
    setLoaded(1);
    setDrawn(true);
    setReady(true);
  }, []);
  const onFilmReady = useCallback(() => {
    onReady();
    setFilmDrawn(true);
    setLiveTier(null);
  }, [onReady]);
  const onSlow = useCallback(
    (hopeless: boolean) => {
      if (tier === "still" || tier === "film") return;
      const next = hopeless ? "film" : lowerTier[tier];
      if (next === "film") {
        toFilm("this device cannot draw it live at 50 frames a second");
      } else {
        setReason(`frames were slow at ${tier}`);
        setTier(next);
        setLiveTier(next);
      }
    },
    [tier, toFilm],
  );

  // Building the live 3D may take a slow machine very long. Nobody waits for that.
  useEffect(() => {
    if (!liveTier || drawn) return;
    const timer = setTimeout(() => {
      setLiveTier(null);
      toFilm("the live 3D took too long to build");
    }, patience);
    return () => clearTimeout(timer);
  }, [liveTier, drawn, toFilm]);

  function toggleDrawing() {
    const next = !drawing;
    controls.current.drawing = next;
    setDrawing(next);
  }

  // Lost graphics: try once more, then play the recorded story instead.
  const onLost = useCallback(() => {
    if (attempt > 0) {
      setLiveTier(null);
      toFilm("the graphics were lost twice");
    } else {
      setDrawn(false);
      setAttempt(1);
    }
  }, [attempt, toFilm]);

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
      {skip}
      <div className="story-stage" aria-hidden="true">
        {/* Stays where it is. The 3D is laid over it only once a frame has really
            been drawn, so a slow start never shows an empty screen. */}
        <div data-still-picture>{picture}</div>
        {liveTier ? (
          <div
            className={`absolute inset-0 transition-opacity duration-500 ${drawn ? "" : "opacity-0"}`}
          >
            <StillBoundary key={attempt} onFail={onFail}>
              <Stage
                key={attempt}
                tier={liveTier}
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
        {tier === "film" ? (
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${filmDrawn ? "" : "opacity-0"}`}
          >
            <StillBoundary onFail={onFilmFail}>
              <FilmStage
                section={section}
                controls={controls}
                onReady={onFilmReady}
                onFail={onFilmFail}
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


      {debug && DebugPanel ? (
        <DebugPanel tier={tier} reason={reason} running={story} section={section} />
      ) : null}
    </div>
  );
}

function startingTier(): Choice {
  if (process.env.NODE_ENV !== "production") {
    const asked = new URLSearchParams(window.location.search).get("tier");
    if (asked === "high" || asked === "medium" || asked === "low" || asked === "film" || asked === "still") {
      return { tier: asked, reason: "chosen in the address" };
    }
  }
  try {
    return pickTier();
  } catch {
    return { tier: "still", reason: "the graphics test failed" };
  }
}

const placeKey = "hb-place";

/**
 * The exact place in the story, if the browser has just put the page back to
 * where it was. Null for someone who arrives.
 */
function placeBefore(): number | null {
  if (!hasJustReturned() || window.scrollY < 2) return null;
  try {
    const kept = JSON.parse(sessionStorage.getItem(placeKey) ?? "null") as number | null;
    return typeof kept === "number" ? kept : null;
  } catch {
    return null;
  }
}

/** The scene in the middle of the screen while the still page is showing. */
function placeInStill(element: HTMLElement): StoryScene | "after" | null {
  if (window.scrollY < window.innerHeight * 0.4) return null;
  const middle = window.innerHeight / 2;
  if (element.getBoundingClientRect().bottom < middle) return "after";
  let found: StoryScene | null = null;
  for (const chapter of element.querySelectorAll<HTMLElement>("[data-chapter]")) {
    if (chapter.getBoundingClientRect().top < middle) found = chapter.dataset.chapter as StoryScene;
  }
  return found;
}

/** The scene the story is on, from how far it has been scrolled. */
function placeInStory(element: HTMLElement): StoryScene | null {
  const { top, height } = element.getBoundingClientRect();
  const along = -top / Math.max(1, height - window.innerHeight);
  return along < 0.02 ? null : sceneAt(Math.min(1, along) * builtTo);
}
