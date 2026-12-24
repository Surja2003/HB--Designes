import { unconfirmed, type Fact } from "@/lib/facts";

/**
 * Facts about the business. The phone number, office address and email appear
 * here and nowhere else in the code.
 */
const phone = "9062175055";

export const site = {
  name: "HB Designs",
  tagline: "the mark maker",
  description:
    "HB Designs is an advertising and design agency in Kolkata, making marks since 2000.",
  established: 2000,

  phone: {
    display: phone,
    href: `tel:+91${phone}`,
  },
  whatsapp: {
    display: phone,
    href: `https://wa.me/91${phone}`,
  },
  email: {
    display: "himadribasu1970@gmail.com",
    href: "mailto:himadribasu1970@gmail.com",
  },
  office: {
    street: "1A, Madan Pal Lane",
    area: "Bhawanipur",
    city: "Kolkata",
    postcode: "700025",
  },
} as const;

/**
 * Open questions for the client: section 11 of the brief. Each one is also in
 * CONFIRM.md. The brands and events themselves are listed in work.ts.
 */
export const openFacts: Record<
  | "domain"
  | "logoFile"
  | "hours"
  | "social"
  | "team"
  | "clientLogos"
  | "eventPhotos"
  | "events",
  Fact<string>
> = {
  domain: unconfirmed("Exact name of the new .design domain"),
  logoFile: unconfirmed("The original vector logo file"),
  hours: unconfirmed("Working hours, to be supplied"),
  social: unconfirmed("Social media links, to be supplied"),
  team: unconfirmed("Team names and photos, to be supplied"),
  clientLogos: unconfirmed(
    "Permission to show each client logo, and what HB Designs did for each",
  ),
  eventPhotos: unconfirmed(
    "Permission to publish event photos that show performers or other recognisable people",
  ),
  events: unconfirmed("Which events HB Designs managed"),
};

export type NavItem = { label: string; href: string };

export const homeHref = "/home";
export const enquiryHref = "/contact#enquiry";

export const mainNav: readonly NavItem[] = [
  { label: "Work", href: "/work" },
  { label: "Services", href: "/services" },
  { label: "The Floor", href: "/the-floor" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const legalNav: readonly NavItem[] = [
  { label: "Privacy", href: "/privacy" },
];
