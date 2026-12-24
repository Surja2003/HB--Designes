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

export type StoryScene = keyof typeof sceneRanges;

/** The scenes in 3D, in order. All eight are built. */
export const builtScenes = [
  "mark",
  "line",
  "print",
  "outdoor",
  "media",
  "events",
  "screen",
  "end",
] as const satisfies readonly StoryScene[];

/** How far the 3D story is built. */
export const builtTo = sceneRanges.end[1];

/** From here on the story is at its end, so the bottom bar may come back. */
export const storyEnding = sceneRanges.end[0] + 0.04;

/** When each scene's words are on the screen. */
const wordsOn: Record<StoryScene, readonly [from: number, to: number]> = {
  mark: [-1, 0.13],
  line: [0.166, 0.247],
  print: [0.276, 0.376],
  outdoor: [0.482, 0.535],
  media: [0.565, 0.655],
  events: [0.69, 0.775],
  screen: [0.81, 0.895],
  end: [0.94, 2],
};

/**
 * How visible a scene's words are, from 0 to 1. The page fades them by this, and
 * the picture keeps clear of them by the same amount.
 */
export function wordsSeen(scene: StoryScene, progress: number): number {
  const [from, to] = wordsOn[scene];
  const seen = Math.min((progress - from) * 90, (to - progress) * 90);
  // The last sliver of a fade only shows as a ghost, so it is simply gone.
  if (seen < 0.04) return 0;
  return Math.round(Math.min(1, seen) * 100) / 100;
}

/** Length of the whole story, in hundredths of the screen's height. */
export const storyLength = { wide: 900, phone: 600 } as const;

export type Tier = "high" | "medium" | "low" | "lowest";
export type StartingTier = Tier | "still";

/** What each tier is allowed to spend. */
export const tierSettings = {
  high: { pixelRatio: 1.5, shadowMap: 2048, strokeMap: 2048, texture: 1024, detail: 1 },
  medium: { pixelRatio: 1.25, shadowMap: 1024, strokeMap: 1536, texture: 1024, detail: 0.7 },
  low: { pixelRatio: 1, shadowMap: 0, strokeMap: 1024, texture: 512, detail: 0.45 },
  /** For the slowest devices: fewer pixels, so the story still moves. */
  lowest: { pixelRatio: 0.6, shadowMap: 0, strokeMap: 768, texture: 512, detail: 0.35 },
} as const satisfies Record<Tier, object>;

export type TierSettings = (typeof tierSettings)[Tier];

export const lowerTier: Record<Tier, Tier> = {
  high: "medium",
  medium: "low",
  low: "lowest",
  // The story always runs. The slowest tier stays where it is.
  lowest: "lowest",
};
