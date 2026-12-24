/**
 * Names only. The contact form needs these in the browser, and keeping them
 * apart means it does not download the full service copy as well.
 */
export const serviceNames = {
  "branding-print": "Branding and print",
  "outdoor-advertising": "Outdoor advertising",
  "media-planning": "Media planning",
  "event-management": "Event management",
  "web-design": "Web design",
  photography: "Photography",
} as const;

export type ServiceSlug = keyof typeof serviceNames;
