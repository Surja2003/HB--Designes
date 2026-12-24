import gsap from "gsap";
import { sceneRanges } from "@/lib/story";

/** Every value the story changes. Nothing else may depend on scrolling. */
export function startingValues() {
  return {
    /** Camera distance, as a share of its place at the start. */
    dolly: 1,
    /** How far the pencil hangs above the sheet. */
    height: 0.34,
    /** How much of its idle sway is left. */
    sway: 1,
    /** 0 is leaning back, 1 is upright and ready to go down. */
    ready: 0,
    ripple: 1,
    glow: 1,
    key: 1,
    /** Fill light on the lacquer alone. */
    fill: 0.33,
    /** Above a half, the visitor can draw. */
    canDraw: 1,
  };
}

export type StoryValues = ReturnType<typeof startingValues>;

/**
 * The one master timeline. It is never played: each frame it is set to the
 * current progress, so any point always gives the same values, in any order.
 */
export function buildTimeline(values: StoryValues): gsap.core.Timeline {
  const timeline = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  const [start, end] = sceneRanges.mark;
  const at = (share: number) => start + (end - start) * share;
  const span = (from: number, to: number) => at(to) - at(from);

  // Scene 1. The camera creeps in. Near the end the pencil gathers itself.
  timeline
    .to(values, { dolly: 0.86, duration: span(0, 1), ease: "sine.inOut" }, at(0))
    .to(values, { canDraw: 0, duration: span(0.62, 0.7) }, at(0.62))
    .to(values, { sway: 0.25, duration: span(0.5, 0.9), ease: "sine.inOut" }, at(0.5))
    .to(values, { ready: 1, duration: span(0.55, 1), ease: "sine.inOut" }, at(0.55))
    .to(values, { height: 0.2, duration: span(0.6, 1), ease: "sine.inOut" }, at(0.6))
    .to(values, { key: 1.22, duration: span(0.55, 1), ease: "sine.inOut" }, at(0.55))
    .to(values, { ripple: 0.62, glow: 0.72, duration: span(0.6, 1), ease: "sine.inOut" }, at(0.6));

  // Pads the timeline to exactly 1, so progress and time are the same thing.
  timeline.set({}, {}, 1);
  return timeline;
}
