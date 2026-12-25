import * as THREE from "three";
import { pagePaper } from "../paper-flood";
import { beforeToneCurve } from "../tone";

/** Everything the evening changes, shared by every surface in the street. */
export function streetUniforms() {
  return {
    /** The street standing up, 0 to 1. */
    uStand: { value: 0 },
    /** 1 is the bare page. The printed colours and the sun come as it falls. */
    uPage: { value: 1 },
    /** Windows lighting up, 0 to 1. */
    uLit: { value: 0 },
    /** Light from the sky above, and thrown back by the ground. */
    uSky: { value: new THREE.Color("#ffffff") },
    uBounce: { value: new THREE.Color("#ffffff") },
    /** Air between us and the far end of the street. */
    uHaze: { value: new THREE.Color("#ffffff") },
    uHazeAmount: { value: 0 },
    /** The lit board, which lights the street in turn. */
    uBoard: { value: new THREE.Vector3() },
    /** Half its width and height. Its own frame stands in the lamps' light. */
    uBoardHalf: { value: new THREE.Vector2(1, 1) },
    uSpill: { value: 0 },
    uSpillColour: { value: new THREE.Color("#FFE0AE") },
    uFibre: { value: null as THREE.Texture | null },
    /** Where the words are, from -1 to 1, and how far the street keeps clear. */
    uQuiet: { value: new THREE.Vector4(2, 2, 3, 3) },
    uCalm: { value: 0 },
    uScreen: { value: new THREE.Vector2(1, 1) },
  };
}
export type StreetUniforms = ReturnType<typeof streetUniforms>;

/** Card snaps upright with a small overshoot, then settles. */
export const standGlsl = /* glsl */ `
  attribute vec4 fold;
  attribute vec4 extra;
  uniform float uStand;
  float upright(float start) {
    if (start < 0.0) return 1.0;
    float t = clamp((uStand - start) / 0.34, 0.0, 1.0);
    return 1.0 - pow(1.0 - t, 4.0) * cos(t * 6.6);
  }
`;

/** Moves a point as its piece unfolds. Expects position in `transformed`. */
const standPoint = /* glsl */ `
  float up_ = upright(fold.z);
  float swing_ = up_ * 1.5707963;
  if (fold.w > 0.5) {
    transformed.y += (1.0 - up_) * 26.0;
  } else {
    transformed = vec3(
      transformed.x + fold.x * transformed.y * cos(swing_),
      transformed.y * sin(swing_),
      transformed.z + fold.y * transformed.y * cos(swing_));
  }
  // Nothing at all until its turn comes.
  if (fold.z >= 0.0 && uStand <= fold.z) transformed = vec3(0.0, -60.0, 0.0);
`;

/** Light that reaches every surface without coming straight from the sun. */
export const streetLightGlsl = /* glsl */ `
  uniform float uPage, uLit, uHazeAmount, uSpill;
  uniform vec3 uSky, uBounce, uHaze, uBoard, uSpillColour;
  uniform vec2 uBoardHalf;
  uniform sampler2D uFibre;
  vec3 roomLight(vec3 at, vec3 face) {
    vec3 soft = mix(uBounce, uSky, face.y * 0.5 + 0.5);
    // Corners near the ground see less of the sky.
    soft *= 1.0 - 0.34 * exp(-max(at.y, 0.0) * 1.5) * (1.0 - 0.6 * max(face.y, 0.0));
    vec3 way = uBoard - at;
    float far = length(way);
    way /= far;
    float turned = clamp(dot(face, way) * 0.75 + 0.25, 0.0, 1.0);
    // The board shines forwards, towards the street, and not behind itself.
    float ahead = smoothstep(-0.1, 0.35, -way.z);
    vec3 off = abs(at - uBoard) - vec3(uBoardHalf, 0.0);
    float frame = (1.0 - smoothstep(0.3, 1.6, max(max(off.x, off.y), off.z))) * max(face.z, 0.3 * face.y);
    return soft + uSpillColour * uSpill * (turned * ahead * 60.0 / (24.0 + far * far) + 0.42 * frame);
  }
  vec3 throughAir(vec3 colour, float away) {
    return mix(colour, uHaze, uHazeAmount * (1.0 - exp(-max(away - 14.0, 0.0) * 0.021)));
  }
`;

