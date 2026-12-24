import * as THREE from "three";
import type { Tier } from "@/lib/story";
import { tierSettings } from "@/lib/story";
import { Pencil, pencilLength, spinePoint } from "./pencil";
import { SlateSheet } from "./slate-sheet";
import { Drawing, StrokeTexture } from "./strokes";
import { panelEnvironment } from "./studio-light";
import { paperTexture } from "./textures";
import { buildTimeline, startingValues } from "./timeline";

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
   * Where a finger has been since the last frame. The pencil needs a moment to
   * fly in, so it follows this path instead of chasing the finger.
   */
  trail: { x: number; y: number; starts: boolean }[];
  /** The headline's box on the canvas, from -1 to 1: left, bottom, right, top. */
  quiet: THREE.Vector4;
  /** How far down the canvas the headline starts, in pixels. */
  wordsTop: number;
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
  private readonly key = new THREE.SpotLight("#EEF2F8", 1, 0, 0.5, 1, 0);

  private readonly tip = new Spring();
  private readonly lean = new Spring();
  private readonly gaze = new Spring();
  private framedFor = "";
  private distance = 30;
  private started = false;
  private penDown = false;
  private hasTouched = false;
  private readonly rest = new THREE.Vector2();
  private readonly path: { x: number; y: number; starts: boolean }[] = [];
  private readonly aim = new THREE.Vector2();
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
      { position: [5.6, -2.4, -8], size: [1.7, 22], colour: "#CFE2FF", power: 5.5, roll: -0.4 },
      // A narrow strip beside it. It draws one thin line along the lacquer.
      { position: [7.3, -3.1, 6.2], size: [0.55, 20], colour: "#EDF4FF", power: 17, roll: -0.4 },
      // Its faint echo on the far side.
      { position: [-6.9, 2.9, 6.7], size: [0.6, 18], colour: "#B9CEEC", power: 5, roll: -0.4 },
      // A dim sky in front, so the shadow side is never empty.
      { position: [-3, 10, 9], size: [15, 5], colour: "#AFC0D8", power: 1.5 },
      // A small warm card low down, for the wood.
      { position: [-7, -7, 6], size: [5, 5], colour: "#F0C592", power: 1.3 },
    ]);
    this.scene.environment = this.environment.texture;
    this.scene.background = new THREE.Color("#24282D");

    this.paper = paperTexture(settings.texture);
    this.sheet = new SlateSheet(this.paper);
    this.sheet.uniforms.uStrokes.value = this.strokes.target.texture;
    this.sheet.uniforms.uArea.value = this.strokes.area;
    this.scene.add(this.sheet.mesh);

    this.pencil = new Pencil(settings);
    this.scene.add(this.pencil.group);

    // The only light that casts a shadow: low and cool, from the upper right.
    this.key.position.set(9.5, 11.5, 13);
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
    // Without a cast shadow, the soft dark under the pencil does all the work.
    this.sheet.uniforms.uContact.value = shadowMap > 0 ? 0.85 : 1.55;
  }

  /** Frames the pencil: to the right on wide screens, in the top half on tall. */
  resize(width: number, height: number, wordsTop: number) {
    const key = `${width} ${height} ${Math.round(wordsTop)} ${this.strokeSize}`;
    if (key === this.framedFor || width === 0 || height === 0) return;
    this.framedFor = key;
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

    // At rest the pencil hangs with its middle over the centre of the ripples.
    const breathe = values.sway;
    const swing = Math.sin(time * 0.55) * 0.035 * breathe;
    const nod = Math.sin(time * 0.41 + 1.3) * 0.03 * breathe;
    const lookX = pointer.x * 0.16 * follow * breathe;
    const lookY = pointer.y * 0.12 * follow * breathe;
    const { ready } = values;
    this.leanGoal
      .set(
        lerp(0.36, 0.3, ready) + swing + lookX,
        lerp(0.84, 0.72, ready) + nod * 0.4 + lookY,
        lerp(0.3, 0.6, ready) + nod,
      )
      .normalize();
    spinePoint(pencilLength * 0.52, this.middle);
    this.orient(this.leanGoal);
    this.tipGoal.copy(this.middle).applyQuaternion(this.turn).negate();
    this.tipGoal.z = values.height + Math.sin(time * 0.7) * 0.06 * breathe;

    // Or it comes down to the sheet and follows the visitor's hand.
    const mayMark = values.canDraw > 0.5;
    if (mayMark && input.touch) this.followTrail(input, dt);
    else this.path.length = 0;
    input.trail.length = 0;
    const mayDraw = input.touch
      ? mayMark && this.path.length > 0
      : mayMark && pointer.inside && time - pointer.movedAt < 1.1;
    // Between strokes it waits just above the last one, out of the way.
    const waiting =
      !mayDraw &&
      values.canDraw > 0.5 &&
      this.hasTouched &&
      (input.touch ? input.touchDrawing : time - pointer.movedAt < 4);
    let stiffness = 5.2;
    const aimed =
      mayDraw &&
      (input.touch
        ? this.spot.set(this.aim.x, this.aim.y, 0) !== null
        : this.onPage(pointer.x, pointer.y, this.spot));
    if (aimed) {
      const away = Math.hypot(this.spot.x - this.tip.value.x, this.spot.y - this.tip.value.y);
      const { speed } = this.tip;
      // It flies in just above the sheet and touches down once it has caught up.
      // The faster the hand, the further behind still counts as caught up.
      const caughtUp = 0.3 + Math.hypot(speed.x, speed.y) * 0.11;
      const arriving = this.penDown || away < caughtUp ? 0 : clamp(away * 0.4, 0.1, 0.9);
      this.tipGoal.set(this.spot.x, this.spot.y, arriving);
      // It leans into the direction it is travelling.
      this.leanGoal
        .set(
          0.42 + clamp(speed.x * 0.022, -0.26, 0.26),
          0.66 + clamp(speed.y * 0.022, -0.26, 0.26),
          0.62,
        )
        .normalize();
      if (input.touch) stiffness = this.penDown ? 58 : 30;
      else stiffness = this.penDown ? 27 : 19;
    } else {
      this.penDown = false;
      this.drawing.lift();
      if (waiting) {
        this.tipGoal.set(this.rest.x + 0.35, this.rest.y + 0.2, 0.75);
        this.leanGoal.set(0.42, 0.64, 0.64).normalize();
      } else {
        this.hasTouched = false;
      }
    }

    if (!this.started || input.settled) {
      this.tip.jump(this.tipGoal);
      this.lean.jump(this.leanGoal);
      this.gaze.jump(this.gazeGoal);
      this.started = true;
    } else {
      const steps = Math.max(1, Math.min(12, Math.ceil(dt / 0.006)));
      const h = Math.min(dt, 0.07) / steps;
      for (let i = 0; i < steps; i++) {
        this.tip.step(this.tipGoal, stiffness, h);
        this.lean.step(this.leanGoal, mayDraw ? 9 : 4.6, h);
        this.gaze.step(this.gazeGoal, 2.4, h);
        if (this.tip.value.z < 0) this.tip.value.z = 0;
        if (mayDraw) this.mark(input.touch ? 0.86 : pointer.pressed ? 1 : 0.74);
      }
    }

    this.orient(this.lean.value);
    const { group } = this.pencil;
    group.quaternion.copy(this.turn);
    group.position.copy(this.tip.value);
    group.updateMatrixWorld();

    this.placeCamera(values.dolly, this.gaze.value.x, this.gaze.value.y);

    // The sheet knows where the pencil is, for the soft dark under it.
    const { uniforms } = this.sheet;
    uniforms.uTip.value.copy(this.tip.value);
    spinePoint(pencilLength * 0.5, uniforms.uMiddle.value).applyMatrix4(group.matrixWorld);
    spinePoint(pencilLength * 0.97, uniforms.uEnd.value).applyMatrix4(group.matrixWorld);
    uniforms.uTime.value = time;
    uniforms.uRipple.value = values.ripple;
    uniforms.uGlow.value = values.glow;
    uniforms.uQuiet.value.copy(input.quiet);
    this.key.intensity = values.key * 3.25;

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

  /** Moves the mark to aim for along the finger's path, faster if it is behind. */
  private followTrail(input: Input, dt: number) {
    const { path, aim } = this;
    for (const { x, y, starts } of input.trail) {
      if (this.onPage(x, y, this.spot)) {
        path.push({ x: this.spot.x, y: this.spot.y, starts });
      }
    }
    const first = path[0];
    if (!first) return;
    if (first.starts) {
      // A new stroke: lift, and go to where it begins.
      this.penDown = false;
      this.drawing.lift();
      aim.set(first.x, first.y);
      first.starts = false;
      return;
    }
    // Do not set off along the line until the tip is on the sheet.
    if (!this.penDown) return;

    let length = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      if (a && b && !b.starts) length += Math.hypot(b.x - a.x, b.y - a.y);
    }
    let go = Math.max(9, length * 7) * dt;
    while (go > 0) {
      const next = path[0];
      if (!next || next.starts) return;
      const away = Math.hypot(next.x - aim.x, next.y - aim.y);
      if (away > go) {
        aim.set(aim.x + ((next.x - aim.x) * go) / away, aim.y + ((next.y - aim.y) * go) / away);
        return;
      }
      aim.set(next.x, next.y);
      go -= away;
      // At the end of a stroke, wait for the tip to reach it before lifting.
      const ends = path.length === 1 || path[1]?.starts;
      const behind = Math.hypot(aim.x - this.tip.value.x, aim.y - this.tip.value.y);
      if (ends && behind > 0.05) return;
      if (path.length === 1 && input.pointer.pressed) return;
      path.shift();
    }
  }

  /** Leaves graphite where the tip touches the sheet. */
  private mark(weight: number) {
    const { value, speed } = this.tip;
    if (!this.penDown) {
      if (this.tipGoal.z > 0 || value.z > 0.045) return;
      this.penDown = true;
    }
    const pace = clamp(Math.hypot(speed.x, speed.y) / 26, 0, 1);
    // Fast lines are lighter, slow ones press harder.
    const pressure = weight * lerp(1, 0.5, pace);
    this.hasTouched = true;
    this.rest.set(value.x, value.y);
    this.drawing.add({
      x: value.x,
      y: value.y,
      width: lerp(0.036, 0.07, pressure) * this.lineScale,
      pressure,
    });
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
