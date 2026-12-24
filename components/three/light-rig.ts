import * as THREE from "three";
import { focus as lens } from "./focus";
import type { LightMix } from "./studio-light";


/** The lens and the light, set afresh by every scene on every frame. */
export class StudioLight {
  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
    readonly key: THREE.SpotLight,
    private readonly mix: LightMix,
    /** False on the Low tier, which has contact shadows only. */
    public shadows: boolean,
  ) {}

  /**
   * Places the one light that casts shadows, like a sun: far away, covering a
   * circle of the set.
   */
  sun(
    target: THREE.Vector3,
    way: THREE.Vector3,
    radius: number,
    power: number,
    colour: THREE.Color,
    shade: number,
    /** Lets the light run on past the circle, so its edge is never in view. */
    spill = 1,
  ) {
    const { key } = this;
    const away = radius * 3.4;
    key.target.position.copy(target);
    key.position.copy(target).addScaledVector(way, away / way.length());
    key.angle = Math.min(1.4, Math.atan(radius / away) * spill);
    // The shadow keeps to the circle, and so keeps its sharpness.
    key.shadow.focus = 1 / spill;
    key.penumbra = 0.15;
    key.intensity = power;
    key.color.copy(colour);
    key.shadow.intensity = this.shadows ? shade : 0;
    key.shadow.autoUpdate = key.shadow.intensity > 0.01;
    const { camera } = key.shadow;
    const near = away - radius * 1.35;
    const far = away + radius * 1.7;
    if (camera.near !== near || camera.far !== far) {
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = radius * 0.0022;
  }

  /** The room that shows in shiny things. See the list in the world. */
  room(hour: number, strength: number) {
    this.mix.set(this.renderer, hour);
    this.scene.environmentIntensity = strength;
  }

  backdrop(colour: THREE.Color) {
    (this.scene.background as THREE.Color).copy(colour);
  }

  /** Shallow focus, vignette and grain, for the High tier. */
  finish(blur: number, depth: number, point: THREE.Vector3, corners: number, speck: number) {
    lens.blur = blur;
    lens.depth = depth;
    lens.point.copy(point);
    lens.corners = corners;
    lens.speck = speck;
  }
}

/** Points the camera, with a lens angle, and slides the picture sideways or up. */
export function aim(
  camera: THREE.PerspectiveCamera,
  size: { width: number; height: number },
  eye: THREE.Vector3,
  look: THREE.Vector3,
  angle: number,
  right = 0,
  above = 0,
) {
  const { width, height } = size;
  camera.aspect = width / height;
  camera.fov = angle;
  camera.position.copy(eye);
  camera.up.set(0, 0, 1);
  // Also updates the projection.
  camera.setViewOffset(width, height, -right * width, above * height, width, height);
  camera.lookAt(look);
  camera.updateMatrixWorld();
}

/** Turns a point round another, by the visitor's gaze. For parallax. */
export function sway(eye: THREE.Vector3, look: THREE.Vector3, gaze: THREE.Vector3) {
  const dx = eye.x - look.x;
  const dy = eye.y - look.y;
  const c = Math.cos(gaze.x);
  const s = Math.sin(gaze.x);
  eye.set(look.x + dx * c - dy * s, look.y + dx * s + dy * c, eye.z + Math.hypot(dx, dy) * Math.sin(gaze.y) * 0.5);
}