/** Printed card: matt, with fine fibre, lit by sun, sky and the board. */
export function printedPaper(uniforms: StreetUniforms) {
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    dithering: true,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        ${standGlsl}
        varying vec3 vAt;
        varying vec3 vFace;
        varying vec4 vExtra;
        varying float vUp;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `
        float turn_ = upright(fold.z) * 1.5707963;
        float s_ = max(sin(turn_), 0.02);
        float c_ = cos(turn_);
        // The piece is pushed over like a parallelogram, and its faces turn.
        vec3 objectNormal = fold.w > 0.5 ? normal : normalize(vec3(
          normal.x * s_, normal.y - (fold.x * normal.x + fold.y * normal.z) * c_, normal.z * s_));`,
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 transformed = position;
        ${standPoint}
        vAt = (modelMatrix * vec4(transformed, 1.0)).xzy * vec3(1.0, 1.0, -1.0);
        vFace = mat3(modelMatrix) * objectNormal;
        vFace = vec3(vFace.x, vFace.z, -vFace.y);
        vExtra = extra;
        vUp = clamp(up_, 0.0, 1.0);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${streetLightGlsl}
        varying vec3 vAt;
        varying vec3 vFace;
        varying vec4 vExtra;
        varying float vUp;`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec3 side_ = abs(vFace);
        vec2 grain_ = side_.x > max(side_.y, side_.z) ? vAt.zy : side_.y > side_.z ? vAt.xz : vAt.xy;
        vec4 fibre_ = texture2D(uFibre, grain_ * 0.31);
        diffuseColor.rgb *= 1.0 + 0.13 * (fibre_.a - 0.5) + 0.07 * (fibre_.b - 0.5);
        // It is white card first. The printing shows as it stands up.
        diffuseColor.rgb = mix(vec3(0.92, 0.91, 0.87), diffuseColor.rgb, smoothstep(0.15, 0.85, vUp));`,
      )
      .replace(
        "#include <aomap_fragment>",
        /* glsl */ `
        vec3 face_ = normalize(vFace) * (gl_FrontFacing ? 1.0 : -1.0);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * roomLight(vAt, face_);
        if (vExtra.w > 0.0) {
          // Each window has its own moment, and its own warmth.
          float on_ = smoothstep(vExtra.z, vExtra.z + 0.025, uLit);
          float own_ = fract(vExtra.z * 37.0);
          vec3 lamp_ = mix(vec3(1.0, 0.50, 0.17), vec3(1.0, 0.72, 0.36), own_);
          float pool_ = 0.62 + 0.5 * smoothstep(0.0, 1.0, vExtra.y) - 0.25 * abs(vExtra.x - 0.5);
          totalEmissiveRadiance += lamp_ * pool_ * on_ * vExtra.w * 1.3;
        }`,
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `outgoingLight = throughAir(outgoingLight, length(vViewPosition));
        #include <opaque_fragment>`,
      );
  };
  return material;
}

/** The same card, as the sun sees it when it works out the shadows. */
export function paperShadow(uniforms: StreetUniforms) {
  const material = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${standGlsl}`)
      .replace("#include <begin_vertex>", `vec3 transformed = position;\n${standPoint}`);
  };
  return material;
}

/** Keeps the picture plain behind the words. 1 is fully plain. */
const calmGlsl = /* glsl */ `
  uniform vec4 uQuiet;
  uniform float uCalm;
  uniform vec2 uScreen;
  float calm() {
    vec2 p = gl_FragCoord.xy / uScreen * 2.0 - 1.0;
    vec2 out_ = max(uQuiet.xy - p, p - uQuiet.zw);
    return uCalm * (1.0 - smoothstep(0.02, 0.24, max(out_.x, out_.y)));
  }
`;

/** What is printed on the ground. Sizes are half widths from the middle line. */
export type GroundPlan = {
  road: number;
  pavement: number;
  /** The street that crosses at the far end: its near and far kerb. */
  cross: readonly [near: number, far: number];
  rails: number;
};

export function groundPaper(uniforms: StreetUniforms, plan: GroundPlan) {
  const material = new THREE.MeshLambertMaterial({ color: "#ffffff", dithering: true });
  const n = (value: number) => value.toFixed(3);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = vec3(position.x, 0.0, -position.y);");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        varying vec3 vAt;
        ${streetLightGlsl}
        ${calmGlsl}
        ${beforeToneCurve}
        float band(float x, float half_, float soft) {
          return 1.0 - smoothstep(half_ - soft, half_ + soft, abs(x));
        }`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec4 fibre_ = texture2D(uFibre, vAt.xz * 0.27);
        vec4 broad_ = texture2D(uFibre, vAt.zx * 0.045);
        float soft_ = max(0.015, fwidth(vAt.x) + fwidth(vAt.z));
        float x_ = vAt.x, z_ = vAt.z;
        float quiet_ = calm();
        float along_ = band(x_, ${n(plan.road)}, soft_);
        float mid_ = ${n((plan.cross[0] + plan.cross[1]) / 2)};
        float across_ = band(z_ - mid_, ${n((plan.cross[0] - plan.cross[1]) / 2)}, soft_);
        float beyond_ = smoothstep(${n(plan.cross[1] - 1)}, ${n(plan.cross[1])}, z_);
        float road_ = max(along_ * beyond_, across_);
        vec3 slab_ = vec3(0.60, 0.555, 0.49);
        vec2 joint_ = abs(fract(vec2(x_ * 0.9, z_ * 0.9)) - 0.5);
        slab_ *= 1.0 - 0.13 * smoothstep(0.47, 0.5, max(joint_.x, joint_.y)) * (1.0 - quiet_);
        vec3 tar_ = vec3(0.155, 0.158, 0.17) * (1.0 + 0.5 * (broad_.b - 0.5));
        // Rails, and the pale stone they are set in.
        float bed_ = max(band(x_ - ${n(plan.rails)}, 0.95, 0.03), 0.0) * beyond_;
        tar_ = mix(tar_, vec3(0.245, 0.235, 0.225), bed_ * 0.8 * (1.0 - quiet_));
        float rail_ = max(band(x_ - ${n(plan.rails - 0.55)}, 0.045, soft_), band(x_ - ${n(plan.rails + 0.55)}, 0.045, soft_)) * beyond_;
        tar_ = mix(tar_, vec3(0.62, 0.57, 0.5), rail_ * (1.0 - quiet_) * min(1.0, 0.05 / soft_));
        // White paint: a broken middle line, and the crossing.
        float dash_ = band(x_ - 0.55, 0.055, soft_) * step(0.5, fract(z_ * 0.29)) * step(${n(plan.cross[0] + 2.4)}, z_);
        float zebra_ = band(z_ - ${n(plan.cross[0] + 1.25)}, 0.8, soft_) * step(0.45, fract(x_ * 0.95)) * along_;
        tar_ = mix(tar_, vec3(0.80, 0.78, 0.73), max(dash_, zebra_) * (1.0 - quiet_) * 0.86);
        diffuseColor.rgb = mix(slab_, tar_, road_);
        diffuseColor.rgb *= 1.0 + 0.2 * (fibre_.a - 0.5) * (1.0 - 0.5 * quiet_);
        // Past the last kerb the sheet is only sheet.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.46, 0.40), 1.0 - smoothstep(-34.0, -22.0, z_));`,
      )
      .replace(
        "#include <aomap_fragment>",
        /* glsl */ `
        vec3 light_ = roomLight(vAt, vec3(0.0, 1.0, 0.0));
        // Shop light on the pavement, once the shops are lit.
        float near_ = smoothstep(${n(plan.road)}, ${n(plan.pavement)}, abs(x_)) * exp(-max(abs(x_) - ${n(plan.pavement)}, 0.0));
        light_ += vec3(1.0, 0.55, 0.22) * near_ * smoothstep(0.1, 0.9, uLit) * 0.55 * (1.0 - quiet_);
        light_ *= 1.0 - 0.45 * quiet_;
        reflectedLight.indirectDiffuse += diffuseColor.rgb * light_;`,
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `outgoingLight = throughAir(outgoingLight, length(vViewPosition));
        // The print spreads out from under our feet across the bare page.
        float reach_ = (1.0 - uPage) * 78.0 + smoothstep(0.35, 0.0, uPage) * 260.0;
        float gone_ = length(vAt.xz - vec2(0.0, 12.0)) + (fibre_.b - 0.5) * 5.0;
        float bare_ = max(smoothstep(reach_ - 9.0, reach_, gone_), step(0.999, uPage));
        outgoingLight = mix(outgoingLight, beforeShoulder(${pagePaper}), bare_);
        #include <opaque_fragment>`,
      );
  };
  return material;
}

