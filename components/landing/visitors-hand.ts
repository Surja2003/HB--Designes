import type { RefObject } from "react";
import type { DrawingControls } from "./landing-opening";
import type { WordsBox } from "./story-scroll";

export type TrailPoint = {
  x: number;
  y: number;
  /** Milliseconds, from the event itself. */
  at: number;
  /** 0 to 1: how hard the hand presses, before speed is taken into account. */
  weight: number;
  /** The first point of a new stroke. */
  starts: boolean;
};

export type Hand = {
  time: number;
  /** Position on the picture, from -1 to 1. */
  pointer: { x: number; y: number; movedAt: number; inside: boolean; pressed: boolean };
  touch: boolean;
  trail: TrailPoint[];
  words: readonly WordsBox[];
};

/** Follows the visitor's hand over the story, from the browser's own events. */
export function followHand(
  element: HTMLElement,
  picture: HTMLElement,
  input: Hand,
  controls: RefObject<DrawingControls>,
) {
  const place = (event: PointerEvent) => {
    const area = picture.getBoundingClientRect();
    return {
      x: ((event.clientX - area.left) / area.width) * 2 - 1,
      y: 1 - ((event.clientY - area.top) / area.height) * 2,
    };
  };
  /** Keeps the pencil off the words and buttons. */
  const isClear = ({ x, y }: { x: number; y: number }, event: PointerEvent) => {
    const over = event.target instanceof Element ? event.target : null;
    // It also stays out of the corner below and left of the headline's top
    // right, because from there its body would cross behind the words.
    const box = input.words[0]?.quiet;
    const behindWords = box !== undefined && x < box.z && y < box.w;
    return !behindWords && over?.closest("[data-quiet], a, button") === null;
  };
  let starts = true;
  let lastAt = 0;
  /**
   * Takes every position the browser saw, including the ones it folded into
   * one event because the page was busy.
   */
  const trace = (event: PointerEvent) => {
    const { pointer } = input;
    const here = place(event);
    pointer.x = here.x;
    pointer.y = here.y;
    pointer.inside = isClear(here, event);
    pointer.movedAt = input.time;
    input.touch = event.pointerType !== "mouse";
    if (input.touch && !(controls.current.drawing && pointer.pressed)) {
      starts = true;
      return;
    }
    const folded = event.getCoalescedEvents?.() ?? [];
    for (const each of folded.length > 0 ? folded : [event]) {
      const at = place(each);
      if (!isClear(at, event)) {
        starts = true;
        continue;
      }
      if (each.timeStamp - lastAt > 900 && !pointer.pressed) starts = true;
      lastAt = each.timeStamp;
      input.trail.push({
        ...at,
        at: each.timeStamp,
        weight:
          each.pointerType === "pen" && each.pressure > 0
            ? 0.45 + each.pressure * 0.55
            : input.touch
              ? 0.86
              : pointer.pressed
                ? 1
                : 0.74,
        starts,
      });
      starts = false;
    }
  };
  const press = (event: PointerEvent) => {
    input.pointer.pressed = true;
    starts = true;
    trace(event);
  };
  const release = () => {
    input.pointer.pressed = false;
  };
  const leave = () => {
    starts = true;
    input.pointer.inside = false;
    input.pointer.pressed = false;
  };
  element.addEventListener("pointermove", trace, { passive: true });
  element.addEventListener("pointerdown", press, { passive: true });
  element.addEventListener("pointerleave", leave);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", leave);
  return () => {
    element.removeEventListener("pointermove", trace);
    element.removeEventListener("pointerdown", press);
    element.removeEventListener("pointerleave", leave);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", leave);
  };
}
