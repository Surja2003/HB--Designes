"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import dynamic from "next/dynamic";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import * as THREE from "three";
import type { DrawingControls } from "@/components/landing/landing-opening";
import { builtTo, tierSettings, type Tier } from "@/lib/story";
import { debugLink, frameStats } from "./frame-stats";
import { Drawing } from "./strokes";
import { installToneCurve } from "./tone";
import { World, type Input } from "./world";

const Effects = dynamic(() => import("./effects"), { ssr: false });
type StageProps = {
  tier: Tier;
  section: RefObject<HTMLElement | null>;
  /** The headline's box. Nothing drawn may pass behind it. */
  quiet: RefObject<HTMLElement | null>;
  controls: RefObject<DrawingControls>;
  onReady: () => void;
  onSlow: () => void;
  onLost: () => void;
  onFail: () => void;
  onDrawn: (drawn: boolean) => void;
  onScreen: (active: boolean) => void;
};

/** Kept outside React, so the drawing survives a tier change or lost graphics. */
const drawing = new Drawing();

installToneCurve();

// React Three Fiber still uses a clock that three now calls old. Nothing we can
// change, so keep that one notice out of the visitor's console.
THREE.setConsoleFunction((type, message, ...rest) => {
  if (typeof message === "string" && message.includes("THREE.Clock")) return;
  // Said when a context that is already lost is being cleared away.
  if (typeof message === "string" && message.includes("WEBGL_lose_context")) return;
  console[type](message, ...rest);
});

export default function Stage(props: StageProps) {
  const { tier } = props;
  const settings = tierSettings[tier];
  const [advance, setAdvance] = useState<((time: number) => void) | null>(null);
  const input = useMemo<Input>(
    () => ({
      progress: 0,
      time: 0,
      pointer: { x: 0, y: 0, movedAt: -10, inside: false, pressed: false },
      touch: window.matchMedia("(hover: none), (pointer: coarse)").matches,
      touchDrawing: false,
      trail: [],
      quiet: new THREE.Vector4(2, 2, 3, 3),
      settled: false,
      wordsTop: 0,
      headerBottom: 77,
    }),
    [],
  );

  return (
    <>
      <Canvas
        frameloop="never"
        dpr={[1, settings.pixelRatio]}
        shadows={{ type: THREE.PCFShadowMap }}
        gl={{
          // Fixed at birth, so it must also suit the tiers we may drop to.
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.CustomToneMapping,
          alpha: false,
        }}
        onCreated={(state) => {
          state.gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
          setAdvance(() => (time: number) => state.advance(time, true));
        }}
        fallback={null}
      >
        <Picture {...props} input={input} />
        {tier === "high" ? (
          <Suspense fallback={null}>
            <Effects />
          </Suspense>
        ) : null}
      </Canvas>
      {advance ? <Conductor {...props} input={input} advance={advance} /> : null}
    </>
  );
}

/** Counts the work of the frame just drawn. Development only. */
function measure(gl: THREE.WebGLRenderer) {
  const { render, memory } = gl.info;
  gl.info.autoReset = false;
  frameStats.calls = render.calls;
  frameStats.triangles = render.triangles;
  frameStats.textures = memory.textures;
  frameStats.geometries = memory.geometries;
  gl.info.reset();
}

/** Builds the world inside the canvas and moves it on one frame at a time. */
function Picture({
  tier,
  input,
  controls,
  onReady,
  onFail,
  onDrawn,
}: StageProps & { input: Input }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const size = useThree((state) => state.size);
  const set = useThree((state) => state.set);
  const [world, setWorld] = useState<World | null>(null);
  const frames = useRef(0);
  const firstTier = useRef(tier);
  const hadDrawn = useRef(false);

  useEffect(() => {
    let made: World | null = null;
    let cancelled = false;
    (async () => {
      // The logo stamp is a shape, but later scenes paint lettering.
      await document.fonts.ready;
      if (cancelled) return;
      made = new World(gl, scene, firstTier.current, drawing);
      made.resize(gl.domElement.clientWidth, gl.domElement.clientHeight, input.wordsTop);
      made.update(input, 0);
      // Build the shaders before anyone sees the scene, so it starts smoothly.
      await gl.compileAsync(made.scene, made.camera);
      if (cancelled) return;
      set({ camera: made.camera });
      setWorld(made);
    })().catch(() => {
      if (!cancelled) onFail();
    });
    return () => {
      cancelled = true;
      made?.dispose();
    };
  }, [gl, scene, input, set, onFail]);

  // A lower tier changes the running picture in place. Nothing is rebuilt.
  useEffect(() => {
    firstTier.current = tier;
    world?.setTier(tier);
  }, [world, tier]);


  useEffect(() => {
    const page = controls.current;
    page.clear = () => world?.clearDrawing();
    return () => {
      page.clear = () => {};
    };
  }, [world, controls]);

  useFrame((_, delta) => {
    if (!world) return;
    if (process.env.NODE_ENV !== "production") {
      measure(gl);
      debugLink.world = world;
    }
    input.touchDrawing = controls.current.drawing;
    // Does nothing unless the screen, the headline or the tier has changed.
    world.resize(size.width, size.height, input.wordsTop);
    world.update(input, Math.min(delta, 0.1));
    if (!drawing.isEmpty !== hadDrawn.current) {
      hadDrawn.current = !drawing.isEmpty;
      onDrawn(hadDrawn.current);
    }
    // Two full frames on screen before the still picture steps aside.
    if (++frames.current === 3) onReady();
  }, -1);

  return null;
}

