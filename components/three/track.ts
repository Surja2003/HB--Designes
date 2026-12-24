/**
 * A value that passes through marked points along the story. It speeds up and
 * slows down smoothly, and never swings past a mark, so the camera has no
 * sudden starts and no wobble.
 */
export type Track = readonly (readonly [at: number, value: number])[];

export function follow(track: Track, at: number): number {
  const last = track.length - 1;
  const first = track[0];
  const end = track[last];
  if (!first || !end) return 0;
  if (at <= first[0]) return first[1];
  if (at >= end[0]) return end[1];

  let i = 0;
  while (i < last - 1 && at > (track[i + 1]?.[0] ?? 1)) i++;
  const slope = (j: number) => {
    const a = track[j];
    const b = track[j + 1];
    return a && b ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
  };
  // Level at the ends and at every turning point, matched everywhere else.
  const bend = (j: number) => {
    if (j <= 0 || j >= last) return 0;
    const before = slope(j - 1);
    const after = slope(j);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const a = track[i] as readonly [number, number];
  const b = track[i + 1] as readonly [number, number];
  const h = b[0] - a[0];
  const t = (at - a[0]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * a[1] +
    (t3 - 2 * t2 + t) * h * bend(i) +
    (-2 * t3 + 3 * t2) * b[1] +
    (t3 - t2) * h * bend(i + 1)
  );
}
