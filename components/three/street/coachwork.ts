import { gloss, type PaperKit } from "./paper-kit";

/**
 * Pressed and rounded bodies: cars, vans and trams. A body is a pile of rounded
 * outlines, one above the other, joined into one smooth skin.
 */
export type Level = {
  /** Height above the road. */
  y: number;
  /** Half its width. */
  half: number;
  /** Where the nose and the tail are. The nose is towards +z. */
  nose: number;
  tail: number;
  /** How round the corners are, seen from above. */
  corner: number;
  /** How far the nose and tail bulge in the middle. */
  bulge?: number;
};

export type Part = "nose" | "noseCorner" | "side" | "tailCorner" | "tail";
export type Skin = { colour: string; shine: number; glow?: { at: number; power: number } };

type Spot = { x: number; z: number };

const bends = 5;
const fronts = 6;

/** Rounded rectangles that all have the same number of points. */
function outline({ half, nose, tail, corner, bulge = 0 }: Level, stops: readonly number[]) {
  const r = Math.min(corner, half * 0.98, (nose - tail) * 0.49);
  const points: Spot[] = [];
  const parts: { part: Part; stop: number }[] = [];
  const add = (x: number, z: number, part: Part, stop = 0) => {
    points.push({ x, z });
    parts.push({ part, stop });
  };
  const swell = (x: number) => bulge * (1 - (x / Math.max(0.01, half)) ** 2);
  for (let i = 0; i < fronts; i++) {
    const x = -(half - r) + ((half - r) * 2 * i) / fronts;
    add(x, nose + swell(x), "nose", i);
  }
  for (let i = 0; i < bends; i++) {
    const a = (i / bends) * (Math.PI / 2);
    const x = half - r + Math.sin(a) * r;
    add(x, nose - r + Math.cos(a) * r + swell(x), "noseCorner", i);
  }
  const from = nose - r;
  const long = nose - tail - r * 2;
  stops.slice(0, -1).forEach((stop, i) => add(half, from - stop * long, "side", i));
  for (let i = 0; i < bends; i++) {
    const a = (i / bends) * (Math.PI / 2);
    const x = half - r + Math.cos(a) * r;
    add(x, tail + r - Math.sin(a) * r - swell(x), "tailCorner", bends - 1 - i);
  }
  for (let i = 0; i < fronts; i++) {
    const x = half - r - ((half - r) * 2 * i) / fronts;
    add(x, tail - swell(x), "tail", i);
  }
  for (let i = 0; i < bends; i++) {
    const a = (i / bends) * (Math.PI / 2);
    const x = -(half - r) - Math.sin(a) * r;
    add(x, tail + r - Math.cos(a) * r - swell(x), "tailCorner", i);
  }
  for (let i = stops.length - 1; i > 0; i--) add(-half, from - (stops[i] as number) * long, "side", i - 1);
  for (let i = 0; i < bends; i++) {
    const a = (i / bends) * (Math.PI / 2);
    const x = -(half - r) - Math.cos(a) * r;
    add(x, nose - r + Math.sin(a) * r + swell(x), "noseCorner", bends - 1 - i);
  }
  return { points, parts };
}

/**
 * Builds the skin. `stops` divides the sides, from 0 at the nose to 1 at the
 * tail, so doors and windows have edges to follow. `skin` says what each piece
 * is made of: `band` counts the levels from the bottom.
 */
export function body(
  kit: PaperKit,
  levels: readonly Level[],
  stops: readonly number[],
  skin: (band: number, part: Part, stop: number) => Skin,
) {
  const rings = levels.map((level) => outline(level, stops));
  const count = rings[0]?.points.length ?? 0;
  const at = (ring: number, i: number): [number, number, number] => {
    const k = Math.min(rings.length - 1, Math.max(0, ring));
    const spot = rings[k]?.points[(i + count) % count] as Spot;
    return [spot.x, levels[k]?.y ?? 0, spot.z];
  };
  // Smooth across the joins, from the neighbours all round.
  const normal = (ring: number, i: number): [number, number, number] => {
    const [ax, , az] = at(ring, i - 1);
    const [bx, , bz] = at(ring, i + 1);
    const [cx, cy, cz] = at(ring - 1, i);
    const [dx, dy, dz] = at(ring + 1, i);
    const along = [bx - ax, 0, bz - az] as const;
    const upward = [dx - cx, dy - cy, dz - cz] as const;
    const n: [number, number, number] = [
      upward[1] * along[2] - upward[2] * along[1],
      upward[2] * along[0] - upward[0] * along[2],
      upward[0] * along[1] - upward[1] * along[0],
    ];
    const size = Math.hypot(...n) || 1;
    return [-n[0] / size, -n[1] / size, -n[2] / size];
  };
  const before = kit.shine;
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let i = 0; i < count; i++) {
      const { part, stop } = rings[ring]?.parts[i] as { part: Part; stop: number };
      const look = skin(ring, part, stop);
      kit.shine = look.shine;
      kit.smooth(
        [at(ring, i), at(ring, i + 1), at(ring + 1, i + 1), at(ring + 1, i)],
        [normal(ring, i), normal(ring, i + 1), normal(ring + 1, i + 1), normal(ring + 1, i)],
        look.colour,
        look.glow,
      );
    }
  }
  kit.shine = before;
}

/** A round lamp in its chrome ring, facing +z. */
export function headlamp(kit: PaperKit, x: number, y: number, z: number, r: number, power = 1.5) {
  const before = kit.shine;
  kit.within([x, y, z], [0, Math.PI / 2, 0], () => {
    kit.shine = gloss.chrome;
    kit.drum(0, -0.05, 0, r * 1.22, 0.1, "#D9DCDE", 20, r * 1.1);
    kit.shine = gloss.glass;
    kit.drum(0, 0.03, 0, r, 0.045, "#F3F1E6", 20, r * 0.78, "#F3F1E6", { at: 0.12, power });
  });
  kit.shine = before;
}

/** A tyre with rounded shoulders, a chrome cap, and dark all round it. */
export function wheel(kit: PaperKit, x: number, z: number, r: number, wide: number, out: 1 | -1) {
  const before = kit.shine;
  kit.within([x, r, z], [0, 0, -out * (Math.PI / 2)], () => {
    kit.shine = gloss.rubber;
    kit.drum(0, -wide / 2, 0, r * 0.93, wide * 0.18, "#1B1C1E", 24, r);
    kit.drum(0, -wide * 0.32, 0, r, wide * 0.62, "#1B1C1E", 24);
    kit.drum(0, wide * 0.3, 0, r, wide * 0.2, "#1B1C1E", 24, r * 0.9, "#222326");
    kit.shine = gloss.chrome;
    kit.drum(0, wide * 0.5, 0, r * 0.6, 0.015, "#B9BDC0", 20, r * 0.56, "#8E9396");
    kit.drum(0, wide * 0.5, 0, r * 0.3, 0.05, "#D9DCDE", 16, r * 0.16);
  });
  kit.shine = before;
}
