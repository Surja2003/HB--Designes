import * as THREE from "three";

/** Points along each thing that casts a soft shadow on the sheet. */
export const castPoints = 8;
export const castChains = 2;

/**
 * Soft shadows worked out from the shapes themselves: the pencil and, later, the
 * pot, each as a short chain of circles. A shadow starts sharp where the object
 * touches the sheet and spreads and fades with height, as a real one does. It
 * costs the same on every tier and has no jagged edge.
 */
export class CastShadow {
  readonly uniforms = {
    /** x, y, height above the sheet, half width. */
    uCast: {
      value: Array.from(
        { length: castPoints * castChains },
        () => new THREE.Vector4(0, 0, 0, 0),
      ),
    },
    /** How far a shadow slides for each unit of height. */
    uSlant: { value: new THREE.Vector2(0.5, 0.6) },
    /** How quickly it softens with height. */
    uSoft: { value: 0.24 },
    uShade: { value: 0.52 },
  };

  set(chain: number, index: number, point: THREE.Vector3, halfWidth: number) {
    this.uniforms.uCast.value[chain * castPoints + index]?.set(
      point.x,
      point.y,
      Math.max(0, point.z),
      halfWidth,
    );
  }

  /** Points the shadows away from a light. */
  from(light: THREE.Vector3, target: THREE.Vector3) {
    const z = Math.max(0.5, light.z - target.z);
    this.uniforms.uSlant.value.set((light.x - target.x) / z, (light.y - target.y) / z);
  }
}

export const castShadowGlsl = /* glsl */ `
  uniform vec4 uCast[${castPoints * castChains}];
  uniform vec2 uSlant;
  uniform float uSoft, uShade;

  // The shade on level ground at a height, leaving out one link of the chains
  // (the wheel must not darken itself).
  float castShadeOn(vec2 at, float ground, int skip) {
    float most = 0.0;
    for (int i = 0; i < ${castPoints * castChains - 1}; i++) {
      if (i == ${castPoints - 1} || i == skip) continue;
      vec4 a = uCast[i];
      vec4 b = uCast[i + 1];
      a.z = max(a.z - ground, 0.0);
      b.z = max(b.z - ground, 0.0);
      vec2 pa = a.xy - uSlant * a.z;
      vec2 ab = b.xy - uSlant * b.z - pa;
      float t = clamp(dot(at - pa, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
      float high = mix(a.z, b.z, t);
      float wide = mix(a.w, b.w, t);
      float blur = 0.035 + uSoft * high;
      float d = distance(at, pa + ab * t);
      float cover = 1.0 - smoothstep(max(wide - blur, 0.0), wide + blur, d);
      // Once the blur is wider than the object, the middle fades as well.
      cover *= clamp(wide / blur * 0.8 + 0.12, 0.0, 1.0) * step(0.001, wide);
      most = max(most, cover);
    }
    return most * uShade;
  }
  float castShade(vec2 at) {
    return castShadeOn(at, 0.0, -1);
  }
`;
