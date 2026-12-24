import * as THREE from "three";

/**
 * Our own tone curve. Everything up to 0.8 is left exactly as it is, so a brand
 * colour under full light matches its hex value. Only brighter light, such as a
 * highlight on lacquer, is rolled off softly instead of clipping.
 */
export const toneCurve = /* glsl */ `
  vec3 softShoulder(vec3 colour) {
    float peak = max(colour.r, max(colour.g, colour.b));
    if (peak <= 0.8) return colour;
    float rolled = 1.0 - 0.04 / (peak - 0.6);
    vec3 scaled = colour * (rolled / peak);
    return mix(scaled, vec3(rolled), 0.35 * (1.0 - 1.0 / (0.3 * (peak - 0.8) + 1.0)));
  }
`;

/**
 * The curve backwards. A surface that must show an exact colour above 0.8, such
 * as the page's own white, is passed through this first.
 */
export const beforeToneCurve = /* glsl */ `
  vec3 beforeShoulder(vec3 wanted) {
    float rolled = max(wanted.r, max(wanted.g, wanted.b));
    if (rolled <= 0.8) return wanted;
    float peak = 0.6 + 0.04 / (1.0 - min(rolled, 0.98));
    float white = 0.35 * (1.0 - 1.0 / (0.3 * (peak - 0.8) + 1.0));
    return (wanted - white * rolled) / (1.0 - white) * (peak / rolled);
  }
`;

let installed = false;

/** Makes three use the curve wherever it would tone map a material. */
export function installToneCurve() {
  if (installed) return;
  installed = true;
  THREE.ShaderChunk.tonemapping_pars_fragment =
    THREE.ShaderChunk.tonemapping_pars_fragment.replace(
      "vec3 CustomToneMapping( vec3 color ) { return color; }",
      `${toneCurve}
      vec3 CustomToneMapping( vec3 color ) { return softShoulder( color * toneMappingExposure ); }`,
    );
}
