import * as THREE from "three";
import type { Tier, TierSettings } from "@/lib/story";
import { sceneRanges, tierSettings, wordsSeen } from "@/lib/story";
import { CastShadow, castPoints } from "./cast-shadow";
import { Pencil, pencilHalfWidth, pencilLength, spinePoint } from "./pencil";
import { focus as lens } from "./focus";
import { LinePath, potCentre, ringRadius, type LineState } from "./line-path";
import { StudioLight, aim } from "./light-rig";
import { toStory } from "./street/street";
import { logo } from "@/content/logo";
import type { Scenery, Shoot, Tone } from "./scenery";
import { EndSet } from "./end-set";
import { EventSet } from "./event-set";
import { MediaSet } from "./media-set";
import { PrintSet } from "./print-set";
import { ScreenSet } from "./screen-set";
import { StreetSet } from "./street/set";
import { PaperFlood } from "./paper-flood";
import { Pot } from "./pot";
import { potRadius } from "./pot-shape";
import { SlateSheet } from "./slate-sheet";
import { StoryLine } from "./story-line";
import { Drawing, StrokeTexture } from "./strokes";
import { LightMix, panelEnvironment } from "./studio-light";
import { paperTexture } from "./textures";
import { buildTimeline, startingValues } from "./timeline";
import { follow, type Track } from "./track";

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

export type WordsBox = {
  /** Left, bottom, right and top, from -1 to 1. Nothing may pass behind it. */
  quiet: THREE.Vector4;
  /** How far down the canvas it starts, in pixels. */
  top: number;
  /** The headline's own box, left, bottom, right and top, from -1 to 1. */
  rect: THREE.Vector4;
};

/** What the page tells the picture on each frame. */
export type Input = {
  progress: number;
  time: number;
  /** Pointer position on the canvas, from -1 to 1. */
  pointer: { x: number; y: number; movedAt: number; inside: boolean; pressed: boolean };
  /** A finger or mouse may leave marks right now. */
  touch: boolean;
  touchDrawing: boolean;
  /**
   * Every place the hand has been since the last frame, straight from the
   * browser's pointer events. The line is made from these, never from the
   * pencil, so it is exact and unbroken however slow the frames are.
   */
  trail: TrailPoint[];
  /** The headline of each scene, on the canvas. */
  words: WordsBox[];
  /** Written by the picture: what lies behind the page's header just now. */
  behindHeader: Tone;
  /** Where the page's header ends, in pixels. The pencil stays below it. */
  headerBottom: number;
  /** Skip the springs and go straight to the resting place. For stills. */
  settled: boolean;
};

type Frame = { distance: number; right: number; above: number };

const up = new THREE.Vector3(0, 1, 0);
const { clamp, lerp, smoothstep, degToRad } = THREE.MathUtils;

/** How far the white paper reaches when it has covered everything in view. */
const floodReach = 95;
const wheelHeight = 0.22;

/**
 * Scene 2's camera, along the share of the scene. It drops to the paper, runs
 * beside the pencil's tip, and pulls back to take in the pot. What it looks at
 * is a second set of tracks, so it can lead and lag like a real operator.
 */
const camera2 = {
  /** Degrees above the paper. 90 looks straight down on it. */
  height: [[0, 90], [0.09, 82], [0.32, 34], [0.5, 23], [0.74, 13.5], [1, 14]],
  /** Distance, from 0 (as scene 1 ends) to 1 (all of the pot), and beyond. */
  back: [[0, 0], [0.1, 0.08], [0.32, 1.25], [0.46, 1.28], [0.72, 1.02], [1, 1]],
  /** Degrees round to the side. */
  side: [[0, 0], [0.3, -9], [0.56, 5], [0.86, 0], [1, 0]],
  /** How closely the camera watches the tip. */
  tip: [[0.03, 0], [0.2, 0.9], [0.4, 0.85], [0.58, 0]],
  /** Turning towards the pot. */
  pot: [[0.28, 0], [0.56, 1]],
  /** Strength of the shallow focus, on the High tier. */
  blur: [[0.18, 0], [0.32, 2.6], [0.56, 2.2], [0.78, 1.1], [1, 1]],
  /** How high on the pot it looks. */
  lift: [[0.3, 0.3], [0.52, 0.55], [0.76, 1.66], [1, 1.66]],
} satisfies Record<string, Track>;

/** A value on a critically damped spring: quick to arrive, never overshoots. */
class Spring {
  readonly value = new THREE.Vector3();
  readonly speed = new THREE.Vector3();
  private readonly push = new THREE.Vector3();

  step(target: THREE.Vector3, stiffness: number, dt: number) {
    this.push
      .subVectors(target, this.value)
      .multiplyScalar(stiffness * stiffness)
      .addScaledVector(this.speed, -2 * stiffness);
    this.speed.addScaledVector(this.push, dt);
    this.value.addScaledVector(this.speed, dt);
  }

