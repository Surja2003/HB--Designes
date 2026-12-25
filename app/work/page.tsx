import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ScenePicture } from "@/components/ui/scene-picture";
import { PageHero } from "@/components/sections/page-hero";
import { ProjectCard } from "@/components/sections/project-card";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { workPage } from "@/content/pages";
import { services } from "@/content/services";
import { enquiryHref, site } from "@/content/site";
import { projects, projectTypes, type ProjectType } from "@/content/work";
import { confirmedFacts } from "@/lib/facts";

export const metadata: Metadata = {
  title: workPage.title,
  description: workPage.description,
};

/** Shown until the client has confirmed at least one project. */
function NothingYet() {
  return (
    <>
      <div className="grid-page gap-y-6 rounded-cut bg-wood p-6 md:p-10">
        <h2 className="display-2 col-span-4 md:col-span-6">
          {workPage.empty.title}
        </h2>
        <div className="col-span-4 md:col-span-6">
          <p className="lead">{workPage.empty.text}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href={site.phone.href} icon="phone">
              Call {site.phone.display}
            </ButtonLink>
            <ButtonLink href={enquiryHref} look="secondary">
              Start a project
            </ButtonLink>
          </div>
        </div>
      </div>

      <h2 className="display-2 mt-16 md:mt-20">{workPage.empty.kinds}</h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-14">
        {services.map((service) => (
          <li key={service.slug}>
            <Link
              href={service.href}
              className="group block"
              style={
                {
                  "--accent": `color-mix(in srgb, var(--${service.colour}) 28%, white)`,
                } as CSSProperties
              }
            >
              <ScenePicture
                slug={service.slug}
                small
                sizes="(width >= 48rem) 31vw, 46vw"
                className="transition-transform duration-300 group-hover:-translate-y-1"
              />
              <span className="display-3 mt-3 block text-[clamp(1rem,0.85rem+0.7vw,1.5rem)]! underline-offset-4 group-hover:underline">
                {service.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

type Props = { searchParams: Promise<{ type?: string | string[] }> };

export default async function WorkPage({ searchParams }: Props) {
  const { type } = await searchParams;
  const types = Object.entries(projectTypes) as [ProjectType, string][];
  const chosen = types.find(([, key]) => key === type)?.[0];

  const all = confirmedFacts(projects);
  const shown = chosen
    ? all.filter(({ value }) => value.type === chosen)
    : all;

  const filters = [
    { label: "All", href: "/work", current: !chosen },
    ...types.map(([label, key]) => ({
      label,
      href: `/work?type=${key}`,
      current: label === chosen,
    })),
  ];

  return (
    <>
      <PageHero headline={workPage.headline} />
      <div className="wrap pb-20 md:pb-28">
        {all.length > 0 ? (
          <nav aria-label="Filter work">
            <ul className="flex flex-wrap gap-x-7 gap-y-1 border-y border-rule py-3">
              {filters.map((filter) => (
                <li key={filter.href}>
                  <Link
                    href={filter.href}
                    scroll={false}
                    aria-current={filter.current ? "true" : undefined}
                    className={`inline-block py-2 font-semibold ${
                      filter.current
                        ? "pencil-link"
                        : "text-graphite hover:text-ink"
                    }`}
                  >
                    {filter.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {shown.length > 0 ? (
          <div className="mt-10 gap-x-6 md:columns-2">
            {shown.map((project) => (
              <div
                key={project.value.slug}
                className="mb-12 break-inside-avoid"
              >
                <ProjectCard
                  project={project}
                  heading="h2"
                  sizes="(width >= 48rem) 50vw, 100vw"
                />
              </div>
            ))}
          </div>
        ) : all.length > 0 ? (
          <p className="lead mt-10">
            Nothing here yet.{" "}
            <Link href="/work" className="underline underline-offset-4">
              See all work
            </Link>
          </p>
        ) : (
          <NothingYet />
        )}

        <p className="mt-12">
          <TextLink href="/illustrations" arrow>
            See our digital portraits
          </TextLink>
        </p>
      </div>
    </>
  );
}
