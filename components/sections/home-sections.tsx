import Link from "next/link";
import { GraphiteLine } from "@/components/brand/graphite-line";
import { Sketch } from "@/components/brand/sketch";
import { ConfirmBadge } from "@/components/facts/confirm";
import { ContactStrip } from "@/components/sections/contact-strip";
import { ProjectCard } from "@/components/sections/project-card";
import { ButtonLink } from "@/components/ui/button";
import { SiteImage } from "@/components/ui/site-image";
import { TextLink } from "@/components/ui/text-link";
import { floor } from "@/content/floor";
import { hasImage, images } from "@/content/images";
import { contact, home, process } from "@/content/pages";
import { services } from "@/content/services";
import { enquiryHref } from "@/content/site";
import { brands, projects } from "@/content/work";
import { visibleFacts } from "@/lib/facts";

/** Uneven on purpose. One entry for each place in the layout. */
const places = [
  "md:col-span-8",
  "md:col-span-4 md:mt-24",
  "md:col-span-4",
  "md:col-span-8 md:mt-16",
  "md:col-span-7",
  "md:col-span-5 md:mt-20",
];

/**
 * The main site's front page. It has its own address, and it also follows the
 * landing story, so scrolling on from the last scene simply arrives here.
 */
export function HomeSections({ heading: Heading = "h1" }: { heading?: "h1" | "h2" }) {
  const work = visibleFacts(projects).slice(0, places.length);
  const shownBrands = visibleFacts(brands);

  return (
    <>
      <div className="wrap pb-16 pt-10 md:pb-24 md:pt-16">
        <Heading className="display-1 max-w-[19ch]">{home.headline}</Heading>
        <GraphiteLine pencil className="mr-24 mt-28 md:mr-40 lg:mt-10" />
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href={enquiryHref} arrow>
            Start a project
          </ButtonLink>
          <ButtonLink href="/work" look="secondary">
            See our work
          </ButtonLink>
        </div>
      </div>

      {work.length > 0 ? (
        <section className="wrap pb-16 md:pb-24">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
            <h2 className="arrive display-2">{home.work}</h2>
            <TextLink href="/work" arrow>
              All work
            </TextLink>
          </div>
          <div className="grid-page mt-8 items-start gap-y-10 md:mt-10 md:gap-y-12">
            {work.map((project, index) => (
              <div
                key={project.value.slug}
                className={`arrive col-span-4 ${places[index]}`}
              >
                <ProjectCard
                  project={project}
                  sizes="(width >= 48rem) 60vw, 100vw"
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="wrap pb-16 md:pb-24">
        <h2 className="arrive display-3 text-graphite">{home.services}</h2>
        <ul className="mt-4 border-b border-rule">
          {services.map((service) => (
            <li key={service.slug} className="border-t border-rule">
              <Link
                href={service.href}
                className="arrive sketch-row group grid min-h-24 grid-cols-[1fr_5.5rem] items-center gap-x-5 py-4 nav:grid-cols-[1fr_17rem_9rem] nav:gap-x-8 nav:py-3"
                style={
                  {
                    "--accent": `color-mix(in srgb, var(--${service.colour}) 28%, white)`,
                    "--hover": `var(--${service.colour})`,
                  } as React.CSSProperties
                }
              >
                <span>
                  <span className="display-1 block text-[clamp(1.5rem,0.9rem+2.7vw,3.5rem)]! transition-colors duration-200 group-hover:text-(--hover) group-focus-visible:text-(--hover)">
                    {service.name}
                  </span>
                  <span className="mt-1.5 block leading-snug text-graphite nav:hidden">
                    {service.promise}
                  </span>
                </span>
                <span className="hidden leading-snug text-graphite nav:block">
                  {service.promise}
                </span>
                <Sketch name={service.slug} className="w-full" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section data-surface="wood" className="py-16 md:py-24">
        <div className="wrap grid-page gap-y-8">
          <h2 className="arrive display-2 col-span-4 md:col-span-4">{home.process}</h2>
          <ol className="col-span-4 md:col-span-8">
            {process.map((step) => (
              <li
                key={step.title}
                className="arrive grid gap-x-8 gap-y-1.5 border-t border-rule py-6 md:grid-cols-[11rem_1fr]"
              >
                <h3 className="display-3">{step.title}</h3>
                <p className="measure">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section data-surface="ink" className="arrive-large overflow-clip">
        {hasImage(images.floorWide) ? (
          <SiteImage
            image={images.floorWide}
            className="max-h-[70svh] rounded-none object-cover"
          />
        ) : null}
        <div className="wrap grid-page items-center gap-y-8 py-14 md:py-20">
          <div className="col-span-4 md:col-span-8">
            <h2 className="arrive display-2 max-w-[22ch]">{floor.headline}</h2>
            <p className="mt-6">
              <TextLink href={floor.href} arrow>
                Rent The Floor
              </TextLink>
            </p>
          </div>
          <Sketch
            name="photography"
            className="col-span-3 w-full md:col-span-4"
          />
        </div>
      </section>

      {shownBrands.length > 0 ? (
        <section className="wrap py-16 md:py-24">
          <h2 className="arrive display-2">
            {home.brands}
            <ConfirmBadge />
          </h2>
          <ul className="mt-8 grid grid-cols-2 border-l border-t border-rule sm:grid-cols-3 nav:grid-cols-5">
            {shownBrands.map(({ value }) => (
              <li
                key={value.name}
                lang={value.lang}
                className="grid min-h-24 place-items-center border-b border-r border-rule p-3 text-center font-semibold leading-snug text-graphite"
              >
                {value.name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ContactStrip headline={contact.headline} />
    </>
  );
}
