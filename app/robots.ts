import type { MetadataRoute } from "next";

/** Test builds, which have no address of their own, stay out of search. */
export default function robots(): MetadataRoute.Robots {
  const address = process.env.NEXT_PUBLIC_SITE_URL;
  return address
    ? { rules: { userAgent: "*", allow: "/" }, sitemap: new URL("/sitemap.xml", address).href }
    : { rules: { userAgent: "*", disallow: "/" } };
}
