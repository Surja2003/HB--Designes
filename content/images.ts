import { showUnconfirmed } from "@/lib/facts";

/**
 * Every picture the site needs. `src` stays null until the client supplies the
 * file. Put the file in /public/images, set `src`, and write `alt`.
 * Each id is also listed in ASSETS.md.
 */
export type SiteImage = {
  id: string;
  label: string;
  width: number;
  height: number;
  src: string | null;
  alt: string;
};

const pending = (
  id: string,
  label: string,
  width: number,
  height: number,
): SiteImage => ({ id, label, width, height, src: null, alt: "" });

export const images = {
  floorWide: pending("floor-wide", "The Floor, wide studio photo", 2400, 1200),
  floorMakeup: pending("floor-makeup", "Make-up room photo", 1600, 1200),
  floorTerrace: pending("floor-terrace", "Open terrace photo", 1600, 1200),
  workLogo: pending("work-logo", "Logo project photo", 1600, 1600),
  workPrint: pending("work-print", "Print project photo", 1600, 2000),
  workOutdoor: pending("work-outdoor", "Hoarding photo", 2400, 1350),
  workEvent: pending("work-event", "Event stage photo", 2400, 1350),
  workWeb: pending("work-web", "Website project screen", 2400, 1500),
  workPhotography: pending("work-photography", "Product photo", 1600, 2000),
  portrait: pending("portrait-01", "Digital portrait", 1600, 2000),
  portrait2: pending("portrait-02", "Digital portrait", 1600, 2000),
  portrait3: pending("portrait-03", "Digital portrait", 1600, 2000),
  portrait4: pending("portrait-04", "Digital portrait", 1600, 2000),
  portrait5: pending("portrait-05", "Digital portrait", 1600, 2000),
  team: pending("team-01", "Team member photo", 1200, 1500),
} as const satisfies Record<string, SiteImage>;

/** False for a picture still to be supplied, in a build that hides those. */
export function hasImage(image: SiteImage): boolean {
  return image.src !== null || showUnconfirmed;
}
