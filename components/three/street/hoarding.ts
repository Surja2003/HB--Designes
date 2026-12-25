import * as THREE from "three";
import { castShadowGlsl, type CastShadow } from "../cast-shadow";
import { pagePaper } from "../paper-flood";
import { beforeToneCurve } from "../tone";
import type { Mural } from "./mural";
import { streetLightGlsl, type StreetUniforms } from "./paper-look";
import type { PaperKit } from "./paper-kit";

export type HoardingPlan = {
  /** The middle of the board. */
  at: readonly [number, number, number];
  width: number;
  height: number;
  /** How high the roof is that it stands on. */
  roof: number;
};

export const lampCount = 5;
const reach = 1.75;

/** Where each lamp head hangs, measured from the middle of the board. */
export function lampPlace({ width, height }: HoardingPlan, i: number): [number, number, number] {
  return [((i + 0.5) / lampCount - 0.5) * width * 0.94, height / 2 + 0.95, reach];
}

/** The frame, the legs, the walkway and the lamps. All card, but for the lamps. */
export function buildFrame(kit: PaperKit, plan: HoardingPlan, detail: number) {
  const { width: w, height: h, at, roof } = plan;
  const steel = "#4A5058";
  const dark = "#2E3238";
  kit.place(at[0], at[1], at[2]);
  // A border in the pencil's colours: yellow, with a fine red line inside it.
  const rim = 0.34;
  for (const side of [-1, 1]) {
    kit.box(side * (w / 2 + rim / 2), -h / 2 - rim, -0.1, rim, h + rim * 2, 0.42, "#EFC82A", { edge: "#D9B020" });
    kit.box(0, side > 0 ? h / 2 : -h / 2 - rim, -0.1, w, rim, 0.42, "#EFC82A", { edge: "#D9B020" });
    kit.box(side * (w / 2 - 0.03), -h / 2, 0.06, 0.07, h, 0.1, "#E12129");
    kit.box(0, side > 0 ? h / 2 - 0.07 : -h / 2, 0.06, w, 0.07, 0.1, "#E12129");
  }
  // Its back, and the lattice that holds it up.
  kit.box(0, -h / 2, -0.4, w, h, 0.12, "#EFE7D8", { edge: "#8B8478" });
  const foot = roof - at[1];
  const legs = Math.max(3, Math.round(w / 3.4));
  for (let i = 0; i < legs; i++) {
    const x = ((i + 0.5) / legs - 0.5) * w * 0.94;
    kit.box(x, foot, -0.35, 0.24, -h / 2 - rim - foot, 0.24, steel);
    kit.box(x, foot, -2.3, 0.2, h * 0.3 - foot, 0.2, dark);
    kit.beam([x, foot + 0.1, -0.5], [x, h * 0.28, -2.2], 0.13, dark);
    if (i > 0) {
      const before = x - (w * 0.94) / legs;
      const top = -h / 2 - rim;
      kit.beam([before, foot, -0.35], [x, top, -0.35], 0.11, steel);
      kit.beam([before, top, -0.38], [x, foot, -0.38], 0.11, steel);
    }
  }
  // The painter's walkway.
  const deck = -h / 2 - rim - 0.34;
  kit.box(0, deck, 0.62, w * 0.98, 0.09, 0.9, "#8C6B45", { edge: "#C9A878" });
  const posts = Math.round(w * (detail > 0.5 ? 0.9 : 0.5));
  for (let i = 0; i <= posts; i++) {
    kit.box((i / posts - 0.5) * w * 0.97, deck, 1.04, 0.045, 0.62, 0.045, steel);
  }
  kit.box(0, deck + 0.6, 1.04, w * 0.98, 0.05, 0.05, steel);
  kit.box(0, deck + 0.3, 1.04, w * 0.98, 0.035, 0.035, steel);
  // Lamps on bent arms, one after another along the top.
  for (let i = 0; i < lampCount; i++) {
    const [x, y, z] = lampPlace(plan, i);
    kit.beam([x, h / 2 + rim, 0], [x, y + 0.18, 0.5], 0.075, dark);
    kit.beam([x, y + 0.18, 0.5], [x, y + 0.18, z], 0.075, dark);
    kit.within([x, y, z], [0, 0.72, 0], () => {
      kit.drum(0, 0, 0, 0.36, 0.34, dark, 12, 0.13, dark);
    });
  }
}

/** The board itself. Its white, and the logo on it, are exact under the lamps. */
export class Board {
  readonly mesh: THREE.Mesh;
  readonly uniforms = {
    uStrokes: { value: null as THREE.Texture | null },
    uLogo: { value: null as THREE.Texture | null },
    uIsLogo: { value: 1 },
    /** How far the painting has got, from 0 to 1. */
    uDone: { value: 0 },
    uLamps: { value: new Array<number>(lampCount).fill(0) },
    uSize: { value: new THREE.Vector2() },
  };

