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

/** Open questions for the client. Each one is also listed in CONFIRM.md. */
export const openFacts: {
  hours: Fact<string>;
  social: Fact<string>;
  team: Fact<string>;
} = {
  hours: unconfirmed("Working hours, to be supplied"),
  social: unconfirmed("Social media links, to be supplied"),
  team: unconfirmed("Team names and photos, to be supplied"),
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
