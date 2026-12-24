import type { MetadataRoute } from "next";
import { floor } from "@/content/floor";
import { services } from "@/content/services";
import { homeHref, legalNav, mainNav } from "@/content/site";
import { projects } from "@/content/work";
import { visibleFacts } from "@/lib/facts";

/** Empty until the site has its own address. See NEXT_PUBLIC_SITE_URL. */
export default function sitemap(): MetadataRoute.Sitemap {
  const address = process.env.NEXT_PUBLIC_SITE_URL;
  if (!address) return [];
  const paths = [
    "/",
    homeHref,
    ...mainNav.map(({ href }) => href),
    ...services.map(({ href }) => href),
    ...visibleFacts(projects).map(({ value }) => `/work/${value.slug}`),
    "/illustrations",
    ...legalNav.map(({ href }) => href),
  ];
  return [...new Set([...paths, floor.href])].map((path) => ({ url: new URL(path, address).href }));
}
