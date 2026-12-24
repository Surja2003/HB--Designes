import type { Metadata } from "next";
import { GraphiteLine } from "@/components/brand/graphite-line";
import { Pencil } from "@/components/brand/pencil";
import { Sketch } from "@/components/brand/sketch";
import { FactValue } from "@/components/facts/confirm";
import { PageHero } from "@/components/sections/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { SiteImage } from "@/components/ui/site-image";
import { TextLink } from "@/components/ui/text-link";
import { images } from "@/content/images";
import { about } from "@/content/pages";
import { openFacts, site } from "@/content/site";
import { addressLine, mapSearchUrl } from "@/lib/address";

export const metadata: Metadata = {
  title: about.title,
  description: about.description,
};

export default function AboutPage() {
  return (
    <>
      <PageHero headline={about.headline} intro={about.opening} />

      <section className="wrap grid-page items-center gap-y-8 py-14 md:py-20">
        <Sketch
          name="pot"
          drawn
          className="col-span-4 mx-auto w-full max-w-md md:col-span-6"
        />
        <div className="col-span-4 md:col-span-5 md:col-start-8">
          <h2 className="display-2">{about.craft.title}</h2>
          {about.craft.text.map((text) => (
            <p key={text} className="measure mt-5">
              {text}
            </p>
          ))}
        </div>
      </section>

      <section data-surface="wood" className="py-16 md:py-24">
        <div className="wrap grid-page items-end gap-y-10">
          <div className="col-span-4 md:col-span-7">
            <h2 className="display-2">{about.name.title}</h2>
            {about.name.text.map((text) => (
              <p key={text} className="measure mt-5">
                {text}
              </p>
            ))}
          </div>
          <Pencil className="col-span-4 h-64 w-auto justify-self-center md:col-span-4 md:col-start-9 nav:h-96" />
        </div>
      </section>

      {/* The year, and the line that has not stopped since. */}
      <section className="overflow-hidden pt-16 md:pt-24">
        <div className="wrap">
          <h2 className="display-1 text-[clamp(3.25rem,1rem+10.4vw,11rem)]!">
            {about.since.title}
          </h2>
          <p className="lead mt-5">{about.since.text}</p>
        </div>
        <GraphiteLine pencil className="mr-28 mt-24 md:mr-48 md:mt-20" />
      </section>

      <FactValue fact={openFacts.team}>
        {(value, badge) => (
          <section className="wrap pt-20 md:pt-28">
            <h2 className="display-2">{about.team}</h2>
            <p className="mt-3 text-graphite">
              {value}
              {badge}
            </p>
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {[1, 2, 3, 4].map((place) => (
                <SiteImage key={place} image={images.team} />
              ))}
            </div>
          </section>
        )}
      </FactValue>

      <section className="wrap pb-6 pt-20 md:pt-28">
        <h2 className="display-2">{about.visit}</h2>
        <address className="lead mt-5 not-italic">
          {addressLine(site.office)}
        </address>
        <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-5">
          <ButtonLink href={site.phone.href} icon="phone">
            Call {site.phone.display}
          </ButtonLink>
          <TextLink href={mapSearchUrl(site.office)}>
            Open in Google Maps
          </TextLink>
        </div>
      </section>
    </>
  );
}
