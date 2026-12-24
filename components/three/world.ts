import * as THREE from "three";
import type { Tier } from "@/lib/story";
import { tierSettings } from "@/lib/story";
import { CastShadow, castPoints } from "./cast-shadow";
import { Pencil, pencilHalfWidth, pencilLength, spinePoint } from "./pencil";
import { SlateSheet } from "./slate-sheet";
import { Drawing, StrokeTexture } from "./strokes";
import { panelEnvironment } from "./studio-light";
import { paperTexture } from "./textures";
import { buildTimeline, startingValues } from "./timeline";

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
  /** The headline's box on the canvas, from -1 to 1: left, bottom, right, top. */
  quiet: THREE.Vector4;
  /** How far down the canvas the headline starts, in pixels. */
  wordsTop: number;
  /** Where the page's header ends, in pixels. The pencil stays below it. */
  headerBottom: number;
  /** Skip the springs and go straight to the resting place. For stills. */
  settled: boolean;
};

const up = new THREE.Vector3(0, 1, 0);
const { clamp, lerp } = THREE.MathUtils;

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

/**
 * The whole picture. `update` works everything out from progress, time and the
 * visitor's drawing. It keeps no memory of which scenes came before.
 */
export class World {
  readonly camera = new THREE.PerspectiveCamera(19, 1, 1, 120);
  readonly drawing: Drawing;

  private readonly values = startingValues();
  private readonly timeline = buildTimeline(this.values);
  private readonly pencil: Pencil;
  private readonly sheet: SlateSheet;
  private readonly paper: THREE.Texture;
  private readonly strokes = new StrokeTexture();
  private readonly environment: THREE.WebGLRenderTarget;
  private readonly cast = new CastShadow();
  private readonly key = new THREE.SpotLight("#EEF2F8", 1, 0, 0.72, 1, 0);

