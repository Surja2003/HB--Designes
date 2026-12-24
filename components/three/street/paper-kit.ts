import * as THREE from "three";

/** How a piece arrives. */
export type Fold = {
  /** The way it lies before it stands up, on the ground plan (x, z). */
  lean: readonly [number, number];
  /** When it starts, from 0 to 1 of the street standing up. Below 0: always up. */
  start: number;
  /** Comes down from above on its strings, as the clouds do. */
  drops?: boolean;
};

/** What a piece is made of, for the light. Card and plaster are 0. */
export const gloss = { card: 0, rubber: 0.25, paint: 1, glass: 2, chrome: 3 } as const;

export const standing: Fold = { lean: [0, -1], start: -1 };

/** Cut card is white inside, whatever is printed on its face. */
export const cutEdge = "#F7F3E9";

type Point = readonly [number, number, number];
type Glow = {
  /** When this window lights up, from 0 to 1 of the evening. */
  at: number;
  /** How bright it gets. */
  power: number;
};
type BoxLook = { edge?: string; glow?: Glow };

const cache = new Map<string, THREE.Color>();
function ink(name: string): THREE.Color {
  let found = cache.get(name);
  if (!found) {
    found = new THREE.Color(name);
    cache.set(name, found);
  }
  return found;
}

/**
 * Scissors and glue. Collects pieces of card into one shape, so a whole street
 * is a single thing for the graphics chip to draw.
 */
export class PaperKit {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly colour: number[] = [];
  private readonly folds: number[] = [];
  private readonly extra: number[] = [];
  private readonly shines: number[] = [];

  /** See `gloss`. Holds for every piece until it is changed. */
  shine: number = gloss.card;

  fold: Fold = standing;
  private readonly frame = new THREE.Matrix4();
  private readonly turned = new THREE.Matrix3();
  private readonly v = new THREE.Vector3();
  private readonly n = new THREE.Vector3();

  /** Where the next pieces go, and which way they face. */
  place(x: number, y: number, z: number, turn = 0, tilt = 0, roll = 0) {
    this.frame.makeRotationFromEuler(new THREE.Euler(tilt, turn, roll, "YXZ")).setPosition(x, y, z);
    this.turned.setFromMatrix4(this.frame);
    return this;
  }

