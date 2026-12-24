import { unconfirmed, type Fact } from "@/lib/facts";
import { images, type SiteImage } from "./images";

/** Each kind of work, and how it is written in the address bar. */
export const projectTypes = {
  Logos: "logos",
  Print: "print",
  Outdoor: "outdoor",
  Events: "events",
  Web: "web",
  Photography: "photography",
} as const;

export type ProjectType = keyof typeof projectTypes;

export type Project = {
  slug: string;
  title: string;
  type: ProjectType;
  client: string;
  /** What HB Designs did, in one or two sentences. */
  did: string;
  /** What came of it, in words. No numbers unless the client supplies them. */
  result: string;
  cover: SiteImage;
  images: readonly SiteImage[];
};

/**
 * Placeholders. They hold the shape of the page until the client supplies real
 * projects, and none of them appears in production. To publish one, replace
 * every field and set `confirmed: true`.
 */
const placeholder = (
  slug: string,
  title: string,
  type: ProjectType,
  cover: SiteImage,
): Fact<Project> =>
  unconfirmed({
    slug,
    title,
    type,
    client: "Client name, to be supplied",
    did: "What HB Designs did, to be supplied",
    result: "The result in words, to be supplied",
    cover,
    images: [cover],
  });

export const projects: readonly Fact<Project>[] = [
  placeholder("outdoor-project", "Outdoor project", "Outdoor", images.workOutdoor),
  placeholder("logo-project", "Logo project", "Logos", images.workLogo),
  placeholder("print-project", "Print project", "Print", images.workPrint),
  placeholder("event-project", "Event project", "Events", images.workEvent),
  placeholder("web-project", "Web project", "Web", images.workWeb),
  placeholder(
    "photography-project",
    "Photography project",
    "Photography",
    images.workPhotography,
  ),
];

export type Brand = {
  name: string;
  /** Set for names that are not in English, so screen readers say them properly. */
  lang?: "bn";
};

/**
 * Names on the brochure's logo page, spelled as shown there. The page has no
 * caption, so we do not know what HB Designs did for each one. Never describe
 * these as "logos we designed" until the client says so. See CONFIRM.md.
 */
export const brands: readonly Fact<Brand>[] = [
  { name: "Citi Mart" },
  { name: "Mega Shop" },
  { name: "Aquatica" },
  { name: "Kartica Racing Circuit" },
  { name: "Baazar Kolkata" },
  { name: "Vishal Garments" },
  { name: "Spice Garden" },
  { name: "Curio-city" },
  { name: "Orko's" },
  { name: "La Lingerie" },
  { name: "যাচ্ছি", lang: "bn" as const },
  { name: "City Shop" },
  { name: "Ramans" },
  { name: "Bazaar India" },
  { name: "Bharatiya Loksanskriti Utsav" },
  { name: "Unix" },
  { name: "The Gariahaat Mall" },
  { name: "Chirag" },
  { name: "Rendezvous" },
  { name: "Fashion Mart" },
  { name: "Chilli Garlic" },
  { name: "Pink Bunnies" },
  { name: "KLH" },
  { name: "Rhino TMT Bar" },
  { name: "Smithy Group" },
  { name: "The Lake Land Country Club" },
  { name: "Arcvac Speciality Steels" },
  { name: "King Lal" },
  { name: "SRFTI" },
  { name: "Biswa Bangla" },
  { name: "Ogo Badhu Sundari" },
].map((brand) => unconfirmed<Brand>(brand));

/** Events named in the brochure. We do not yet know which ones HB Designs ran. */
export const events: readonly Fact<string>[] = [
  unconfirmed("Bharatiya Lok Sanskriti Utsav"),
  unconfirmed("Viva Show"),
];
