/**
 * The shape of the landing story. Everything on screen is worked out from one
 * number, the progress from 0 to 1, so these ranges are the only timetable.
 */
export const sceneRanges = {
  mark: [0, 0.12],
  line: [0.12, 0.24],
  print: [0.24, 0.38],
  outdoor: [0.38, 0.54],
  media: [0.54, 0.66],
  events: [0.66, 0.78],
  screen: [0.78, 0.9],
  end: [0.9, 1],
} as const;

/** How far the 3D story is built. The still sections carry on from here. */
export const builtTo = sceneRanges.mark[1];

/** Length of the whole story, in hundredths of the screen's height. */
export const storyLength = { wide: 900, phone: 600 } as const;

export type Tier = "high" | "medium" | "low";
export type StartingTier = Tier | "still";

/** What each tier is allowed to spend. */
export const tierSettings = {
  high: { pixelRatio: 2, shadowMap: 2048, strokeMap: 2048, texture: 1024, detail: 1 },
  medium: { pixelRatio: 1.5, shadowMap: 1024, strokeMap: 1536, texture: 1024, detail: 0.7 },
  low: { pixelRatio: 1, shadowMap: 0, strokeMap: 1024, texture: 512, detail: 0.45 },
} as const satisfies Record<Tier, object>;

export type TierSettings = (typeof tierSettings)[Tier];

export const lowerTier: Record<Tier, StartingTier> = {
  high: "medium",
  medium: "low",
  low: "still",
};
