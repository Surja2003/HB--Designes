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
};