  /** Runs in small steps, so slow frames behave like fast ones. */
  run(target: THREE.Vector3, stiffness: number, dt: number) {
    const steps = Math.max(1, Math.min(16, Math.ceil(dt / 0.006)));
    for (let i = 0; i < steps; i++) this.step(target, stiffness, dt / steps);
  }

  jump(target: THREE.Vector3) {
    this.value.copy(target);
    this.speed.set(0, 0, 0);
  }
}

/** The long lens of the first scenes, in degrees. */
const deskLens = 19;

/**
 * The whole picture. `update` works everything out from progress, time and the
 * visitor's drawing. It keeps no memory of which scenes came before.
 */
export class World {
  readonly camera = new THREE.PerspectiveCamera(deskLens, 1, 1, 260);
  readonly drawing: Drawing;

  private readonly values = startingValues();
  private readonly timeline = buildTimeline(this.values);
  private readonly pencil: Pencil;
  private readonly sheet: SlateSheet;
  private readonly paper: THREE.Texture;
  private readonly strokes = new StrokeTexture();
  private readonly light: LightMix;
  private readonly flood: PaperFlood;
  private readonly pot: Pot;
  private readonly path: LinePath;
  private readonly line: StoryLine;
  private readonly lineState: LineState = {
    drawn: 0, top: 0, done: 0, simple: 0, flat: 0, wheel: 0,
  };
  private readonly dark = new THREE.Color("#24282D");
  private readonly pale = new THREE.Color("#F6F3EC");
  private readonly backdrop = new THREE.Color();
  private readonly noon = new THREE.Color("#FFFFFF");
  private readonly warm = new THREE.Color("#FFF5E8");
  private readonly cast = new CastShadow();
  private readonly key = new THREE.SpotLight("#EEF2F8", 1, 0, 0.72, 1, 0);

  private readonly tip = new Spring();
  private readonly lean = new Spring();
  private readonly gaze = new Spring();
  private framedFor = "";
  /** How each scene is framed: camera distance, and where its subject sits. */
  private readonly frames: readonly [Frame, Frame] = [
    { distance: 30, right: 0, above: 0 },
    { distance: 20, right: 0, above: 0 },
  ];
  private readonly size = { width: 1, height: 1 };
  private shifted = "";
  private started = false;
  private shadows = true;
  /** The pencil could not get out of the header's way. */
  private crowded = false;
  private hasDrawnHere = false;
  private readonly lastMark = new THREE.Vector2();
  private lastAt = 0;
  private pace = 0;
  /** Where the pencil swings to when it has to duck under the header. */
  private readonly aside = new THREE.Vector3();
  private readonly low = new THREE.Vector3(0.6, -0.79, 0.1);
  private readonly trial = new THREE.Vector3();
  private readonly swing = new THREE.Vector3();
  /** Keeps a line equally thick on screen when the view is wider. */
  private lineScale = 1;
  private wipe = 0;

  /** Everything that belongs to scenes 1 and 2 alone. */
  private readonly desk = new THREE.Group();
  private sets: Scenery[] = [
    new PrintSet(),
    new StreetSet(),
    new MediaSet(),
    new EventSet(),
    new ScreenSet(),
    new EndSet(),
  ];
  private readonly rig: StudioLight;
  private settings: TierSettings;
  /** The last frame belonged to another set. */
  private away = false;
  private lastInput!: Input;

