import type { Drawing } from "../drawing";

/**
 * How the visitor's drawing goes up on the hoarding: enlarged to fit, stroke by
 * stroke, in the order it was drawn. Plain sums, shared by the live street and
 * the recorded one.
 */

/** A point on the board, measured from its middle. */
export type Mark = { x: number; y: number; width: number };
export type Stroke = { marks: Mark[]; from: number; to: number };
/** Where the pencil is while it paints. */
export type Hand = { x: number; y: number; lift: number };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Fits the drawing to the board. It keeps its shape and its order. */
export function enlarge(drawing: Drawing, width: number, height: number): Mark[][] {
  const strokes = drawing.strokes.filter((stroke) => stroke.length > 1);
  const all = strokes.flat();
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const most = (values: number[]) => values.reduce((a, b) => Math.max(a, b), -Infinity);
  const fewest = (values: number[]) => values.reduce((a, b) => Math.min(a, b), Infinity);
  const size = { x: most(xs) - fewest(xs), y: most(ys) - fewest(ys) };
  const middle = { x: (most(xs) + fewest(xs)) / 2, y: (most(ys) + fewest(ys)) / 2 };
  const room = Math.min(width, height) * 0.13;
  const k = Math.min(
    (width - room * 2) / Math.max(size.x, 0.01),
    (height - room * 2) / Math.max(size.y, 0.01),
    6,
  );
  const least = width * height > 0 ? Math.sqrt(width * height) * 0.0088 : 0;
  return strokes.map((stroke) =>
    stroke.map((p) => ({
      x: (p.x - middle.x) * k,
      y: (p.y - middle.y) * k,
      width: clamp(p.width * k, least, least * 2.4),
    })),
  );
}

/** Long strokes take longer, and the hand moves over between them. */
export function inTime(all: Mark[][]): Stroke[] {
  const lengths = all.map((marks) => {
    let sum = 0;
    for (let i = 1; i < marks.length; i++) {
      const a = marks[i - 1] as Mark;
      const b = marks[i] as Mark;
      sum += Math.hypot(b.x - a.x, b.y - a.y);
    }
    return sum;
  });
  const weights = lengths.map((length) => 0.35 + length ** 0.8);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  // Moving between strokes never takes more than a third of the time.
  const hop = all.length > 1 ? Math.min(0.045, 0.33 / (all.length - 1)) : 0;
  const drawing = 1 - hop * (all.length - 1);
  let at = 0;
  return all.map((marks, i) => {
    const lasts = ((weights[i] ?? 0) / total) * drawing;
    const stroke = { marks, from: at, to: at + lasts };
    at += lasts + hop;
    return stroke;
  });
}

/** Where the tip is at a moment of the painting, from 0 to 1. */
export function handAt(strokes: readonly Stroke[], moment: number, out: Hand): Hand {
  const last = strokes.at(-1);
  if (!last) return out;
  const point = (stroke: Stroke, t: number) => {
    const f = clamp(t, 0, 1) * (stroke.marks.length - 1);
    const i = Math.min(stroke.marks.length - 1, Math.floor(f));
    const a = stroke.marks[i] as Mark;
    const b = stroke.marks[Math.min(stroke.marks.length - 1, i + 1)] as Mark;
    return [lerp(a.x, b.x, f - i), lerp(a.y, b.y, f - i)] as const;
  };
  for (let i = 0; i < strokes.length; i++) {
    const stroke = strokes[i] as Stroke;
    if (moment <= stroke.to || stroke === last) {
      const before = strokes[i - 1];
      if (moment >= stroke.from || !before) {
        const t = (moment - stroke.from) / Math.max(1e-6, stroke.to - stroke.from);
        [out.x, out.y] = point(stroke, t);
        out.lift = 0;
      } else {
        // In the air, from the end of one stroke to the start of the next.
        const t = (moment - before.to) / Math.max(1e-6, stroke.from - before.to);
        const a = point(before, 1);
        const b = point(stroke, 0);
        out.x = lerp(a[0], b[0], ease(t));
        out.y = lerp(a[1], b[1], ease(t));
        out.lift = Math.sin(t * Math.PI) * 0.7;
      }
      return out;
    }
  }
  return out;
}