/**
 * Keeps time. One ticker moves the smooth scroll, the timeline and the picture,
 * and it rests whenever the picture cannot be seen.
 */
function Conductor({
  tier,
  section,
  quiet,
  controls,
  input,
  advance,
  onSlow,
  onLost,
  onScreen,
}: StageProps & { input: Input; advance: (time: number) => void }) {
  const [debug] = useState(() => new URLSearchParams(window.location.search).has("debug"));
  const held = useRef<number | null>(null);
  const tierNow = useRef(tier);
  useEffect(() => {
    tierNow.current = tier;
  }, [tier]);

  useEffect(() => {
    const element = section.current;
    const stage = element?.querySelector<HTMLElement>(".opening-stage");
    const canvas = stage?.querySelector("canvas");
    if (!element || !stage || !canvas) return;

    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const lenis = new Lenis({ lerp: 0.12 });
    lenis.on("scroll", ScrollTrigger.update);
    const smooth = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(smooth);
    gsap.ticker.lagSmoothing(0);

    let onScreen_ = true;
    const readProgress = () => {
      const box = element.getBoundingClientRect();
      const length = box.height - window.innerHeight;
      const along = length > 0 ? THREE.MathUtils.clamp(-box.top / length, 0, 1) : 0;
      input.progress = along * builtTo;
      onScreen_ = box.bottom > 0 && box.top < window.innerHeight;
      onScreen(box.bottom > window.innerHeight * 0.5);
    };
    const trigger = ScrollTrigger.create({
      trigger: element,
      start: "top top",
      end: "bottom top",
      onUpdate: readProgress,
      onRefresh: readProgress,
      onToggle: readProgress,
    });

    const placeQuiet = () => {
      const box = quiet.current?.getBoundingClientRect();
      const area = canvas.getBoundingClientRect();
      if (!box || area.width === 0) return;
      const x = (value: number) => ((value - area.left) / area.width) * 2 - 1;
      const y = (value: number) => 1 - ((value - area.top) / area.height) * 2;
      input.wordsTop = box.top - area.top;
      input.headerBottom =
        document.querySelector("header")?.offsetHeight ?? input.headerBottom;
      input.quiet.set(
        x(box.left) - 0.02,
        y(box.bottom) - 0.02,
        x(box.right) + 0.02,
        y(box.top) + 0.02,
      );
    };
    const words = new ResizeObserver(() => {
      placeQuiet();
      ScrollTrigger.refresh();
    });
    words.observe(element);
    if (quiet.current) words.observe(quiet.current);

    // ---- The visitor's hand
    const place = (event: PointerEvent) => {
      const area = canvas.getBoundingClientRect();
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
      const { quiet: words } = input;
      const behindWords = x < words.z && y < words.w;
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
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", leave);
    element.addEventListener("pointerleave", leave);

    // ---- Frames
    let last = 0;
    let slow = 0;
    let settling = 0;
    const frame = (time: number) => {
      if (document.hidden || !onScreen_) {
        last = 0;
        return;
      }
      const passed = last === 0 ? 0 : time - last;
      last = time;
      frameStats.ms += (passed * 1000 - frameStats.ms) * 0.1;
      if (held.current === null) input.time += Math.min(passed, 0.1);
      else input.time = held.current;
      input.settled = held.current !== null;
      advance(time);

      // Two seconds of slow frames, and we ask for less. Never for more.
      settling += passed;
      if (settling > 1.5 && passed > 0 && passed < 0.5 && !debug) {
        const slowest = { high: 1 / 45, medium: 1 / 38, low: 1 / 20 }[tierNow.current];
        slow = passed > slowest * 1.08 ? slow + passed : Math.max(0, slow - passed * 2);
        if (slow > 2) {
          // Give the lower tier a moment before judging it.
          slow = 0;
          settling = 0;
          onSlow();
        }
      }
    };
    gsap.ticker.add(frame);

    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    canvas.addEventListener("webglcontextlost", lost);
    readProgress();
    placeQuiet();
    if (process.env.NODE_ENV !== "production") {
      // For the debug panel, for stills, and for comparing frames.
      debugLink.input = input;
      debugLink.held = held;
      const toScreen = (x: number, y: number) => {
        const at = new THREE.Vector3(x, y, 0).project(debugLink.world!.camera);
        const area = canvas.getBoundingClientRect();
        return [((at.x + 1) / 2) * area.width, ((1 - at.y) / 2) * area.height];
      };
      Object.assign(window, { __story: { input, held, drawing, frameStats, toScreen } });
    }

    return () => {
      debugLink.input = null;
      canvas.removeEventListener("webglcontextlost", lost);
      gsap.ticker.remove(frame);
      gsap.ticker.remove(smooth);
      element.removeEventListener("pointermove", trace);
      element.removeEventListener("pointerdown", press);
      element.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", leave);
      words.disconnect();
      trigger.kill();
      lenis.destroy();
    };
  }, [section, quiet, controls, input, advance, onSlow, onLost, onScreen, debug]);

  return null;
}