  private readonly ray = new THREE.Raycaster();
  private readonly page = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly spot = new THREE.Vector3();
  private readonly tipGoal = new THREE.Vector3();
  private readonly leanGoal = new THREE.Vector3();
  private readonly gazeGoal = new THREE.Vector3();
  private readonly x = new THREE.Vector3();
  private readonly y = new THREE.Vector3();
  private readonly z = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();
  private readonly turn = new THREE.Quaternion();
  private readonly middle = new THREE.Vector3();
  private readonly focus = new THREE.Vector3();
  /** Where the end of the line is, and which way its surface faces. */
  private readonly penPoint = new THREE.Vector3();
  private readonly penOut = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly keyFrom = new THREE.Vector3();

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    /** The canvas's own scene. The effects pass looks for this one. */
    readonly scene: THREE.Scene,
    tier: Tier,
    drawing: Drawing,
  ) {
    this.drawing = drawing;
    const settings = tierSettings[tier];
    this.settings = settings;
    const dawn = panelEnvironment(renderer, new THREE.Color("#20252B"), [
      // Behind the right shoulder: the cool rim light down the pencil's edge.
      { position: [5.6, -2.4, -8], size: [1.5, 22], colour: "#CFE2FF", power: 1.5, roll: -0.4 },
      // A narrow strip beside it. It draws one thin line along the lacquer.
      { position: [7.3, -3.1, 6.2], size: [0.6, 20], colour: "#EDF4FF", power: 11, roll: -0.4 },
      // Its faint echo on the far side.
      { position: [-6.9, 2.9, 6.7], size: [0.6, 18], colour: "#B9CEEC", power: 1.4, roll: -0.4 },
      // A dim sky in front, so the shadow side is never empty.
      { position: [-3, 10, 9], size: [15, 7], colour: "#AFC0D8", power: 0.7 },
      // A small warm card low down, for the wood.
      { position: [-7, -7, 6], size: [5, 5], colour: "#F0C592", power: 1.3 },
    ]);
    // First light: a pale room, a warm window low on the left, cool sky above.
    const morning = panelEnvironment(renderer, new THREE.Color(0.68, 0.685, 0.7), [
      { position: [-11, -5, 5], size: [9, 9], colour: "#FFE3BF", power: 2.3 },
      { position: [3, 3, 12], size: [16, 14], colour: "#E9F0FA", power: 1.15 },
      { position: [11, -4, 4], size: [2.4, 9], colour: "#FFFFFF", power: 0.9 },
      { position: [0, 0, -9], size: [30, 30], colour: "#F6F1E8", power: 0.72 },
    ]);
    this.light = new LightMix([dawn, morning]);
    this.scene.environment = this.light.target.texture;
    this.scene.background = this.backdrop;

    this.paper = paperTexture(settings.texture);
    this.flood = new PaperFlood(this.paper, this.cast, settings.detail);
    this.sheet = new SlateSheet(this.paper, this.cast, this.flood);
    this.sheet.uniforms.uStrokes.value = this.strokes.target.texture;
    this.sheet.uniforms.uArea.value = this.strokes.area;
    this.desk.add(this.sheet.mesh);

    this.pencil = new Pencil(settings);
    this.scene.add(this.pencil.group);

    this.pot = new Pot(this.paper, this.cast, settings.detail);
    this.path = new LinePath(this.touchdown());
    this.flood.uniforms.uFrom.value.copy(this.touchdown());
    this.line = new StoryLine(this.path, this.paper, settings.detail);
    this.desk.add(this.flood.mesh, this.pot.group, this.line.mesh);
    this.scene.add(this.desk, ...this.sets.map((set) => set.group));

    // The only light that casts a shadow: cool, from the upper left, so the
    // shadow lies beside the pencil and away from the headline.
    this.key.position.set(-8.6, 7.4, 13);
    this.key.target.position.set(0.4, 0.1, 0);
    this.key.shadow.camera.near = 6;
    this.key.shadow.camera.far = 40;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.scene.add(this.key, this.key.target);
    this.rig = new StudioLight(renderer, scene, this.key, this.light, true);
    this.setTier(tier);
  }

  private strokeSize = 1024;

  /** Applies what a tier may spend. Safe to call while running. */
  setTier(tier: Tier) {
    const { shadowMap, strokeMap } = tierSettings[tier];
    this.strokeSize = strokeMap;
    const { shadow } = this.key;
    // Whether the light casts at all is settled at the start. Changing it later
    // would rebuild every shader and freeze the page, so a drop to Low only
    // fades the shadow out and stops redrawing it.
    if (!this.started) this.key.castShadow = shadowMap > 0;
    this.shadows = shadowMap > 0;
    this.rig.shadows = this.shadows;
    if (shadowMap > 0 && shadow.mapSize.x !== shadowMap) {
      shadow.map?.dispose();
      shadow.map = null;
      shadow.mapSize.set(shadowMap, shadowMap);
      shadow.radius = shadowMap / 150;
    }
  }

  /** Where scene 1 leaves the tip, and so where the paper and the line begin. */
  private touchdown(): THREE.Vector2 {
    this.restingLean(1, this.leanGoal);
    this.orient(this.leanGoal);
    spinePoint(pencilLength * 0.52, this.middle).applyQuaternion(this.turn);
    return new THREE.Vector2(-this.middle.x, -this.middle.y);
  }

  private restingLean(ready: number, target: THREE.Vector3) {
    return target
      .set(lerp(0.38, 0.32, ready), lerp(0.87, 0.78, ready), lerp(0.24, 0.46, ready))
      .normalize();
  }

  /**
   * Frames each scene: its subject to the right on wide screens, and in the top
   * half on tall ones, in whatever room the headline leaves.
   */
  resize(width: number, height: number, words: readonly WordsBox[]) {
    const tops = words.map(({ top }) => Math.round(top));
    const key = `${width} ${height} ${tops.join(" ")} ${this.strokeSize}`;
    if (key === this.framedFor || width === 0 || height === 0) return;
    this.framedFor = key;
    this.size.width = width;
    this.size.height = height;
    this.useDeskLens();
    const aspect = width / height;
    const tall = clamp((1.15 - aspect) / 0.45, 0, 1);

    const roomTop = 104;
    const fit = (index: 0 | 1, wide: number, across: number, high: number) => {
      const frame = this.frames[index];
      const room = Math.max(120, (words[index]?.top ?? height * 0.6) - 6 - roomTop);
      const view = lerp(wide, Math.max(across / aspect, (high * height) / room), tall);
      frame.distance = view / 2 / Math.tan(degToRad(deskLens) / 2);
      frame.right = lerp(index === 0 ? 0.175 : 0.205, index === 0 ? 0.05 : 0, tall);
      frame.above = lerp(0.01, 0.5 - (roomTop + room / 2) / height, tall);
      return view;
    };
    const view = fit(0, 10.8, 8, 7.5);
    // On a short screen the pot steps back, so the pencil at its lip stays
    // below the page's header.
    fit(1, Math.max(6.1, 2.55 / Math.max(0.2, 0.49 - 87 / height)), 4.5, 4.7);
    this.lineScale = clamp((view / height) * 74, 0.8, 1.7);

    // Work out how much of the sheet can be seen, and give the drawing that.
    this.shiftView(0);
    this.camera.position.set(0, 0, this.frames[0].distance);
    this.camera.up.copy(up);
    this.camera.lookAt(0, 0, 0.6);
    this.camera.updateMatrixWorld();
    let left = Infinity;
    let bottom = Infinity;
    let far = -Infinity;
    let top = -Infinity;
    for (const [nx, ny] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      if (!this.onPage(nx, ny, this.spot)) continue;
      left = Math.min(left, this.spot.x);
      far = Math.max(far, this.spot.x);
      bottom = Math.min(bottom, this.spot.y);
      top = Math.max(top, this.spot.y);
    }
    const scale =
      Math.min(this.renderer.getPixelRatio() * Math.max(width, height), this.strokeSize) /
      Math.max(far - left, top - bottom);
    this.strokes.resize(
      Math.max(4, Math.round((far - left) * scale)),
      Math.max(4, Math.round((top - bottom) * scale)),
      new THREE.Vector4(left, bottom, far - left, top - bottom),
    );
  }

  /** The other scenes leave their own lens on the camera. */
  private useDeskLens() {
    this.camera.fov = deskLens;
    this.camera.aspect = this.size.width / this.size.height;
    this.shifted = "";
  }

  /** Slides the picture so the subject clears the headline of the scene. */
  private shiftView(framing: number) {
    const [a, b] = this.frames;
    const { width, height } = this.size;
    const key = framing.toFixed(4);
    if (key === this.shifted) return;
    this.shifted = key;
    this.camera.setViewOffset(
      width,
      height,
      -lerp(a.right, b.right, framing) * width,
      lerp(a.above, b.above, framing) * height,
      width,
      height,
    );
  }

  private placeCamera(share: number, dolly: number, gaze: THREE.Vector3) {
    const [near, far] = this.frames;
    const start = near.distance * dolly - 0.6;
    const back = follow(camera2.back, share);
    // Beyond 1 it comes closer again, to run beside the tip.
    const distance = back <= 1 ? lerp(start, far.distance, back) : far.distance * (2 - back);
    const high = degToRad(follow(camera2.height, share)) + gaze.y;
    const side = degToRad(follow(camera2.side, share));
    const toTip = follow(camera2.tip, share);
    const toPot = follow(camera2.pot, share);

    this.focus.set(0, 0, 0.6 * (1 - smoothstep(share, 0, 0.3)));
    this.spot.set(potCentre.x, potCentre.y, follow(camera2.lift, share));
    this.focus.lerp(this.spot, toPot).lerp(this.penPoint, toTip);

    this.spot.set(
      Math.sin(side) * Math.cos(high) + Math.sin(gaze.x),
      -Math.cos(side) * Math.cos(high),
      Math.sin(high),
    );
    this.camera.position.copy(this.focus).addScaledVector(this.spot.normalize(), distance);
    // Up on the screen is the way the camera itself would climb. This keeps the
    // picture level all the way from looking down to looking across.
    this.camera.up.set(
      -Math.sin(side) * Math.sin(high),
      Math.cos(side) * Math.sin(high),
      Math.cos(high),
    );
    this.camera.lookAt(this.focus);
    this.camera.updateMatrixWorld();
  }

  /** Where a point on the screen lands on the sheet. */
  private onPage(x: number, y: number, target: THREE.Vector3): boolean {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    return this.ray.ray.intersectPlane(this.page, target) !== null;
  }

  clearDrawing() {
    if (!this.drawing.isEmpty) this.wipe = 1;
  }

  /**
   * Gets every scene ready before the first is shown: shaders built, shapes and
   * textures sent to the graphics chip. Nothing then stutters on arrival.
   */
  async prepare() {
    const shoot = this.shoot(this.lastInput);
    for (const set of [...this.sets]) {
      try {
        set.update(shoot, 0.9);
        set.group.visible = true;
      } catch (error) {
        this.drop(set, error);
      }
    }
    this.away = true;
    const { renderer, scene, camera } = this;
    // Parts a scene hides until its moment are built now too.
    const hidden: THREE.Object3D[] = [];
    for (const set of this.sets) {
      set.group.traverse((each) => {
        if (!each.visible) hidden.push(each);
      });
    }
    const things = [...hidden, this.sheet.mesh, this.flood.mesh, this.line.mesh, ...this.pot.group.children];
    const shown = things.map((thing) => thing.visible);
    things.forEach((thing) => (thing.visible = true));
    await renderer.compileAsync(scene, camera);
    // Draw it all once into a corner nobody sees.
    const corner = new THREE.WebGLRenderTarget(16, 16);
    renderer.setRenderTarget(corner);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    corner.dispose();
    things.forEach((thing, i) => (thing.visible = shown[i] ?? true));
    this.update(this.lastInput, 0);
  }

  /** Takes a scene that failed out of the story, and says why in the console. */
  private drop(set: Scenery, error: unknown) {
    console.error(`HB Designs: scene "${set.scene}" could not be drawn and is left out.`, error);
    set.group.visible = false;
    this.sets = this.sets.filter((each) => each !== set);
    try {
      set.dispose();
    } catch {
      // Already broken. Nothing more to free.
    }
    this.scene.remove(set.group);
  }

  /** Which set the story is on. None means the desk. */
  private setAt(progress: number): Scenery | null {
    let found: Scenery | null = null;
    for (const set of this.sets) if (progress > sceneRanges[set.scene][0]) found = set;
    return found;
  }

  private shoot(input: Input): Shoot {
    const { renderer, camera, rig: light, pencil, drawing, values, size } = this;
    return {
      renderer, camera, light, pencil, drawing, values, size, input,
      fibre: this.paper,
      settings: this.settings,
      gaze: this.gaze.value,
    };
  }

  /** `dt` only drives the springs, which settle to the same place every time. */
  update(input: Input, dt: number): void {
    const { values } = this;
    this.lastInput = input;
    this.timeline.time(input.progress);
    const { time, pointer } = input;

    // Heavily smoothed parallax, up to 1.5 degrees. None on touch.
    const most = (1.5 * Math.PI) / 180;
    const heed = pointer.inside && !input.touch ? 1 : 0;
    this.gazeGoal.set(pointer.x * most * heed, pointer.y * most * 0.7 * heed, 0);
    if (!this.started || input.settled) this.gaze.jump(this.gazeGoal);
    else this.gaze.run(this.gazeGoal, 2.4, dt);

    // One set at a time. The desk has the first two scenes.
    const set = this.setAt(input.progress);
    this.desk.visible = set === null;
    for (const each of this.sets) each.group.visible = each === set;
    if (set) {
      const [from, to] = sceneRanges[set.scene];
      input.trail.length = 0;
      try {
        input.behindHeader = set.update(this.shoot(input), clamp((input.progress - from) / (to - from), 0, 1));
        this.away = true;
        return;
      } catch (error) {
        // One broken scene must not take the whole story down with it.
        this.drop(set, error);
        return this.update(input, dt);
      }
    }
    if (this.away) {
      this.away = false;
      this.useDeskLens();
      this.pencil.group.visible = true;
      this.pencil.group.scale.setScalar(1);
      this.scene.environmentIntensity = 1;
      this.started = false;
    }

    const [begins, ends] = sceneRanges.line;
    const share = clamp((input.progress - begins) / (ends - begins), 0, 1);
    this.drawLine();
    this.shiftView(values.framing);
    this.placeCamera(share, values.dolly, this.gaze.value);

    this.record(input);

    // At rest the pencil hangs with its middle over the centre of the ripples.
    const breathe = values.sway;
    const swing = Math.sin(time * 0.55) * 0.035 * breathe;
    const nod = Math.sin(time * 0.41 + 1.3) * 0.02 * breathe;
    const lookX = pointer.x * 0.16 * heed * breathe;
    const lookY = pointer.y * 0.12 * heed * breathe;
    this.restingLean(values.ready, this.leanGoal);
    this.leanGoal.x += swing + lookX;
    this.leanGoal.y += nod * 0.4 + lookY;
    this.leanGoal.z += nod;
    this.leanGoal.normalize();
    spinePoint(pencilLength * 0.52, this.middle);
    this.orient(this.leanGoal);
    this.tipGoal.copy(this.middle).applyQuaternion(this.turn).negate();
    this.tipGoal.z = values.height + Math.sin(time * 0.7) * 0.05 * breathe;

    // Or it follows the visitor's hand, a moment behind the line.
    const idle = time - pointer.movedAt;
    const mayDraw = values.canDraw > 0.5 && this.hasDrawnHere;
    const drawing = mayDraw && (input.touch ? pointer.pressed : pointer.inside && idle < 1.1);
    const waiting = mayDraw && (input.touch ? input.touchDrawing : idle < 4);
    let stiffness = 5.2;
    if (drawing) {
      this.tipGoal.set(this.lastMark.x, this.lastMark.y, 0);
      // It leans into the direction it is travelling.
      const { speed } = this.tip;
      this.leanGoal
        .set(
          0.44 + clamp(speed.x * 0.02, -0.24, 0.24),
          0.66 + clamp(speed.y * 0.02, -0.24, 0.24),
          0.6,
        )
        .normalize();
      stiffness = 30;
    } else if (waiting) {
      // Between strokes it waits just above the last one, out of the way.
      this.tipGoal.set(this.lastMark.x + 0.35, this.lastMark.y + 0.2, 0.4);
      this.leanGoal.set(0.44, 0.64, 0.62).normalize();
    } else {
      this.hasDrawnHere = false;
    }
    this.keepBelowHeader(this.tipGoal, this.leanGoal, input);

    if (!this.started || input.settled) {
      this.tip.jump(this.tipGoal);
      this.lean.jump(this.leanGoal);
      this.started = true;
    } else {
      this.tip.run(this.tipGoal, stiffness, dt);
      this.lean.run(this.leanGoal, drawing ? 10 : 4.6, dt);
      if (this.tip.value.z < 0) this.tip.value.z = 0;
    }
    // From touchdown on, the tip is exactly at the end of the line. No spring.
    if (values.onLine > 0) this.holdToLine(share, values.onLine);
    // Again for where it really is, because the spring may still be on its way.
    this.keepBelowHeader(this.tip.value, this.lean.value, input);

    this.orient(this.lean.value);
    const { group } = this.pencil;
    group.quaternion.copy(this.turn);
    group.position.copy(this.tip.value);
    group.updateMatrixWorld();
    this.pencil.fill = values.fill;

    for (let i = 0; i < castPoints; i++) {
      const s = (i / (castPoints - 1)) ** 1.5 * pencilLength * 0.985;
      spinePoint(s, this.spot).applyMatrix4(group.matrixWorld);
      this.cast.set(0, i, this.spot, pencilHalfWidth(s));
    }
    this.castPot();
    this.setLight();

    lens.blur = follow(camera2.blur, share);
    lens.depth = lerp(5, 9, follow(camera2.pot, share));
    lens.point.copy(this.penPoint);
    lens.corners = lerp(0.3, 0.08, values.day) * (1 - values.plain);
    lens.speck = 1 - values.plain;

    const { uniforms } = this.sheet;
    uniforms.uTime.value = time;
    uniforms.uRipple.value = values.ripple;
    uniforms.uGlow.value = values.glow;
    const [first, second] = input.words;
    if (first) uniforms.uQuiet.value.copy(first.quiet);
    if (second) this.line.uniforms.uQuiet.value.copy(second.quiet);
    this.line.uniforms.uWords.value = wordsSeen("line", input.progress);
    input.behindHeader = this.behindHeader(input);

    if (this.wipe > 0) {
      this.wipe = Math.max(0, this.wipe - dt * 3.2);
      uniforms.uInk.value = this.wipe;
      if (this.wipe === 0) {
        this.drawing.clear();
        uniforms.uInk.value = 1;
      }
    }
    this.strokes.update(this.renderer, this.drawing);
    const { ink } = values;
    this.line.uniforms.uClean.value = ink;
        this.line.update(this.lineState, this.camera, 0.036 * Math.min(1.5, this.lineScale));
  }

  /** Has the white paper reached the page's header, or covered all of it? */
  private behindHeader(input: Input): Input["behindHeader"] {
    const reach = this.flood.uniforms.uReach.value;
    if (reach <= 0) return "dark";
    if (reach > floodReach * 0.9) return this.crowded ? "busy" : "light";
    const { uFrom } = this.flood.uniforms;
    const line = 1 - (input.headerBottom / this.size.height) * 2;
    let touched = 0;
    let covered = 0;
    let looked = 0;
    for (const x of [-1, -0.6, -0.2, 0.2, 0.6, 1]) {
      for (const y of [line, 1]) {
        looked++;
        if (!this.onPage(x, y, this.spot)) continue;
        const away = Math.hypot(this.spot.x - uFrom.value.x, this.spot.y - uFrom.value.y);
        // The edge wanders by about a tenth either way.
        if (away < reach * 1.12) touched++;
        if (away < reach * 0.88) covered++;
      }
    }
    return covered === looked ? "light" : touched > 0 ? "mixed" : "dark";
  }

  /** Works out the line, the wheel and the pot for this moment. */
  private drawLine() {
    const { values, lineState: state, path } = this;
    state.drawn = values.draw > 0 ? path.paced(values.draw) : 0;
    state.top = path.wallTop(state.drawn);
    state.done = values.done;
    state.flat = values.flat;
    state.simple = values.simple;
    // The disc lifts off the paper once its ring is complete, and sinks back as
    // the pot becomes a symbol.
    state.wheel = wheelHeight * smoothstep(state.drawn, 0.43, 0.52) * (1 - 0.8 * values.flat);
    path.at(state.drawn, state, this.penPoint, this.penOut);

    const { uniforms } = this.pot;
    uniforms.uTop.value = state.top;
    uniforms.uDone.value = state.done;
    uniforms.uFlat.value = state.flat;
    uniforms.uSimple.value = state.simple;
    uniforms.uInk.value = values.ink;
    uniforms.uTurn.value = path.turned(state.drawn);
    this.pot.update(state.wheel);

    // It doubles and doubles again, so it always stays ahead of the pencil.
    const reach = (floodReach * (Math.exp(4.6 * values.flood) - 1)) / (Math.exp(4.6) - 1);
    this.flood.uniforms.uReach.value = reach;
    this.flood.uniforms.uPlain.value = values.plain;
    this.flood.mesh.visible = reach > 0.02;
    this.sheet.mesh.visible = reach < floodReach * 0.98;
  }

  /** Puts the tip on the line and leans the pencil the way it is travelling. */
  private holdToLine(share: number, amount: number) {
    const { path, lineState: state } = this;
    const settle = smoothstep(share, 0, 0.2);
    const wall = smoothstep(state.drawn, 0.5, 0.66);
    this.restingLean(1, this.trial);
    this.trial.lerp(this.spot.set(0.72, -0.14, 0.62), settle).lerp(this.spot.set(0.9, -0.3, 0.32), wall);
    if (state.drawn > 0 && state.drawn < 0.46) {
      path.at(Math.min(1, state.drawn + 0.006), state, this.ahead, this.spot);
      this.ahead.sub(this.penPoint).setZ(0);
      if (this.ahead.lengthSq() > 1e-8) {
        this.trial.addScaledVector(this.ahead.normalize(), 0.13 * settle);
      }
    }
    this.trial.normalize();
    this.tip.value.lerp(this.penPoint, amount);
    this.lean.value.lerp(this.trial, amount).normalize();
    if (amount === 1) {
      // Keep the springs here, so scrolling back up starts from the right place.
      this.tip.jump(this.tip.value);
      this.lean.jump(this.lean.value);
    }
  }

  /** The pot and its wheel, as a chain of circles for their shadow. */
  private castPot() {
    const { lineState: state } = this;
    const half = lerp(1, 0.3, state.flat);
    for (let i = 0; i < castPoints; i++) {
      if (i === 0) {
        this.spot.set(potCentre.x, potCentre.y, state.wheel);
        this.cast.set(1, i, this.spot, state.wheel > 0.005 ? ringRadius + 0.05 : 0);
        continue;
      }
      const z = (state.top * (i - 1)) / (castPoints - 2);
      this.spot.set(potCentre.x, potCentre.y, state.wheel + z);
      this.cast.set(1, i, this.spot, state.top > 0.02 ? potRadius(z, state) * half : 0);
    }
  }

  /** Everything the hour changes: one key light, its colour, the room, the sky. */
  private setLight() {
    const { values, key } = this;
    const { day } = values;
    key.target.position.set(0.4, 0.1, 0).lerp(this.focus.setZ(0), day);
    this.keyFrom.set(-9, 7.3, 13).lerp(this.spot.set(-10, -4.2, 6.2), day).normalize();
    key.position.copy(key.target.position).addScaledVector(this.keyFrom, lerp(17.5, 110, day));
    key.penumbra = lerp(1, 0.4, day);
    key.angle = lerp(0.72, 1.02, day);
    key.color.set("#EEF2F8").lerp(this.warm, day).lerp(this.noon, values.plain);
    key.intensity = values.key * lerp(2.9, 2.6, day);
    // The pencil shades itself in scene 1. Later the light is too wide for that.
    const { camera } = key.shadow;
    if (camera.near !== 6) {
      camera.near = 6;
      camera.far = 40;
      camera.updateProjectionMatrix();
    }
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.intensity = this.shadows ? 1 - day : 0;
    key.shadow.autoUpdate = key.shadow.intensity > 0;
    this.cast.from(key.position, key.target.position);
    this.cast.uniforms.uShade.value = lerp(0.52, 0.46, day);
    this.cast.uniforms.uSoft.value = lerp(0.24, 0.17, day);
    this.light.set(this.renderer, day);
    this.backdrop.copy(this.dark).lerp(this.pale, day);
  }

  /** Turns the hand's path into graphite, point for point. */
  private record(input: Input) {
    const { trail } = input;
    if (this.values.canDraw > 0.5) {
      for (const point of trail) {
        if (point.starts) {
          this.drawing.lift();
          this.pace = 0;
          this.lastAt = point.at;
        }
        if (!this.onPage(point.x, point.y, this.spot)) continue;
        const passed = Math.max(1, point.at - this.lastAt) / 1000;
        const moved = Math.hypot(this.spot.x - this.lastMark.x, this.spot.y - this.lastMark.y);
        // Fast lines are lighter, slow ones press harder. Changes come gently.
        const pace = point.starts ? 0 : clamp(moved / passed / (30 * this.lineScale), 0, 1);
        this.pace += (pace - this.pace) * 0.18;
        const pressure = point.weight * lerp(1, 0.72, this.pace);
        this.drawing.add({
          x: this.spot.x,
          y: this.spot.y,
          width: lerp(0.036, 0.07, pressure) * this.lineScale,
          pressure,
        });
        this.lastMark.set(this.spot.x, this.spot.y);
        this.lastAt = point.at;
        this.hasDrawnHere = true;
      }
    }
    trail.length = 0;
  }

  /**
   * Swings the pencil down to the right, as far as it takes, when its far end
   * would cross the page's header. The menu must always be readable.
   */
  private keepBelowHeader(tip: THREE.Vector3, lean: THREE.Vector3, input: Input) {
    this.aside.set(0.78, -0.5, 0.38).lerp(this.low, this.values.day).normalize();
    const line = 1 - ((input.headerBottom + 10) / this.size.height) * 2;
    const clear = (share: number) => {
      this.swing.copy(lean).normalize().lerp(this.aside, share).normalize();
      this.orient(this.swing);
      for (let i = 1; i <= 14; i++) {
        const s = (pencilLength * i) / 14;
        spinePoint(s, this.spot).applyQuaternion(this.turn).add(tip);
        // The upper edge of the pencil, as the camera sees it.
        this.spot.addScaledVector(this.camera.up, pencilHalfWidth(s) * 1.22).project(this.camera);
        // Its body is wide up close, so count it a little beyond the edge too.
        if (this.spot.y > line && Math.abs(this.spot.x) < 1.45) return false;
      }
      return true;
    };
    this.crowded = false;
    if (clear(0)) return;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 9; i++) {
      const middle = (low + high) / 2;
      if (clear(middle)) high = middle;
      else low = middle;
    }
    lean.normalize().lerp(this.aside, high).normalize();
    this.crowded = !clear(high);
  }

  /** Points the pencil along `lean`, with its stripes facing the camera. */
  private orient(lean: THREE.Vector3) {
    this.y.copy(lean).normalize();
    this.z.set(0, 0, 1).addScaledVector(this.y, -this.y.z).normalize();
    this.x.crossVectors(this.y, this.z);
    this.basis.makeBasis(this.x, this.y, this.z);
    this.turn.setFromRotationMatrix(this.basis);
  }

  /**
   * A picture of the finished street with the visitor's drawing on the
   * hoarding, 1080 by 1350 for a phone, with the logo small in one corner.
   * Made here in the browser. Nothing is uploaded.
   */
  async saveHoarding(width = 1080, height = 1350): Promise<Blob | null> {
    const street = this.sets.find((set): set is StreetSet => set instanceof StreetSet);
    const input = this.lastInput;
    if (!street || !input) return null;
    const { renderer, scene } = this;
    const shown = [this.desk, ...this.sets.map((set) => set.group), this.pencil.group].map((thing) => thing.visible);
    const [, holds] = sceneRanges.outdoor;
    // The street as it is at the end of its scene: painted, and the lamps on.
    this.timeline.time(holds - 0.0005);
    this.desk.visible = false;
    for (const set of this.sets) set.group.visible = set === street;
    street.update(this.shoot(input), 1);
    const card = street.postcard;
    let shot: string | null = null;
    if (card) {
      const camera = new THREE.PerspectiveCamera(card.lens, width / height, 1, 260);
      const eye = toStory(card.eye, new THREE.Vector3());
      const look = toStory(card.look, new THREE.Vector3());
      aim(camera, { width, height }, eye, look, card.lens);
      const before = renderer.getSize(new THREE.Vector2());
      const ratio = renderer.getPixelRatio();
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
      // Read straight away, before the browser shows or clears the canvas.
      shot = renderer.domElement.toDataURL("image/png");
      renderer.setPixelRatio(ratio);
      renderer.setSize(before.x, before.y, false);
    }
    this.desk.visible = shown[0] ?? true;
    this.sets.forEach((set, i) => (set.group.visible = shown[i + 1] ?? false));
    this.pencil.group.visible = shown.at(-1) ?? true;
    this.timeline.time(input.progress);
    this.update(input, 0);
    if (!shot) return null;

    const picture = new Image();
    picture.src = shot;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(picture, 0, 0, width, height);
    // The logo, small, on a white card in the bottom right corner.
    const across = width * 0.13;
    const scale = across / logo.viewBox.width;
    const tall = logo.viewBox.height * scale;
    const pad = across * 0.18;
    const x = width - across - pad * 2.6;
    const y = height - tall - pad * 2.6;
    ctx.fillStyle = "rgba(250,250,247,0.94)";
    ctx.fillRect(x - pad, y - pad, across + pad * 2, tall + pad * 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = logo.colours.mark;
    ctx.fill(new Path2D(logo.mark), "evenodd");
    ctx.fillStyle = logo.colours.word;
    ctx.fill(new Path2D(logo.word));
    ctx.restore();
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  dispose() {
    this.timeline.kill();
    this.pencil.dispose();
    this.sheet.dispose();
    this.paper.dispose();
    this.strokes.dispose();
    this.light.dispose();
    this.flood.dispose();
    this.pot.dispose();
    this.line.dispose();
    this.key.dispose();
    this.scene.environment = null;
    this.scene.background = null;
    this.scene.environmentIntensity = 1;
    this.sets.forEach((set) => set.dispose());
    this.scene.remove(this.desk, ...this.sets.map((set) => set.group));
    this.scene.remove(this.pencil.group, this.key, this.key.target);
  }
}