/** The backdrop: a painted sheet, curved round the end of the street. */
export function skyPaper(uniforms: StreetUniforms) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: Object.assign(
      {
        uLow: { value: new THREE.Color() },
        uMiddle: { value: new THREE.Color() },
        uHigh: { value: new THREE.Color() },
        uStars: { value: 0 },
        uEye: { value: new THREE.Vector3() },
      },
      uniforms,
    ),
    vertexShader: /* glsl */ `
      varying vec3 vWay;
      void main() {
        vWay = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWay;
      uniform vec3 uLow, uMiddle, uHigh;
      uniform float uStars, uPage;
      uniform sampler2D uFibre;
      ${calmGlsl}
      ${beforeToneCurve}
      void main() {
        vec3 way = normalize(vWay);
        float high = asin(clamp(way.y, -1.0, 1.0));
        vec2 at = vec2(atan(way.x, -way.z), high);
        vec4 fibre = texture2D(uFibre, at * 3.1);
        vec4 broad = texture2D(uFibre, at * vec2(0.55, 1.3));
        // Laid on in broad washes, so the bands are never quite even.
        float h = high + (broad.b - 0.5) * 0.05;
        vec3 colour = mix(uLow, uMiddle, smoothstep(-0.02, 0.17, h));
        colour = mix(colour, uHigh, smoothstep(0.14, 0.52, h));
        colour *= 1.0 + 0.06 * (fibre.a - 0.5);
        // Stars are pinholes in the sheet.
        vec2 cell = at * 26.0;
        vec2 id = floor(cell);
        float roll = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
        vec2 spot = vec2(fract(roll * 91.7), fract(roll * 47.3)) * 0.7 + 0.15;
        float star = (1.0 - smoothstep(0.02, 0.055, distance(fract(cell), spot))) * step(0.86, roll);
        colour += vec3(1.0, 0.93, 0.78) * star * uStars * smoothstep(0.2, 0.36, high) * (1.0 - calm());
        colour = mix(colour, beforeShoulder(${pagePaper}), smoothstep(0.0, 1.0, uPage));
        gl_FragColor = vec4(colour, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <dithering_fragment>
      }`.replace("varying vec3 vWay;", "#include <common>\n#include <dithering_pars_fragment>\nvarying vec3 vWay;"),
    dithering: true,
  });
}
