import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { builtScenes, builtTo, sceneRanges, storyEnding, wordsSeen } from "@/lib/story";
import type { StoryView } from "./story-store";

/** Left, bottom, right and top, from -1 to 1 across the picture. */
export type Box = { x: number; y: number; z: number; w: number; set(x: number, y: number, z: number, w: number): unknown };

export type WordsBox = {
  /** The headline and a little room. Nothing may pass behind it. */
  quiet: Box;
  /** How far down the picture it starts, in pixels. */
  top: number;
  /** The headline's own box. */
  rect: Box;
};

/** Counted from arriving at the last words to the main site gliding in. */
const restAtEnd = 1900;

/** Where a story that has just stopped was. Turning a phone starts another. */
let left: { progress: number; width: number; at: number } | null = null;

type Options = {
  element: HTMLElement;
  /** The box the picture fills. */
  picture: HTMLElement;
  words: readonly WordsBox[];
  tone: () => StoryView["tone"];
  onView: (view: StoryView | null) => void;
  onProgress: (progress: number) => void;
};

/**
 * Ties the page's scroll to the story, for the live 3D and the recorded one
 * alike: progress, the words that come and go, the header, and at the end the
 * glide on to the main site. It does nothing to the page until the story has
 * taken over, so a slow start never hides the still version.
 */
