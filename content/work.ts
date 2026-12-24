import { unconfirmed, type Fact } from "@/lib/facts";

export const workFilters = [
  "All",
  "Logos",
  "Print",
  "Outdoor",
  "Events",
  "Web",
  "Photography",
] as const;

export type WorkFilter = (typeof workFilters)[number];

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
