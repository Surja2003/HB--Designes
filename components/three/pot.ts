import * as THREE from "three";
import { castPoints, castShadowGlsl, type CastShadow } from "./cast-shadow";
import { potCentre, ringRadius } from "./line-path";
import { potShapeGlsl, wallThickness } from "./pot-shape";

/** The colour the clay turns into as a symbol. A brand red, exact on screen. */
const symbolRed = "#E12129";

/** The potter's wheel, a thick card disc, and the clay pot rising on it. */
export class Pot {
  readonly group = new THREE.Group();
  readonly uniforms = {
    uTop: { value: 0 },
    uDone: { value: 0 },
    uSimple: { value: 0 },
    uFlat: { value: 0 },
    /** Colour change from clay to the flat red of the symbol. */
    uInk: { value: 0 },
    uTurn: { value: 0 },
    uPaper: { value: null as THREE.Texture | null },
    uRed: { value: new THREE.Color(symbolRed) },
  };
  private readonly wheel: THREE.Mesh;
  private readonly clay: THREE.Mesh;

  constructor(paper: THREE.Texture, cast: CastShadow, detail: number) {
    this.uniforms.uPaper.value = paper;
    this.group.position.set(potCentre.x, potCentre.y, 0);

    // ---- The wheel. A card disc with a small bevel and paler cut edge.
    const edge = ringRadius + 0.07;
    const profile = (
      [
        [0, 0], [edge - 0.03, 0], [edge - 0.004, -0.008], [edge, -0.03],
        [edge, -0.2], [edge - 0.004, -0.222], [edge - 0.03, -0.23],
      ] as const
    ).map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y));
    const disc = new THREE.LatheGeometry(profile, Math.round(128 * Math.max(0.6, detail)));
    disc.rotateX(Math.PI / 2);
    const card = new THREE.MeshStandardMaterial({ color: "#F4F1EA", roughness: 0.92, side: THREE.DoubleSide });
    card.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, cast.uniforms, {
        uPaper: this.uniforms.uPaper,
        uTurn: this.uniforms.uTurn,
        uFoot: this.uniforms.uTop,
      });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vAt;\nvarying vec3 vHere;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHere = position;\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
          varying vec3 vAt;
          varying vec3 vHere;
          uniform sampler2D uPaper;
          uniform float uTurn, uFoot;
          vec4 fibre;
          ${castShadowGlsl}`,
        )
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
          float c = cos(uTurn), s = sin(uTurn);
          vec2 on = mat2(c, -s, s, c) * vHere.xy;
          fibre = texture2D(uPaper, on * 0.35);
          diffuseColor.rgb *= 0.97 + 0.1 * (fibre.a - 0.5);
          // The cut side shows the layers of the card.
          float side = step(vHere.z, -0.012);
          diffuseColor.rgb *= mix(1.0, 0.95 + 0.05 * sin(vHere.z * 260.0), side);
          float shadeHere = castShadeOn(vAt.xy, vAt.z, ${castPoints});
          diffuseColor.rgb *= 1.0 - mix(shadeHere, 0.0, side);
          // Clay sits heavily on the card.
          float foot = smoothstep(1.35, 0.7, length(vHere.xy)) * smoothstep(0.0, 0.4, uFoot);
          diffuseColor.rgb *= 1.0 - 0.38 * foot * (1.0 - side);`,
        );
    };
    this.wheel = new THREE.Mesh(disc, card);

    // ---- The clay. x is the angle, y runs up the wall, over the lip and down.
    const around = Math.round(112 * Math.max(0.6, detail));
    const up = Math.round(110 * Math.max(0.6, detail));
    const over = 8;
    const down = Math.round(26 * Math.max(0.6, detail));
    const rows = up + over + down;
    const place = new Float32Array((around + 1) * (rows + 1) * 3);
    const index: number[] = [];
    for (let j = 0; j <= rows; j++) {
      const part =
        j <= up ? j / up : j <= up + over ? 1 + (j - up) / over : 2 + (j - up - over) / down;
      for (let i = 0; i <= around; i++) {
        const at = j * (around + 1) + i;
        place.set([(i / around) * Math.PI * 2, part, 0], at * 3);
        if (i < around && j < rows) {
          index.push(at, at + 1, at + around + 1, at + around + 1, at + 1, at + around + 2);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(place, 3));
    geometry.setIndex(index);

    const clay = new THREE.MeshPhysicalMaterial({
      color: "#C2977A",
      roughness: 0.8,
      clearcoat: 1,
      clearcoatRoughness: 0.22,
      side: THREE.DoubleSide,
    });
    clay.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
          ${potShapeGlsl}
          uniform float uFlat, uTurn;
          varying vec3 vClay;
          varying float vPart;

          vec3 clayPoint(float a, float part) {
            float top = max(uTop, 0.0001);
            float wall = ${wallThickness.toFixed(3)};
            float turned = a + uTurn;
            float r, z;
            if (part <= 1.0) {
              z = part * top;
              r = potRadius(z) + ridges(turned, z);
            } else if (part <= 2.0) {
              float b = (part - 1.0) * 3.14159265;
              float rim = potRadius(top) + ridges(turned, top);
              r = rim - wall * 0.5 + cos(b) * wall * 0.5;
              z = top + sin(b) * wall * 0.5 * (1.0 - uSimple);
            } else {
              float d = part - 2.0;
              z = top * (1.0 - 0.72 * d);
              r = max(0.02, potRadius(z) + ridges(turned, z) - wall);
            }
            return vec3(cos(a) * r, sin(a) * r * mix(1.0, 0.045, uFlat), z);
          }`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          /* glsl */ `
          vec3 here_ = clayPoint(position.x, position.y);
          vec3 east_ = clayPoint(position.x + 0.012, position.y) - here_;
          float step_ = position.y < 1.0 ? 0.006 : -0.006;
          vec3 north_ = (clayPoint(position.x, position.y + step_) - here_) * sign(step_);
          vec3 objectNormal = normalize(cross(east_, north_));`,
        )
        .replace(
          "#include <begin_vertex>",
          "vec3 transformed = here_;\nvClay = vec3(position.x + uTurn, here_.z, length(here_.xy));\nvPart = position.y;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
          ${potShapeGlsl}
          uniform sampler2D uPaper;
          uniform vec3 uRed;
          uniform float uInk, uTurn, uFlat;
          varying vec3 vClay;
          varying float vPart;
          float wet, streak;
          vec4 grit;`,
        )
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
          grit = texture2D(uPaper, vec2(vClay.x * 0.9549, vClay.y * 0.42));
          streak = texture2D(uPaper, vec2(vClay.x * 0.3183, vClay.y * 1.9 + 0.2)).a;
          // Freshly worked clay near the pencil is wet. Below, it has dried.
          float below = uTop - vClay.y;
          wet = (1.0 - smoothstep(0.15, 1.5, below + (streak - 0.5) * 0.7)) * (1.0 - uDone * 0.75);
          wet = max(wet, 0.16 * smoothstep(0.55, 0.75, streak));
          diffuseColor.rgb *= 0.88 + 0.24 * streak + 0.16 * (grit.a - 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.05, 1.03, 1.0), diffuseColor.rgb * vec3(0.70, 0.62, 0.57), wet);
          // Inside the pot, less light arrives the deeper it is.
          if (vPart > 1.9) diffuseColor.rgb *= 0.62 * (1.0 - 0.75 * smoothstep(0.0, 1.0, vPart - 2.0));`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          /* glsl */ `#include <normal_fragment_maps>
          // The wall's own slope, worked out for each pixel so it is always smooth.
          if (vPart < 0.995 && uFlat < 0.01) {
            float a = vClay.x - uTurn;
            float z = vClay.y;
            float r = potRadius(z) + ridges(vClay.x, z);
            float rz = (potRadius(z + 0.01) + ridges(vClay.x, z + 0.01) - r) / 0.01;
            float ra = (ridges(vClay.x + 0.02, z) - ridges(vClay.x, z)) / 0.02 / r;
            vec3 wall = vec3(cos(a) + ra * sin(a), sin(a) - ra * cos(a), -rz);
            normal = normalize((viewMatrix * vec4(wall, 0.0)).xyz);
            // The film of water over the clay follows the same smooth wall.
            nonPerturbedNormal = normal;
          }
          // Fine finger marks: soft bands of different depth, never quite even.
          float band = vClay.y * 15.0 - vClay.x;
          float deep = 0.6 + 0.4 * sin(vClay.y * 3.7 + 1.0);
          float marks = cos(band * 2.0 + 0.6) * 0.11 * deep + cos(band * 5.0 + sin(vClay.x) * 0.7) * 0.075
                      + (streak - 0.5) * 0.35 + (grit.g - 0.5) * 0.9;
          vec3 upwards = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
          normal = normalize(normal + upwards * marks * (vPart > 1.0 ? 0.3 : 1.0));`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.88, 0.42, wet);",
        )
        .replace(
          "#include <lights_physical_fragment>",
          "#include <lights_physical_fragment>\nmaterial.clearcoat = wet * 0.85 * (vPart > 1.95 ? 0.2 : 1.0);\nmaterial.clearcoatRoughness = mix(0.4, 0.16, wet);",
        )
        .replace(
          "#include <opaque_fragment>",
          "outgoingLight = mix(outgoingLight, uRed, uInk);\n#include <opaque_fragment>",
        );
    };
    this.clay = new THREE.Mesh(geometry, clay);
    this.clay.frustumCulled = false;
    this.group.add(this.wheel, this.clay);
  }

  /** `wheel` is how high the top of the disc stands above the paper. */
  update(wheel: number) {
    this.wheel.position.z = wheel;
    this.wheel.visible = wheel > 0.004;
    this.clay.position.z = wheel;
    this.clay.visible = this.uniforms.uTop.value > 0.004;
  }

  dispose() {
    for (const mesh of [this.wheel, this.clay]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }
}
