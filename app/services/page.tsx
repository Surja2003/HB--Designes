import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ScenePicture } from "@/components/ui/scene-picture";
import { PageHero } from "@/components/sections/page-hero";
import { Icon } from "@/components/ui/icon";
import { services } from "@/content/services";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Branding and print, outdoor advertising, media planning, events, web design and photography, by HB Designs in Kolkata.",
};

export default function ServicesPage() {
  return (
    <>
      <PageHero
        headline="Six ways to make a mark."
        intro="Take one, or let us join a few together, so everything you put out looks and sounds like you."
      />
      <ul>
        {services.map((service, index) => (
          <li
            key={service.slug}
            data-surface="service"
            style={
              {
                "--surface": `var(--${service.colour})`,
                "--accent":
                  service.slug === "photography"
                    ? "color-mix(in srgb, var(--pencil-yellow) 75%, transparent)"
                    : "rgb(255 255 255 / 0.22)",
              } as CSSProperties
            }
          >
            <Link
              href={service.href}
              className="group block focus-visible:-outline-offset-8"
            >
              <div className="wrap grid-page items-center gap-y-7 py-12 md:py-16">
                <div
                  className={`col-span-4 md:col-span-8 nav:col-span-7 ${
                    index % 2 === 0 ? "" : "md:order-2 md:col-start-5 nav:col-start-6"
                  }`}
                >
                  <h2 className="display-half">{service.name}</h2>
                  <p className="lead mt-4">{service.promise}</p>
                  <p className="mt-6 inline-flex items-center gap-2 font-semibold underline decoration-2 underline-offset-[6px]">
                    See {service.name.toLowerCase()}
                    <Icon
                      name="arrow"
                      className="size-5 transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </p>
                </div>
                <ScenePicture
                  slug={service.slug}
                  small
                  priority={index === 0}
                  sizes="(width >= 48rem) 34vw, 90vw"
                  className={`col-span-4 md:col-span-4 ${
                    index % 2 === 0
                      ? "md:col-start-9"
                      : "md:col-start-1 md:row-start-1"
                  }`}
                />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
