/**
 * The six services. Headlines and lists come from section 9 of the brief.
 * Body copy, steps and questions are added with the service pages.
 */
export type ServiceSlug =
  | "branding-print"
  | "outdoor-advertising"
  | "media-planning"
  | "event-management"
  | "web-design"
  | "photography";

export type Service = {
  slug: ServiceSlug;
  name: string;
  href: string;
  /** Name of the colour token in globals.css, without the leading dashes. */
  colour: string;
  headline: string;
  makes: readonly string[];
};

export const services: readonly Service[] = [
  {
    slug: "branding-print",
    name: "Branding and print",
    href: "/services/branding-print",
    colour: "service-print",
    headline: "Uniqueness that makes an impact.",
    makes: [
      "Logos",
      "Visiting cards",
      "Stationery",
      "Brochures",
      "Leaflets",
      "Posters",
      "Packaging",
      "Catalogues",
      "Magazines",
      "Annual reports",
      "Press and magazine ads",
      "Illustrations",
    ],
  },
  {
    slug: "outdoor-advertising",
    name: "Outdoor advertising",
    href: "/services/outdoor-advertising",
    colour: "service-outdoor",
    headline: "Design transforms how we see the world.",
    makes: [
      "Hoardings",
      "Banners",
      "Bus shelters",
      "Signboards",
      "Mobile vans",
      "Mall displays",
    ],
  },
  {
    slug: "media-planning",
    name: "Media planning",
    href: "/services/media-planning",
    colour: "service-media",
    headline: "Simple. Surprising. Heard.",
    makes: [
      "Print",
      "TV",
      "Radio",
      "Internet",
      "Direct marketing",
      "Non-traditional media",
    ],
  },
  {
    slug: "event-management",
    name: "Event management",
    href: "/services/event-management",
    colour: "service-events",
    headline: "Imagination, produced properly.",
    makes: [
      "Planning, production and staging for cultural events",
      "Planning, production and staging for public events",
      "Planning, production and staging for corporate events",
    ],
  },
  {
    slug: "web-design",
    name: "Web design",
    href: "/services/web-design",
    colour: "service-web",
    headline: "Good design sets the stage for success.",
    makes: ["Custom websites", "Scalable websites", "Modular websites"],
  },
  {
    slug: "photography",
    name: "Photography",
    href: "/services/photography",
    colour: "service-photo",
    headline: "A picture can say a thousand words.",
    makes: [
      "Product photography",
      "Corporate photography",
      "Brochure photography",
      "Annual report photography",
      "Website photography",
    ],
  },
];