  /** Builds something in a place of its own, then comes back. */
  within(
    [x, y, z]: Point,
    [turn, tilt, roll]: Point,
    build: () => void,
  ) {
    const before = this.frame.clone();
    const inner = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(tilt, turn, roll, "YXZ"))
      .setPosition(x, y, z);
    this.frame.multiply(inner);
    this.turned.setFromMatrix4(this.frame);
    build();
    this.frame.copy(before);
    this.turned.setFromMatrix4(this.frame);
  }

  private vertex(p: Point, n: THREE.Vector3, colour: THREE.Color, u: number, v: number, glow?: Glow) {
    this.v.set(p[0], p[1], p[2]).applyMatrix4(this.frame);
    this.position.push(this.v.x, this.v.y, this.v.z);
    this.normal.push(n.x, n.y, n.z);
    this.colour.push(colour.r, colour.g, colour.b);
    const { lean, start, drops } = this.fold;
    this.folds.push(lean[0], lean[1], start, drops ? 1 : 0);
    this.extra.push(u, v, glow?.at ?? 0, glow?.power ?? 0);
    this.shines.push(this.shine);
  }

  /** Four corners, anticlockwise as seen from the front. */
  quad(a: Point, b: Point, c: Point, d: Point, colour: string, glow?: Glow) {
    const n = this.n
      .set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .cross(this.v.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]))
      .normalize()
      .applyMatrix3(this.turned)
      .clone();
    const paint = ink(colour);
    this.vertex(a, n, paint, 0, 0, glow);
    this.vertex(b, n, paint, 1, 0, glow);
    this.vertex(c, n, paint, 1, 1, glow);
    this.vertex(a, n, paint, 0, 0, glow);
    this.vertex(c, n, paint, 1, 1, glow);
    this.vertex(d, n, paint, 0, 1, glow);
  }

  /** Four corners with a direction each, for skins that curve. */
  smooth(corners: readonly Point[], normals: readonly Point[], colour: string, glow?: Glow) {
    const paint = ink(colour);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const n = normals[i] as Point;
      this.n.set(n[0], n[1], n[2]).applyMatrix3(this.turned).normalize();
      this.vertex(corners[i] as Point, this.n, paint, i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0, glow);
    }
  }

  /** A box by its middle at the foot: x, y of the base, z of the middle. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, look: BoxLook = {}) {
    const [l, r, b, t, k, f] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    const edge = look.edge ?? colour;
    this.quad([l, b, f], [r, b, f], [r, t, f], [l, t, f], colour, look.glow);
    this.quad([r, b, k], [l, b, k], [l, t, k], [r, t, k], colour, look.glow);
    this.quad([r, b, f], [r, b, k], [r, t, k], [r, t, f], edge);
    this.quad([l, b, k], [l, b, f], [l, t, f], [l, t, k], edge);
    this.quad([l, t, f], [r, t, f], [r, t, k], [l, t, k], edge);
    this.quad([l, b, k], [r, b, k], [r, b, f], [l, b, f], edge);
  }

  /** A strip of card between two points, for lattice, wires and railings. */
  beam(from: Point, to: Point, thick: number, colour: string, deep = thick) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const flat = Math.hypot(dx, dy);
    if (Math.abs(dz) > flat) {
      const side = thick / 2;
      const p = (q: Point, x: number, y: number): Point => [q[0] + x, q[1] + y, q[2]];
      for (const [x, y, x2, y2] of [
        [-side, side, side, side], [side, side, side, -side],
        [side, -side, -side, -side], [-side, -side, -side, side],
      ] as const) {
        this.quad(p(from, x, y), p(to, x, y), p(to, x2, y2), p(from, x2, y2), colour);
      }
      return;
    }
    const nx = (-dy / flat) * (thick / 2);
    const ny = (dx / flat) * (thick / 2);
    const z = deep / 2;
    const c = (q: Point, s: number, k: number): Point => [q[0] + nx * s, q[1] + ny * s, q[2] + k * z];
    this.quad(c(from, -1, 1), c(to, -1, 1), c(to, 1, 1), c(from, 1, 1), colour);
    this.quad(c(to, -1, -1), c(from, -1, -1), c(from, 1, -1), c(to, 1, -1), colour);
    this.quad(c(from, 1, 1), c(to, 1, 1), c(to, 1, -1), c(from, 1, -1), colour);
    this.quad(c(to, -1, 1), c(from, -1, 1), c(from, -1, -1), c(to, -1, -1), colour);
  }

  /**
   * A shape cut from card, printed on its face and white along the cut. The
   * back is at z, the face at z + thick.
   */
  card(shape: THREE.Shape, z: number, thick: number, colour: string, edge = cutEdge, curve = 6, back = false) {
    const outline = shape.extractPoints(curve);
    const rings = [outline.shape, ...outline.holes];
    const flat = THREE.ShapeUtils;
    if (flat.isClockWise(outline.shape)) outline.shape.reverse();
    outline.holes.forEach((hole) => {
      if (!flat.isClockWise(hole)) hole.reverse();
    });
    // A closed ring ends where it began. The extra point would shift every
    // corner after it, and fill the openings in.
    for (const ring of rings) {
      const [first] = ring;
      const last = ring.at(-1);
      if (first && last && ring.length > 3 && first.distanceToSquared(last) < 1e-10) ring.pop();
    }
    const points = rings.flat();
    const paint = ink(colour);
    const front = new THREE.Vector3(0, 0, 1).applyMatrix3(this.turned).normalize();
    const behind = front.clone().negate();
    for (const [i, j, k] of flat.triangulateShape(outline.shape, outline.holes)) {
      const three = [points[i as number], points[j as number], points[k as number]] as THREE.Vector2[];
      for (const p of three) this.vertex([p.x, p.y, z + thick], front, paint, p.x, p.y);
      if (back) for (const p of three.reverse()) this.vertex([p.x, p.y, z], behind, paint, p.x, p.y);
    }
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i] as THREE.Vector2;
        const b = ring[(i + 1) % ring.length] as THREE.Vector2;
        if (a.distanceToSquared(b) < 1e-8) continue;
        this.quad([a.x, a.y, z], [b.x, b.y, z], [b.x, b.y, z + thick], [a.x, a.y, z + thick], edge);
      }
    }
  }

  /** An upright round: water tanks, lamp heads, wheels when tilted. */
  drum(x: number, y: number, z: number, r: number, h: number, colour: string, sides = 12, top = r, lid = colour, glow?: Glow) {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const b = ((i + 1) / sides) * Math.PI * 2;
      const at = (angle: number, radius: number, high: number): Point => [
        x + Math.sin(angle) * radius, high, z + Math.cos(angle) * radius,
      ];
      const out = (angle: number): Point => [Math.sin(angle), (r - top) / Math.max(0.01, h), Math.cos(angle)];
      this.smooth([at(a, r, y), at(b, r, y), at(b, top, y + h), at(a, top, y + h)], [out(a), out(b), out(b), out(a)], colour);
      const flat = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]] as const;
      this.smooth([[x, y + h, z], at(a, top, y + h), at(b, top, y + h), [x, y + h, z]], flat, lid, glow);
    }
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const put = (name: string, list: number[], size: number) =>
      geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size));
    put("position", this.position, 3);
    put("normal", this.normal, 3);
    put("color", this.colour, 3);
    put("fold", this.folds, 4);
    put("extra", this.extra, 4);
    put("shine", this.shines, 1);
    return geometry;
  }
}

/** A rectangle, ready to have holes cut in it. */
export function sheet(l: number, b: number, w: number, h: number): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(l, b);
  shape.lineTo(l + w, b);
  shape.lineTo(l + w, b + h);
  shape.lineTo(l, b + h);
  shape.closePath();
  return shape;
}

export function polygon(points: readonly (readonly [number, number])[]): THREE.Shape {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

/** An opening with a flat or a round head. */
export function opening(x: number, y: number, w: number, h: number, round: boolean): THREE.Path {
  const path = new THREE.Path();
  const r = w / 2;
  path.moveTo(x - r, y);
  if (round) {
    path.lineTo(x - r, y + h - r);
    path.absarc(x, y + h - r, r, Math.PI, 0, true);
  } else {
    path.lineTo(x - r, y + h);
    path.lineTo(x + r, y + h);
  }
  path.lineTo(x + r, y);
  path.closePath();
  return path;
}