  constructor(plan: HoardingPlan, mural: Mural, street: StreetUniforms, cast: CastShadow) {
    this.uniforms.uSize.value.set(plan.width, plan.height);
    this.uniforms.uStrokes.value = mural.target.texture;
    this.uniforms.uLogo.value = mural.logo;
    const material = new THREE.MeshLambertMaterial({ color: "#FAFAF7", dithering: true });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, street, this.uniforms, cast.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vOn;\nvarying vec3 vAt;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvOn = position.xy;\nvAt = (modelMatrix * vec4(position, 1.0)).xzy * vec3(1.0, 1.0, -1.0);",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
          varying vec2 vOn;
          varying vec3 vAt;
          uniform sampler2D uStrokes, uLogo;
          uniform float uIsLogo, uDone;
          uniform float uLamps[${lampCount}];
          uniform vec2 uSize;
          vec3 paint_;
          float shade_;
          ${streetLightGlsl}
          ${castShadowGlsl}
          ${beforeToneCurve}`,
        )
        .replace(
          "#include <color_fragment>",
          /* glsl */ `
          vec2 uv_ = vOn / uSize + 0.5;
          vec4 fibre_ = texture2D(uFibre, vOn * 0.21);
          // Pasted up in sheets, as hoardings are. The joins barely show.
          vec2 sheets_ = abs(fract(vOn / uSize * vec2(4.0, 2.0) + 0.5) - 0.5) * uSize / vec2(4.0, 2.0);
          float join_ = 1.0 - smoothstep(0.0, 0.035, min(sheets_.x, sheets_.y));
          paint_ = ${pagePaper} * (1.0 - 0.055 * join_);
          vec4 stroke_ = texture2D(uStrokes, uv_);
          float edge_ = max(fwidth(stroke_.r), 0.002);
          // Dry where the paper is rough, as graphite is.
          float rough_ = (fibre_.a - 0.5) * 0.16 * (1.0 - uIsLogo);
          float line_ = smoothstep(0.5 - edge_, 0.5 + edge_, stroke_.r + rough_);
          float when_ = 1.0 - stroke_.g;
          float there_ = line_ * smoothstep(0.0, 0.004, uDone * 1.004 - when_);
          vec3 graphite_ = vec3(0.0194, 0.0212, 0.0262) * (1.0 + 0.9 * max(0.0, fibre_.b - 0.45));
          // The last of the logo comes in at the end, wherever a stroke missed.
          vec3 logo_ = texture2D(uLogo, uv_).rgb;
          paint_ = mix(
            mix(paint_, graphite_, there_),
            mix(paint_, min(paint_, logo_), max(there_, smoothstep(0.985, 1.0, uDone))),
            uIsLogo);
          shade_ = castShade(vOn);
          diffuseColor.rgb = paint_ * (1.0 - shade_);`,
        )
        .replace(
          "#include <aomap_fragment>",
          "reflectedLight.indirectDiffuse += diffuseColor.rgb * roomLight(vAt, vec3(0.0, 0.1, 0.995));",
        )
        .replace(
          "#include <opaque_fragment>",
          /* glsl */ `
          // Each lamp lays an arch of light. Together they cover the board, and
          // there its colours are exactly as they were printed.
          float lit_ = 0.0;
          for (int i = 0; i < ${lampCount}; i++) {
            float x_ = ((float(i) + 0.5) / ${lampCount}.0 - 0.5) * uSize.x * 0.94;
            float down_ = (uSize.y * 0.5 - vOn.y) / uSize.y;
            float wide_ = uSize.x * (0.10 + 0.12 * down_);
            float pool_ = exp(-pow((vOn.x - x_) / wide_, 2.0)) * mix(1.15, 0.62, smoothstep(0.0, 1.0, down_));
            lit_ += uLamps[i] * pool_;
          }
          vec3 low_ = outgoingLight;
          float full_ = 1.0 - exp(-lit_ * 3.1);
          vec3 shown_ = beforeShoulder(paint_ * (1.0 - shade_ * 0.8));
          outgoingLight = mix(low_, shown_ * mix(vec3(1.0, 0.90, 0.74), vec3(1.0), smoothstep(0.55, 0.93, full_)), smoothstep(0.0, 0.95, full_));
          outgoingLight = throughAir(outgoingLight, length(vViewPosition) * 0.5 * (1.0 - full_));
          #include <opaque_fragment>`,
        );
    };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(plan.width, plan.height), material);
    this.mesh.position.set(...plan.at);
    this.mesh.position.z += 0.05;
    this.mesh.receiveShadow = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
