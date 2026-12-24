import { site } from "./site";
import type { Step } from "./services";

/** Copy for the landing, home, about, work and contact pages. */

/**
 * The landing story from section 6 of the brief. This is the text and still
 * pictures version. The 3D story will sit behind the same words.
 */
export type SceneId =
  | "mark"
  | "line"
  | "print"
  | "outdoor"
  | "media"
  | "events"
  | "screen"
  | "end";

export const scenes: readonly {
  id: SceneId;
  headline: string;
  /** Said instead when the visitor drew something on the first screen. */
  drawnHeadline?: string;
  line?: string;
  links?: readonly { label: string; href: string }[];
}[] = [
  {
    id: "mark",
    headline: "Every brand starts with a mark.",
    line: site.description,
  },
  {
    id: "line",
    headline: "Shaped by hand. Finished to the last detail.",
  },
  {
    id: "print",
    headline: "On the desk, on the shelf, in the hand.",
    links: [{ label: "See branding and print", href: "/services/branding-print" }],
  },
  {
    id: "outdoor",
    headline: "Seen from across the street.",
    drawnHeadline: "Your mark, high above the street.",
    links: [
      { label: "See outdoor advertising", href: "/services/outdoor-advertising" },
    ],
  },
  {
    id: "media",
    headline: "If your brand is the personality, advertising is the voice.",
    links: [{ label: "See media planning", href: "/services/media-planning" }],
  },
  {
    id: "events",
    headline: "Then we fill the room.",
    links: [
      { label: "See event management", href: "/services/event-management" },
    ],
  },
  {
    id: "screen",
    headline: "Built for screens. Shot on our own floor.",
    links: [
      { label: "See web design", href: "/services/web-design" },
      { label: "Rent The Floor", href: "/the-floor" },
    ],
  },
  { id: "end", headline: "What shall we draw for you?" },
];

/** Shown on the first screen only where drawing works. */
export const drawingHint = "Draw something. You'll see it again.";

export const home = {
  title: "Design, print, outdoor and events in Kolkata",
  description:
    "Logos, print, hoardings, media, events, websites and photography from one studio in Bhawanipur, Kolkata. Call us or start a project.",
  headline: "Design, print, outdoor and events, from one Kolkata studio.",
  work: "Selected work",
  services: "What we make",
  process: "How we work",
  brands: "Brands",
} as const;

export const process: readonly Step[] = [
  {
    title: "Listen",
    text: "You talk, we take notes. We want to know what you sell, who buys it and what has not worked before.",
  },
  {
    title: "Sketch",
    text: "We draw ideas quickly, in pencil. You choose a direction while it is still easy to change.",
  },
  {
    title: "Make",
    text: "We finish the design and produce it. It might be print, a sign, a stage or a screen.",
  },
  {
    title: "Launch",
    text: "It goes out into the world. We check that what people see is what we drew.",
  },
];

export const about = {
  title: "About us",
  description:
    "HB Designs, the mark maker. An advertising and design agency in Bhawanipur, Kolkata, since 2000.",
  headline: "We make marks. We have since 2000.",
  opening: `${site.name} has been an advertising and design agency in Kolkata since ${site.established}. We help small businesses make a strong first impression, and larger ones run campaigns from concept to delivery. Both get the same attention to detail.`,
  craft: {
    title: "The little things make the difference",
    text: [
      "A potter does not finish a pot by adding things. It gets better with small corrections, one turn at a time, until nothing sticks out.",
      "We work the same way. We move a letter by a hair. We print a colour, look at it in daylight and print it again. Most people will never notice any one of these changes. They just feel that the whole thing is right.",
    ],
  },
  name: {
    title: "Why the mark maker?",
    text: [
      "Pick up an ordinary pencil and look near the end. You will probably find two letters: HB. It is the grade in the middle, hard enough to stay sharp and soft enough to leave a clear line.",
      "We share the letters, and we like the idea. Every logo, hoarding and stage we make began as a mark on paper. That is the job: to make a mark for you, and to make it one that people remember.",
    ],
  },
  since: {
    title: `Since ${site.established}`,
    text: "The line started then. We are still drawing it.",
  },
  team: "The team",
  visit: "Come and see us",
} as const;

export const workPage = {
  title: "Our work",
  description:
    "Logos, print, hoardings, events, websites and photography by HB Designs, an advertising and design agency in Kolkata.",
  headline: "Marks we have made.",
  empty: {
    title: "We are still hanging the pictures.",
    text: "Our projects will be shown here soon. Until then, call us and we'll talk you through work like yours.",
    kinds: "What we make",
  },
} as const;

export const contact = {
  title: "Contact",
  description:
    "Call or WhatsApp HB Designs, send an enquiry, or visit the office in Bhawanipur, Kolkata.",
  headline: "Tell us what you need to say.",
  intro:
    "Calling is quickest. If you would rather write, the form below comes straight to us.",
  consent: "You may contact me about this enquiry.",
} as const;

export const notFoundPage = {
  title: "Page not found",
  headline: "This page has been erased.",
  text: "Or it was never drawn. Either way, there is nothing here now.",
} as const;