  private readonly tip = new Spring();
  private readonly lean = new Spring();
  private readonly gaze = new Spring();
  private framedFor = "";
  private distance = 30;
  private started = false;
  private hasDrawnHere = false;
  private readonly lastMark = new THREE.Vector2();
  private lastAt = 0;
  private pace = 0;
  private canvasHeight = 1;
  /** Where the pencil swings to when it has to duck under the header. */
  private readonly aside = new THREE.Vector3(0.78, -0.5, 0.38).normalize();
  private readonly trial = new THREE.Vector3();
  /** Keeps a line equally thick on screen when the view is wider. */
  private lineScale = 1;
  private wipe = 0;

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

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    /** The canvas's own scene. The effects pass looks for this one. */
    readonly scene: THREE.Scene,
    tier: Tier,
    drawing: Drawing,
  ) {
    this.drawing = drawing;
    const settings = tierSettings[tier];
    this.environment = panelEnvironment(renderer, "#20252B", [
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
    this.scene.environment = this.environment.texture;
    this.scene.background = new THREE.Color("#24282D");

    this.paper = paperTexture(settings.texture);
    this.sheet = new SlateSheet(this.paper, this.cast);
    this.sheet.uniforms.uStrokes.value = this.strokes.target.texture;
    this.sheet.uniforms.uArea.value = this.strokes.area;
    this.scene.add(this.sheet.mesh);

    this.pencil = new Pencil(settings);
    this.scene.add(this.pencil.group);

    // The only light that casts a shadow: cool, from the upper left, so the
    // shadow lies beside the pencil and away from the headline.
    this.key.position.set(-8.6, 7.4, 13);
    this.key.target.position.set(0.4, 0.1, 0);
    this.key.shadow.camera.near = 6;
    this.key.shadow.camera.far = 40;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.scene.add(this.key, this.key.target);
    this.setTier(tier);
  }

  private strokeSize = 1024;

  /** Applies what a tier may spend. Safe to call while running. */
  setTier(tier: Tier) {
    const { shadowMap, strokeMap } = tierSettings[tier];
    this.strokeSize = strokeMap;
    const { shadow } = this.key;
    this.key.castShadow = shadowMap > 0;
    if (shadowMap > 0 && shadow.mapSize.x !== shadowMap) {
      shadow.map?.dispose();
      shadow.map = null;
      shadow.mapSize.set(shadowMap, shadowMap);
      shadow.radius = shadowMap / 150;
    }
  }

  /** Frames the pencil: to the right on wide screens, in the top half on tall. */
  resize(width: number, height: number, wordsTop: number) {
    const key = `${width} ${height} ${Math.round(wordsTop)} ${this.strokeSize}`;
    if (key === this.framedFor || width === 0 || height === 0) return;
    this.framedFor = key;
    this.canvasHeight = height;
    const aspect = width / height;
    const tall = clamp((1.15 - aspect) / 0.45, 0, 1);
    // On a phone the pencil gets whatever is left between the links at the top
    // and the headline, so a short screen shows it smaller, not cut off.
    const roomTop = 146;
    const room = Math.max(120, wordsTop - 6 - roomTop);
    const viewHeight = lerp(10.8, Math.max(8 / aspect, (7.5 * height) / room), tall);
    this.camera.aspect = aspect;
    this.lineScale = clamp((viewHeight / height) * 74, 0.8, 1.7);
    this.distance = viewHeight / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
    const right = lerp(0.175, 0.05, tall);
    const above = lerp(0.01, 0.5 - (roomTop + room / 2) / height, tall);
    this.camera.setViewOffset(width, height, -right * width, above * height, width, height);

    // Work out how much of the sheet can be seen, and give the drawing that.
    this.placeCamera(1, 0, 0);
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
    const scale = Math.min(
      (this.renderer.getPixelRatio() * Math.max(width, height)),
      this.strokeSize,
    ) / Math.max(far - left, top - bottom);
    this.strokes.resize(
      Math.max(4, Math.round((far - left) * scale)),
      Math.max(4, Math.round((top - bottom) * scale)),
      new THREE.Vector4(left, bottom, far - left, top - bottom),
    );
  }

  private placeCamera(dolly: number, gazeX: number, gazeY: number) {
    const d = this.distance * dolly;
    this.camera.position.set(Math.sin(gazeX) * d, Math.sin(gazeY) * d, Math.cos(gazeX) * Math.cos(gazeY) * d);
    this.camera.up.copy(up);
    this.camera.lookAt(0, 0, 0.6);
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

  /** `dt` only drives the springs, which settle to the same place every time. */
  update(input: Input, dt: number) {
    const { values } = this;
    this.timeline.time(input.progress);
    const { time, pointer } = input;

    // Heavily smoothed parallax, up to 1.5 degrees. None on touch.
    const most = (1.5 * Math.PI) / 180;
    const follow = pointer.inside && !input.touch ? 1 : 0;
    this.gazeGoal.set(pointer.x * most * follow, pointer.y * most * 0.7 * follow, 0);
    if (!this.started || input.settled) this.gaze.jump(this.gazeGoal);
    else this.gaze.run(this.gazeGoal, 2.4, dt);
    this.placeCamera(values.dolly, this.gaze.value.x, this.gaze.value.y);

    this.record(input);

    // At rest the pencil hangs with its middle over the centre of the ripples.
    const breathe = values.sway;
    const swing = Math.sin(time * 0.55) * 0.035 * breathe;
    const nod = Math.sin(time * 0.41 + 1.3) * 0.02 * breathe;
    const lookX = pointer.x * 0.16 * follow * breathe;
    const lookY = pointer.y * 0.12 * follow * breathe;
    const { ready } = values;
    this.leanGoal
      .set(
        lerp(0.38, 0.32, ready) + swing + lookX,
        lerp(0.87, 0.78, ready) + nod * 0.4 + lookY,
        lerp(0.24, 0.46, ready) + nod,
      )
      .normalize();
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
    this.cast.from(this.key.position, this.key.target.position);

    const { uniforms } = this.sheet;
    uniforms.uTime.value = time;
    uniforms.uRipple.value = values.ripple;
    uniforms.uGlow.value = values.glow;
    uniforms.uQuiet.value.copy(input.quiet);
    this.key.intensity = values.key * 2.9;

    if (this.wipe > 0) {
      this.wipe = Math.max(0, this.wipe - dt * 3.2);
      uniforms.uInk.value = this.wipe;
      if (this.wipe === 0) {
        this.drawing.clear();
        uniforms.uInk.value = 1;
      }
    }
    this.strokes.update(this.renderer, this.drawing);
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
    const { canvasHeight } = this;
    const line = 1 - ((input.headerBottom + 6) / canvasHeight) * 2;
    const clear = (share: number) => {
      this.trial.copy(lean).normalize().lerp(this.aside, share).normalize();
      this.orient(this.trial);
      for (let i = 1; i <= 4; i++) {
        const s = (pencilLength * i) / 4;
        spinePoint(s, this.spot).applyQuaternion(this.turn).add(tip);
        this.spot.y += pencilHalfWidth(s) * 1.05;
        this.spot.project(this.camera);
        if (this.spot.y > line && Math.abs(this.spot.x) < 1.08) return false;
      }
      return true;
    };
    if (clear(0)) return;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 9; i++) {
      const middle = (low + high) / 2;
      if (clear(middle)) high = middle;
      else low = middle;
    }
    lean.normalize().lerp(this.aside, high).normalize();
  }

  /** Points the pencil along `lean`, with its stripes facing the camera. */
  private orient(lean: THREE.Vector3) {
    this.y.copy(lean).normalize();
    this.z.set(0, 0, 1).addScaledVector(this.y, -this.y.z).normalize();
    this.x.crossVectors(this.y, this.z);
    this.basis.makeBasis(this.x, this.y, this.z);
    this.turn.setFromRotationMatrix(this.basis);
  }

  dispose() {
    this.timeline.kill();
    this.pencil.dispose();
    this.sheet.dispose();
    this.paper.dispose();
    this.strokes.dispose();
    this.environment.dispose();
    this.key.dispose();
    this.scene.environment = null;
    this.scene.background = null;
    this.scene.remove(this.sheet.mesh, this.pencil.group, this.key, this.key.target);
  }
}
