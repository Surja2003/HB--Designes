"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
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
import { setHoardingSaver, setLoaded, type StoryView } from "@/components/landing/story-store";
import { followStory } from "@/components/landing/story-scroll";
import { followHand } from "@/components/landing/visitors-hand";
import { builtScenes, builtTo, tierSettings, type Tier } from "@/lib/story";
import { finish, focus } from "./focus";
import { debugLink, frameStats } from "./frame-stats";
import { drawing } from "./drawing";
import { installToneCurve } from "./tone";
import { World, type Input } from "./world";

const Effects = dynamic(() => import("./effects"), { ssr: false });
type StageProps = {
  tier: Tier;
  section: RefObject<HTMLElement | null>;
  controls: RefObject<DrawingControls>;
  onReady: () => void;
  onSlow: (hopeless: boolean) => void;
  onLost: () => void;
  onFail: () => void;
  onDrawn: (drawn: boolean) => void;
  onView: (view: StoryView | null) => void;
};


installToneCurve();

/** 50 frames a second, and a little for uneven clocks. */
const slowest = 1 / 46;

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
      settled: false,
      words: builtScenes.map(() => ({ quiet: new THREE.Vector4(2, 2, 3, 3), top: 0, rect: new THREE.Vector4(2, 2, 3, 3) })),
      headerBottom: 77,
      behindHeader: "dark",
    }),
    [],
  );

  return (
    <>
      <Canvas
        frameloop="never"
        dpr={Math.min(window.devicePixelRatio || 1, settings.pixelRatio)}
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
  const firstTier = useRef(tier);
  const hadDrawn = useRef(false);

  useEffect(() => {
    let made: World | null = null;
    let cancelled = false;
    (async () => {
      // The logo stamp is a shape, but later scenes paint lettering.
      await document.fonts.ready;
      if (cancelled) return;
      setLoaded(0.5);
      made = new World(gl, scene, firstTier.current, drawing);
      setLoaded(0.65);
      made.resize(gl.domElement.clientWidth, gl.domElement.clientHeight, input.words);
      made.update(input, 0);
      // Build the shaders before anyone sees the scene, so it starts smoothly.
      await made.prepare();
      if (cancelled) return;
      setLoaded(0.9);
      set({ camera: made.camera });
      setWorld(made);
    })().catch((error) => {
      console.error("HB Designs: the 3D story could not start, so the still page is shown.", error);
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


  // The page's Save button asks the world for the finished street.
  useEffect(() => {
    if (!world) return;
    setHoardingSaver(() => world.saveHoarding());
    return () => setHoardingSaver(null);
  }, [world]);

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
    world.resize(size.width, size.height, input.words);
    world.update(input, Math.min(delta, 0.1));
    if (!drawing.isEmpty !== hadDrawn.current) {
      hadDrawn.current = !drawing.isEmpty;
      onDrawn(hadDrawn.current);
    }
  }, -1);

  // Hand over only when the graphics chip says a whole frame is finished.
  const waiting = useRef<{ mark: WebGLSync | null; since: number } | null>(null);
  const handedOver = useRef(false);
  // A priority above zero hands the drawing over from React Three Fiber to us.
  useFrame((_, delta) => {
    if (!world) return;
    if (finish.draw) finish.draw(delta);
    else gl.render(scene, world.camera);
    if (handedOver.current) return;
    const context = gl.getContext() as WebGL2RenderingContext;
    const now = performance.now();
    if (!waiting.current) {
      waiting.current = { mark: null, since: now };
      return;
    }
    const { mark, since } = waiting.current;
    // On High, wait for the finishing effects too, but not for ever.
    if (firstTier.current === "high" && !finish.draw && now - since < 3000) return;
    if (!mark) {
      waiting.current.mark = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
      context.flush();
      return;
    }
    const status = context.clientWaitSync(mark, 0, 0);
    if (status === context.TIMEOUT_EXPIRED) return;
    context.deleteSync(mark);
    handedOver.current = true;
    onReady();
  }, 1);

  return null;
}

/**
 * Keeps time. One ticker moves the smooth scroll, the timeline and the picture,
 * and it rests whenever the picture cannot be seen.
 */
function Conductor({
  section,
  controls,
  input,
  advance,
  onSlow,
  onLost,
  onView,
}: StageProps & { input: Input; advance: (time: number) => void }) {
  // A tier asked for in the address, while developing, stays as asked.
  const [forced] = useState(
    () =>
      process.env.NODE_ENV !== "production" &&
      new URLSearchParams(window.location.search).has("tier"),
  );
  const held = useRef<number | null>(null);

  useEffect(() => {
    const element = section.current;
    const stage = element?.querySelector<HTMLElement>(".story-stage");
    const canvas = stage?.querySelector("canvas");
    if (!element || !stage || !canvas) return;

    const story = followStory({
      element,
      picture: canvas,
      words: input.words,
      tone: () => input.behindHeader,
      onView,
      onProgress: (progress) => (input.progress = progress),
    });
    const letGo = followHand(element, canvas, input, controls);

    // ---- Frames
    const { state } = story;
    let last = 0;
    let slow = 0;
    let slowFrames = 0;
    let settling = 0;
    const frame = (time: number) => {
      // Someone may have refreshed far below the story. It must still take over.
      if (document.hidden || (!state.onScreen && element.dataset.story === "on")) {
        last = 0;
        return;
      }
      const passed = last === 0 ? 0 : time - last;
      last = time;
      frameStats.ms += (passed * 1000 - frameStats.ms) * 0.1;
      if (held.current === null) input.time += Math.min(passed, 0.1);
      else input.time = held.current;
      input.settled = held.current !== null;
      input.headerBottom = state.headerBottom;
      const before = input.behindHeader;
      advance(time);
      if (input.behindHeader !== before) story.publish();

      // The story must run at 50 frames a second or better. When it does not,
      // we ask for less, and in the end play it as recorded pictures. A frame
      // of a whole second counts too: that is when help is needed most.
      settling += passed;
      if (settling > 1.2 && passed > 0 && !forced) {
        const isSlow = passed > slowest;
        slow = isSlow ? slow + passed : Math.max(0, slow - passed * 2);
        slowFrames = isSlow ? slowFrames + 1 : Math.max(0, slowFrames - 2);
        if (slow > 0.7 && slowFrames >= 3) {
          // Under 20 a second, one step down will not be enough.
          const hopeless = slow / slowFrames > 1 / 20;
          slow = 0;
          slowFrames = 0;
          // Give the lower tier a moment before judging it.
          settling = 0.5;
          onSlow(hopeless);
        }
      }
    };
    gsap.ticker.add(frame);

    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    canvas.addEventListener("webglcontextlost", lost);
    if (process.env.NODE_ENV !== "production") {
      // For the debug panel, for stills, and for comparing frames.
      debugLink.input = input;
      debugLink.held = held;
      const toScreen = (x: number, y: number) => {
        const at = new THREE.Vector3(x, y, 0).project(debugLink.world!.camera);
        const area = canvas.getBoundingClientRect();
        return [((at.x + 1) / 2) * area.width, ((1 - at.y) / 2) * area.height];
      };
      Object.assign(window, { __story: { input, held, drawing, frameStats, toScreen, builtTo, drop: () => onSlow(false), link: debugLink, finish, lens: focus } });
    }

    return () => {
      debugLink.input = null;
      canvas.removeEventListener("webglcontextlost", lost);
      gsap.ticker.remove(frame);
      letGo();
      story.stop();
    };
  }, [section, controls, input, advance, onSlow, onLost, onView, forced]);

  return null;
}
