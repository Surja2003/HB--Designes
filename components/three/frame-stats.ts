import type { Input, World } from "./world";

/** Filled in while developing, and read by the debug panel. */
export const frameStats = {
  ms: 0,
  calls: 0,
  triangles: 0,
  textures: 0,
  geometries: 0,
};

/** Lets the debug panel, which is always there, reach a story that may not be. */
export const debugLink: {
  input: Input | null;
  held: { current: number | null } | null;
  world: World | null;
} = { input: null, held: null, world: null };
