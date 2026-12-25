import type { ServiceSlug } from "./service-names";

/**
 * Our own illustrations of each service, rendered from the 3D story on the
 * landing page. They show the kind of work, never a client's project.
 */
export const serviceScenes: Record<ServiceSlug, { src: string; small: string; alt: string }> = {
  "branding-print": {
    src: "/images/scenes/packaging.webp",
    small: "/images/scenes/packaging-800.webp",
    alt: "Illustration: printed cards and a folded yellow carton with the HB mark on a stone floor",
  },
  "outdoor-advertising": {
    src: "/images/scenes/outdoor.webp",
    small: "/images/scenes/outdoor-800.webp",
    alt: "Illustration: a lit hoarding above a paper Kolkata street at dusk",
  },
  "media-planning": {
    src: "/images/scenes/media.webp",
    small: "/images/scenes/media-800.webp",
    alt: "Illustration: a television, radio, film camera, clapperboard and microphone joined by one line above a wooden cart",
  },
  "event-management": {
    src: "/images/scenes/events.webp",
    small: "/images/scenes/events-800.webp",
    alt: "Illustration: coloured stage lights and diagonal bands over a crowd",
  },
  "web-design": {
    src: "/images/scenes/web.webp",
    small: "/images/scenes/web-800.webp",
    alt: "Illustration: a website on a monitor",
  },
  photography: {
    src: "/images/scenes/studio.webp",
    small: "/images/scenes/studio-800.webp",
    alt: "Illustration: a white photo studio with a softbox, camera and a monitor on a plinth",
  },
};