export function followStory({ element, picture, words, tone, onView, onProgress }: Options) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const lenis = new Lenis({ lerp: 0.12 });
  lenis.on("scroll", ScrollTrigger.update);
  const smooth = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(smooth);
  gsap.ticker.lagSmoothing(0);

  // Measured when something changes size, never while scrolling. Asking the
  // browser for positions on every step costs more than the picture does.
  const page = { top: 0, height: 1, screen: 1 };
  const state = { progress: 0, onScreen: true, headerBottom: 77 };
  const isOn = () => element.dataset.story === "on";

  const measurePage = () => {
    const box = element.getBoundingClientRect();
    page.top = box.top + window.scrollY;
    page.height = box.height;
    page.screen = window.innerHeight;
  };

  const publish = () => {
    if (!isOn()) return;
    // From the first moment the picture starts to leave, the header must
    // stand on its own.
    const leaving = page.top + page.height - window.scrollY < page.screen - 1;
    onView({
      active: !leaving && state.progress < storyEnding,
      running: true,
      tone: leaving ? "past" : tone(),
    });
  };

  /** The words of each scene, which appear and leave as the story moves on. */
  const fades = builtScenes.flatMap((scene) => {
    // The still picture belongs to the first scene only.
    const selector = scene === "mark" ? ".opening, [data-still-picture]" : `[data-chapter="${scene}"]`;
    return [...element.querySelectorAll<HTMLElement>(selector)].map((found) => ({ scene, element: found, last: -1, side: 1 }));
  });

  // ---- The end: the main site comes by itself, once, unless the visitor moves.
  let glide: ReturnType<typeof setTimeout> | undefined;
  let glided = false;
  const stopGlide = () => {
    clearTimeout(glide);
    glide = undefined;
  };
  /** The last words are resting on the screen. A moment later we move on. */
  const planGlide = () => {
    if (glided) return;
    const past = window.scrollY - (page.top + page.height - page.screen);
    // Someone well into the main site has found it without us.
    if (past > page.screen * 0.7) glided = true;
    stopGlide();
    if (glided || past < -2) return;
    glide = setTimeout(() => {
      glided = true;
      lenis.scrollTo(page.top + page.height - state.headerBottom, {
        duration: 1.9,
        easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
      });
    }, restAtEnd);
  };
  // A hand on the page always comes first. Scrolling on starts the wait again.
  const moves = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  for (const move of moves) window.addEventListener(move, stopGlide, { passive: true });

  const readProgress = () => {
    const gone = window.scrollY - page.top;
    state.onScreen = page.height > gone && -gone < page.screen;
    if (!isOn()) return;
    const length = page.height - page.screen;
    const along = length > 0 ? Math.min(1, Math.max(0, gone / length)) : 0;
    state.progress = along * builtTo;
    onProgress(state.progress);
    for (const fade of fades) {
      const seen = wordsSeen(fade.scene, state.progress);
      if (seen === fade.last) continue;
      fade.last = seen;
      fade.element.style.opacity = String(seen);
      // They rise into place, and go on up as they leave.
      if (fade.scene !== "mark") {
        const [from, to] = sceneRanges[fade.scene];
        fade.side = state.progress > (from + to) / 2 ? -1 : 1;
        fade.element.style.translate = seen === 1 ? "" : `0 ${((1 - seen) * (1 - seen) * 2.5 * fade.side).toFixed(3)}rem`;
      }
      // Links that cannot be seen must not be reached with the Tab key.
      fade.element.inert = seen === 0;
    }
    publish();
    planGlide();
  };
  const trigger = ScrollTrigger.create({
    trigger: element,
    start: "top top",
    end: "bottom top",
    onUpdate: readProgress,
    onRefresh: readProgress,
    onToggle: readProgress,
  });

  const headlines = [...element.querySelectorAll<HTMLElement>("[data-headline]")];
  const placeWords = () => {
    const area = picture.getBoundingClientRect();
    if (area.width === 0) return;
    const x = (value: number) => ((value - area.left) / area.width) * 2 - 1;
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const y = (value: number) => 1 - ((value - area.top) / area.height) * 2;
    headlines.forEach((headline, index) => {
      const place = words[index];
      if (!place) return;
      const box = headline.getBoundingClientRect();
      // Where it belongs, not where it is on its way in or out.
      const moving = headline.closest<HTMLElement>("[data-chapter]")?.style.translate.split(" ")[1];
      const shift = moving ? Number.parseFloat(moving) * rem : 0;
      place.top = box.top - shift - area.top;
      place.rect.set(x(box.left), y(box.bottom - shift), x(box.right), y(box.top - shift));
      place.quiet.set(x(box.left) - 0.02, y(box.bottom - shift) - 0.02, x(box.right) + 0.02, y(box.top - shift) + 0.02);
      // On a phone the words fill the foot of the screen, so the line ends
      // above them and does not come out again underneath.
      if (index > 0 && area.width < area.height) place.quiet.set(-2, -2, 2, y(box.top - shift) + 0.02);
    });
    state.headerBottom = document.querySelector("header")?.offsetHeight ?? state.headerBottom;
  };
  let wide = window.innerWidth;
  const watch = new ResizeObserver(() => {
    // Turning a phone changes the story's length. The visitor stays where they
    // were in it. A phone's address bar only changes the height, so it is left.
    const turned = isOn() && window.innerWidth !== wide && state.progress > 0 && state.progress < builtTo * 0.999;
    wide = window.innerWidth;
    measurePage();
    if (turned) {
      const top = page.top + (state.progress / builtTo) * (page.height - page.screen);
      window.scrollTo({ top, behavior: "instant" });
    }
    placeWords();
    ScrollTrigger.refresh();
    readProgress();
  });
  watch.observe(element);
  headlines.forEach((headline) => watch.observe(headline));

  measurePage();
  if (left && isOn() && left.width !== wide && performance.now() - left.at < 1000) {
    const top = page.top + (left.progress / builtTo) * (page.height - page.screen);
    window.scrollTo({ top, behavior: "instant" });
  }
  left = null;
  readProgress();
  placeWords();

  return {
    state,
    publish,
    stop() {
      if (isOn() && state.progress > 0 && state.progress < builtTo * 0.999) {
        left = { progress: state.progress, width: wide, at: performance.now() };
      }
      stopGlide();
      for (const move of moves) window.removeEventListener(move, stopGlide);
      fades.forEach(({ element: faded }) => {
        faded.style.removeProperty("opacity");
        faded.style.removeProperty("translate");
        faded.inert = false;
      });
      gsap.ticker.remove(smooth);
      watch.disconnect();
      trigger.kill();
      lenis.destroy();
    },
  };
}
