import * as THREE from "three";
import { potHeight, potRadius, potRidges, type PotState } from "./pot-shape";

/** Where the wheel stands, and the ring the pencil draws on it. */
export const potCentre = new THREE.Vector2(2.3, 8.4);
export const ringRadius = 1.78;
/** The pencil works at the pot's right side, a little to the front. */
export const handAngle = -0.42;
const startRadius = 0.82;
const spiralTurns = 1.5;
const potTurns = 4;

/** Shares of the line: across the paper, round the ring, inwards, up the pot. */
export const ringFrom = 0.27;
const spiralFrom = 0.46;
export const potFrom = 0.6;

export type LineState = PotState & {
  /** How much of the line has been drawn, 0 to 1. */
  drawn: number;
  /** How far the wheel stands above the paper. */
  wheel: number;
  /** 0 is round, 1 is flat like a cut-out. */
  flat: number;
};

const { clamp, lerp } = THREE.MathUtils;

/**
 * The one line, from the point where the pencil touches down to the top of the
 * pot. On the wheel the pencil stays still and the wheel turns under it, so what
 * is already drawn moves on while the tip and the end of the line stay together.
 */
export class LinePath {
  private readonly flow: THREE.CatmullRomCurve3;
  /** Turns even progress into a pace that slows down on tight curves. */
  private readonly pace: Float32Array;

  constructor(start: THREE.Vector2) {
    const p = (x: number, y: number) => new THREE.Vector3(x, y, 0);
    const edge = this.ringPoint(0, new THREE.Vector3());
    this.flow = new THREE.CatmullRomCurve3(
      [
        p(start.x, start.y),
        p(start.x + 1.5, start.y - 0.35),
        p(start.x + 3.5, start.y + 0.5),
        p(3.5, 0.4),
        p(2.2, 1.9),
        p(1.7, 3.2),
        p(2.7, 4.2),
        p(3.9, 3.6),
        p(3.5, 2.6),
        p(2.9, 3.3),
        p(3.5, 5.3),
        p(edge.x - 0.02, edge.y - 1.1),
        p(edge.x, edge.y),
      ],
      false,
      "centripetal",
    );
    this.flow.arcLengthDivisions = 400;

    const steps = 600;
    const cost = new Float32Array(steps + 1);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      let effort = 1;
      if (u < ringFrom) {
        const e = 0.004;
        const at = (v: number, target: THREE.Vector3) =>
          this.flow.getPointAt(clamp(v / ringFrom, 0, 1), target);
        at(u - e, a);
        at(u, b);
        at(u + e, c);
        const turn = b.clone().sub(a).angleTo(c.sub(b));
        effort = 1 + Math.min(1.6, turn * 2.4);
      }
      cost[i] = (cost[i - 1] ?? 0) + effort;
    }
    const total = cost[steps] ?? 1;
    this.pace = cost.map((value) => value / total);
  }

  /** Even progress in, share of the line out. */
  paced(progress: number): number {
    const { pace } = this;
    const steps = pace.length - 1;
    let low = 0;
    let high = steps;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((pace[middle] ?? 0) <= progress) low = middle;
      else high = middle;
    }
    const a = pace[low] ?? 0;
    const b = pace[high] ?? 1;
    return (low + clamp((progress - a) / Math.max(b - a, 1e-6), 0, 1)) / steps;
  }

  private ringPoint(angle: number, target: THREE.Vector3) {
    return target.set(
      potCentre.x + Math.cos(handAngle + angle) * ringRadius,
      potCentre.y + Math.sin(handAngle + angle) * ringRadius,
      0,
    );
  }

  /** How far the wheel has turned under the pencil by this point of the line. */
  turned(u: number): number {
    const spiral = clamp((u - spiralFrom) / (potFrom - spiralFrom), 0, 1);
    const wall = clamp((u - potFrom) / (1 - potFrom), 0, 1);
    return (spiral * spiralTurns + wall * potTurns) * Math.PI * 2;
  }

  /** How high the wall has been pulled when the line has come this far. */
  wallTop(u: number): number {
    return clamp((u - potFrom) / (1 - potFrom), 0, 1) * potHeight;
  }

  /** A point of the line as it is now. `out` is the way its surface faces. */
  at(u: number, state: LineState, point: THREE.Vector3, out: THREE.Vector3) {
    out.set(0, 0, 1);
    if (u < ringFrom) {
      this.flow.getPointAt(clamp(u / ringFrom, 0, 1), point);
      return;
    }
    const { wheel } = state;
    if (u < spiralFrom) {
      // Once the ring is closed it turns with the wheel, like all that follows.
      const round = ((u - ringFrom) / (spiralFrom - ringFrom)) * Math.PI * 2;
      this.ringPoint(round - this.turned(state.drawn), point);
      point.z = wheel;
      return;
    }
    const angle = handAngle + this.turned(u) - this.turned(state.drawn);
    if (u < potFrom) {
      const t = (u - spiralFrom) / (potFrom - spiralFrom);
      const r = lerp(ringRadius, startRadius, t);
      point.set(potCentre.x + Math.cos(angle) * r, potCentre.y + Math.sin(angle) * r, wheel);
      return;
    }
    const z = this.wallTop(u);
    const r =
      potRadius(z, state) +
      potRidges(angle + this.turned(state.drawn), z, state.simple) +
      0.018;
    const deep = lerp(1, 0.045, state.flat);
    point.set(
      potCentre.x + Math.cos(angle) * r,
      potCentre.y + Math.sin(angle) * r * deep,
      wheel + z,
    );
    out.set(Math.cos(angle) * deep, Math.sin(angle), 0).normalize();
  }
}
