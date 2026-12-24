/**
 * The shape of the clay pot, written once for JavaScript (the line and the
 * shadow follow it) and once for the graphics chip (the clay itself). The two
 * must always say the same thing.
 *
 * Heights run from 0 at the wheel to `potHeight`. The potter pulls the wall up:
 * it exists only as far as `top`, narrow and straight there, and swells into its
 * final curve below. `simple` turns the finished pot into a clean symbol.
 */
export const potHeight = 3.3;
export const youngRadius = 0.82;
export const wallThickness = 0.12;

export type PotState = {
  /** How far up the wall has been pulled. */
  top: number;
  /** 0 while it is being made, 1 when the curve is finished. */
  done: number;
  /** 0 is a clay pot, 1 is a symbol. */
  simple: number;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The finished pot: a foot, a full belly, a narrow neck and an open lip. */
function curve(h: number): number {
  const belly = 0.72 + 0.72 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, h * 1.18 + 0.02))), 0.8);
  const neck = 0.6 + 0.34 * smooth(0.84, 1, h) ** 1.4;
  return mix(belly, neck, smooth(0.6, 0.83, h));
}

/**
 * The symbol: the clay pot's own outline, tidied. The belly becomes a true
 * circle, and it runs into the same waisted neck and the same opening lip.
 */
function symbol(h: number): number {
  const z = h * potHeight;
  const round = Math.sqrt(Math.max(0.0001, 1.42 * 1.42 - (z - 1.2) ** 2));
  const neck = 0.58 + 0.36 * smooth(0.82, 1.02, h) ** 1.25;
  return mix(round, neck, smooth(0.56, 0.82, h));
}

export function potRadius(z: number, { top, done, simple }: PotState): number {
  const h = clamp01(z / potHeight);
  const swell = Math.max(smooth(0.1, 1.5, top - z), done);
  return mix(mix(youngRadius, curve(h), swell), symbol(h), simple);
}

/**
 * The potter's fingers leave soft ridges that climb as the wheel turns. The line
 * has to ride over them, or the clay would swallow it. `turned` is the angle on
 * the pot itself, so it includes how far the wheel has gone round.
 */
export function potRidges(turned: number, z: number, simple: number): number {
  return (
    (1 - simple) *
    (0.01 * Math.sin(z * 15 - turned) +
      0.012 * Math.sin(turned * 2 + z * 1.3) +
      0.008 * Math.sin(turned * 3 - z * 2.1))
  );
}

export const potShapeGlsl = /* glsl */ `
  const float POT_H = ${potHeight.toFixed(4)};
  uniform float uTop, uDone, uSimple;

  float potCurve(float h) {
    float belly = 0.72 + 0.72 * pow(max(0.0, sin(3.14159265 * min(1.0, h * 1.18 + 0.02))), 0.8);
    float neck = 0.6 + 0.34 * pow(smoothstep(0.84, 1.0, h), 1.4);
    return mix(belly, neck, smoothstep(0.6, 0.83, h));
  }
  float potSymbol(float h) {
    float z = h * POT_H;
    float round_ = sqrt(max(0.0001, 2.0164 - (z - 1.2) * (z - 1.2)));
    float neck = 0.58 + 0.36 * pow(smoothstep(0.82, 1.02, h), 1.25);
    return mix(round_, neck, smoothstep(0.56, 0.82, h));
  }
  float potRadius(float z) {
    float h = clamp(z / POT_H, 0.0, 1.0);
    float swell = max(smoothstep(0.1, 1.5, uTop - z), uDone);
    return mix(mix(${youngRadius.toFixed(4)}, potCurve(h), swell), potSymbol(h), uSimple);
  }
  float ridges(float a, float z) {
    return (1.0 - uSimple) * (0.010 * sin(z * 15.0 - a) + 0.012 * sin(a * 2.0 + z * 1.3)
                            + 0.008 * sin(a * 3.0 - z * 2.1));
  }
`;
