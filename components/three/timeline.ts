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

    /** 0 while the pencil moves freely, 1 when it is exactly on the line. */
    onLine: 0,
    /** How far the white paper has spread. */
    flood: 0,
    /** How far through the drawing of the line we are. */
    draw: 0,
    /** Dawn is 0, first light is 1. Moves every light together. */
    day: 0,
    /** Whose headline the picture makes room for: scene 1 or scene 2. */
    framing: 0,
    /** The pot settles into its finished curve. */
    done: 0,
    /** The pot flattens, then its outline tidies up and its colour goes flat. */
    flat: 0,
    simple: 0,
    ink: 0,
    /** The warm light fades, until the paper is exactly the page's own colour. */
    plain: 0,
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
    .to(values, { sway: 0.25, duration: span(0.5, 0.88), ease: "sine.inOut" }, at(0.5))
    .to(values, { ready: 1, duration: span(0.55, 0.94), ease: "sine.inOut" }, at(0.55))
    .to(values, { height: 0.2, duration: span(0.6, 0.92), ease: "sine.inOut" }, at(0.6))
    .to(values, { key: 1.22, duration: span(0.55, 1), ease: "sine.inOut" }, at(0.55))
    .to(values, { ripple: 0.62, glow: 0.72, duration: span(0.6, 1), ease: "sine.inOut" }, at(0.6));

  // Scene 2. The tip touches down, and everything else follows from that.
  const [from, to] = sceneRanges.line;
  const then = (share: number) => from + (to - from) * share;
  const lasts = (a: number, b: number) => (to - from) * (b - a);
  timeline
    .to(values, { sway: 0, duration: span(0.9, 1) }, at(0.9))
    .to(values, { onLine: 1, duration: span(0.94, 1), ease: "sine.inOut" }, at(0.94))
    .to(values, { flood: 1, duration: lasts(0.025, 0.36) }, then(0.025))
    .to(values, { day: 1, duration: lasts(0.03, 0.34), ease: "sine.inOut" }, then(0.03))
    .to(values, { fill: 0.05, duration: lasts(0.05, 0.3) }, then(0.05))
    .to(values, { framing: 1, duration: lasts(0.1, 0.4), ease: "sine.inOut" }, then(0.1))
    .to(values, { draw: 1, duration: lasts(0.13, 0.79), ease: "sine.inOut" }, then(0.13))
    .to(values, { done: 1, duration: lasts(0.72, 0.84), ease: "sine.inOut" }, then(0.72))
    .to(values, { flat: 1, duration: lasts(0.85, 0.94), ease: "sine.inOut" }, then(0.85))
    .to(values, { simple: 1, duration: lasts(0.86, 0.96), ease: "sine.inOut" }, then(0.86))
    .to(values, { plain: 1, duration: lasts(0.76, 0.98), ease: "sine.inOut" }, then(0.76))
    .to(values, { ink: 1, duration: lasts(0.885, 0.965), ease: "sine.inOut" }, then(0.885));

  // Pads the timeline to exactly 1, so progress and time are the same thing.
  timeline.set({}, {}, 1);
  return timeline;
}
