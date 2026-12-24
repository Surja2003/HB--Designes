import { Vector3 } from "three";

/** What the lens looks at. The world sets it, and the effects pass reads it. */
export const focus = {
  point: new Vector3(),
  /** How far in front and behind stays sharp. */
  depth: 6,
  /** Strength of the blur. 0 switches the lens off. */
  blur: 0,
  /** Darkening towards the corners. White paper needs far less than slate. */
  corners: 0.3,
  /** How much film grain there is, 0 to 1. */
  speck: 1,
};

/**
 * How the picture is finished. The effects load separately, and once they are
 * here they do the drawing. Until then, and on every other tier, it is drawn as
 * it is.
 */
export const finish: { draw: ((seconds: number) => void) | null } = { draw: null };
