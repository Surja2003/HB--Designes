import * as THREE from "three";
import { castShadowGlsl, type CastShadow } from "./cast-shadow";
import { beforeToneCurve } from "./tone";

const page = new THREE.Color("#FAFAF7");
/** The page's own paper colour, for the shaders. */
export const pagePaper = `vec3(${page.r.toFixed(5)}, ${page.g.toFixed(5)}, ${page.b.toFixed(5)})`;

/** How the tear wanders round the sheet. Shared with the slate underneath. */
export const tearGlsl = /* glsl */ `
  uniform vec2 uFrom;
  uniform float uReach;
  float tear(float a) {
    return 0.40 * sin(a * 3.0 + 0.7) + 0.26 * sin(a * 5.0 + 2.1) + 0.20 * sin(a * 9.0 + 4.0)
         + 0.13 * sin(a * 17.0 + 1.0) + 0.09 * sin(a * 31.0 + 2.6) + 0.06 * sin(a * 53.0 + 0.3);
  }
  float tornEdge(float a) {
    return uReach * (1.0 + 0.085 * tear(a));
  }
`;

/**
 * White paper spreading from the point where the pencil touches down. Its torn
 * edge is lifted, rough and pale, and casts a soft shadow on the slate below.
 */
export class PaperFlood {
  readonly mesh: THREE.Mesh;
  readonly uniforms = {
    uFrom: { value: new THREE.Vector2() },
    uReach: { value: 0 },
    /** 1 is the page's paper, #FAFAF7, with nothing but the shadows on it. */
    uPlain: { value: 0 },
    uPaper: { value: null as THREE.Texture | null },
  };

  constructor(paper: THREE.Texture, cast: CastShadow, detail: number) {
    this.uniforms.uPaper.value = paper;
    const around = Math.round(288 * Math.max(0.55, detail));
    const rings = Math.round(38 * Math.max(0.6, detail));

    // x is the angle, y runs from the middle to the torn edge.
    const place = new Float32Array((around + 1) * (rings + 1) * 3);
    const index: number[] = [];
    for (let j = 0; j <= rings; j++) {
      for (let i = 0; i <= around; i++) {
        const at = j * (around + 1) + i;
        place.set([(i / around) * Math.PI * 2, j / rings, 0], at * 3);
        if (i < around && j < rings) {
          index.push(at, at + around + 1, at + 1, at + around + 1, at + around + 2, at + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(place, 3));
    geometry.setIndex(index);

    const material = new THREE.MeshStandardMaterial({
      color: "#FAFAF7",
      roughness: 0.93,
      side: THREE.DoubleSide,
      dithering: true,
      envMapIntensity: 1,
    });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, cast.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
          ${tearGlsl}
          varying vec3 vSheet;
          varying float vInside;
          varying vec3 vRise;
          float lift(float inside, float a) {
            float high = min(0.62, uReach * 0.22) * (0.72 + 0.3 * sin(a * 4.0 + 1.0) + 0.16 * sin(a * 11.0));
            float wide = min(1.9, uReach * 0.75);
            float t = 1.0 - clamp(inside / max(wide, 0.001), 0.0, 1.0);
            return 0.02 + high * t * t * (0.55 + 0.45 * t);
          }`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          /* glsl */ `
          float a_ = position.x;
          // Most of the rings sit close to the edge, where the paper bends.
          float in_ = pow(1.0 - position.y, 2.3);
          float edge_ = tornEdge(a_);
          float inside_ = in_ * edge_;
          vec2 away_ = vec2(cos(a_), sin(a_));
          float up_ = lift(inside_, a_);
          float slope_ = (lift(inside_, a_) - lift(inside_ + 0.03, a_)) / 0.03;
          vec3 objectNormal = normalize(vec3(-away_ * slope_, 1.0));`,
        )
        .replace(
          "#include <begin_vertex>",
          "vec3 transformed = vec3(uFrom + away_ * (edge_ - inside_), up_);\nvSheet = transformed;\nvInside = inside_;\nvRise = objectNormal;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
          uniform sampler2D uPaper;
          varying vec3 vSheet;
          varying float vInside;
          varying vec3 vRise;
          uniform float uPlain;
          float core;
          float shadeHere;
          vec4 fibre;
          ${beforeToneCurve}
          ${castShadowGlsl}`,
        )
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
          fibre = texture2D(uPaper, vSheet.xy * 0.23);
          float hair = texture2D(uPaper, vSheet.xy * 0.9).a;
          float ragged = (hair - 0.5) * 0.17 + (fibre.b - 0.5) * 0.1 + 0.05;
          if (vInside < ragged) discard;
          // Torn paper shows its soft white middle before its smooth face.
          core = 1.0 - smoothstep(0.11, 0.17, vInside - ragged + (hair - 0.5) * 0.08);
          diffuseColor.rgb *= 1.0 + 0.055 * (fibre.a - 0.5) + 0.02 * (fibre.b - 0.5);
          float lip = smoothstep(0.10, 0.15, vInside - ragged) * (1.0 - smoothstep(0.15, 0.24, vInside - ragged));
          diffuseColor.rgb *= 1.0 - 0.10 * lip;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.995, 0.98) * (0.86 + 0.24 * hair), core);
          shadeHere = castShade(vSheet.xy);
          diffuseColor.rgb *= 1.0 - shadeHere;`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          /* glsl */ `#include <normal_fragment_maps>
          vec2 grain = (fibre.xy - 0.502) * mix(0.85, 3.0, core);
          vec3 facing = normalize(vRise + vec3(-grain, 0.0));
          normal = normalize((viewMatrix * vec4(facing, 0.0)).xyz);`,
        )
        .replace(
          "#include <opaque_fragment>",
          `outgoingLight = mix(outgoingLight, beforeShoulder(${pagePaper} * (1.0 - shadeHere)), uPlain);
          #include <opaque_fragment>`,
        );
    };
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
