/**
 * What the visitor has drawn. The points live here, in memory, for as long as
 * the page is open. They are never stored or sent anywhere.
 */
export type StrokePoint = {
  x: number;
  y: number;
  /** Half the width of the line here. */
  width: number;
  /** 0 to 1. Pressing harder leaves more graphite. */
  pressure: number;
};

const maxPoints = 9000;

export class Drawing {
  /** Each stroke in the order it was drawn. Scene 4 repaints them the same way. */
  readonly strokes: StrokePoint[][] = [];
  /** Goes up when old points are removed, so the picture is redrawn in full. */
  generation = 0;
  private total = 0;
  /** How far the pencil has travelled on the paper. */
  private length = 0;
  private open = false;

  get isEmpty() {
    return this.total < 2;
  }

  /**
   * Enough to call a drawing. A mouse that only crossed the page leaves a
   * stray line, and that should not go up on a hoarding.
   */
  get isWorthShowing() {
    return this.length > 3.2;
  }

  /** Changes whenever the drawing does. */
  get version() {
    return `${this.generation} ${this.total}`;
  }

  lift() {
    this.open = false;
  }

  add(point: StrokePoint) {
    let stroke = this.strokes.at(-1);
    if (!this.open || !stroke) {
      stroke = [];
      this.strokes.push(stroke);
      this.open = true;
    }
    const last = stroke.at(-1);
    if (last && Math.hypot(last.x - point.x, last.y - point.y) < 0.018) return;
    if (last) this.length += Math.hypot(last.x - point.x, last.y - point.y);
    stroke.push(point);
    this.total++;

    // Someone drawing for a very long time loses their oldest line first.
    if (this.total > maxPoints && this.strokes.length > 1) {
      this.total -= this.strokes.shift()?.length ?? 0;
      this.generation++;
    }
  }

  clear() {
    this.strokes.length = 0;
    this.total = 0;
    this.length = 0;
    this.open = false;
    this.generation++;
  }
}

/** The one drawing. It outlives a change of tier, and lost graphics. */
export const drawing = new Drawing();
