import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Sketch } from "@/components/brand/sketch";
import { ScenePicture } from "@/components/ui/scene-picture";
import { ContactStrip } from "@/components/sections/contact-strip";
import { ProjectCard } from "@/components/sections/project-card";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { floor } from "@/content/floor";
import { findService, services } from "@/content/services";
import { site } from "@/content/site";
import { projects } from "@/content/work";
import { confirmedFacts } from "@/lib/facts";

export const dynamicParams = false;

export function generateStaticParams() {
  return services.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = findService((await params).slug);
  return service
    ? { title: service.name, description: service.description }
    : {};
}

export default async function ServicePage({ params }: Props) {
  const service = findService((await params).slug);
  if (!service) notFound();

  const related = confirmedFacts(projects)
    .filter(({ value }) => service.related.includes(value.type))
    .slice(0, 3);
  const enquire = `/contact?service=${service.slug}#enquiry`;
  const colour = `var(--${service.colour})`;

  return (
    <div
      style={
        {
          "--service": colour,
          "--accent":
            service.slug === "photography"
              ? "var(--pencil-yellow)"
              : `color-mix(in srgb, ${colour} 28%, white)`,
        } as CSSProperties
      }
    >
      <div className="wrap grid-page items-end gap-y-8 pb-14 pt-10 md:pb-20 md:pt-20">
        <div className="col-span-4 md:col-span-8">
          <h1 className="text-(--service)">
            <span className="display-3 block">
              {service.name}
              {/* Read out and indexed, not shown. */}
              <span className="sr-only">:</span>
            </span>{" "}
            <span className="display-1 mt-4 block max-w-[16ch]">
              {service.headline}
            </span>
          </h1>
          <p className="lead measure mt-7">{service.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={enquire} arrow>
              Ask about {service.name.toLowerCase()}
            </ButtonLink>
            <ButtonLink href={site.phone.href} icon="phone" look="secondary">
              Call us
            </ButtonLink>
          </div>
        </div>
        <div className="col-span-4 md:col-span-4">
          <ScenePicture slug={service.slug} sizes="(width >= 48rem) 34vw, 90vw" priority />
          <Sketch name={service.slug} className="mt-6 w-full max-w-[12rem]" />
        </div>
      </div>

      <section className="wrap grid-page gap-y-12 border-t border-rule py-14 md:py-20">
        <div className="col-span-4 md:col-span-6">
          {service.body.map((text) => (
            <p key={text} className="measure mb-5 last:mb-0">
              {text}
            </p>
          ))}
        </div>
        <div className="col-span-4 md:col-span-5 md:col-start-8">
          <h2 className="display-3 text-(--service)">What we make</h2>
          <ul
            className={`mt-3 ${service.makes.length > 6 ? "columns-2 gap-x-6" : ""}`}
          >
            {service.makes.map((item) => (
              <li
                key={item}
                className="break-inside-avoid border-t border-rule py-2.5 leading-snug"
              >
                {item}
              </li>
            ))}
          </ul>
          {service.slug === "branding-print" ? (
            <p className="mt-6">
              <TextLink href="/illustrations" arrow>
                See our digital portraits
              </TextLink>
            </p>
          ) : null}
          {service.slug === "photography" ? (
            <p className="mt-6">
              <TextLink href={floor.href} arrow>
                Rent {floor.name}
              </TextLink>
            </p>
          ) : null}
        </div>
      </section>

      {related.length > 0 ? (
        <section className="wrap pb-14 md:pb-20">
          <h2 className="display-2">Related work</h2>
          <div className="mt-8 grid items-start gap-8 md:grid-cols-2 md:gap-6">
            {related.map((project) => (
              <ProjectCard
                key={project.value.slug}
                project={project}
                sizes="(width >= 48rem) 50vw, 100vw"
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="wrap border-t border-rule py-14 md:py-20">
        <h2 className="display-2">How it works</h2>
        <ol className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 nav:grid-cols-4">
          {service.steps.map((step) => (
            <li
              key={step.title}
              className="border-t-[3px] border-(--service) pt-4"
            >
              <h3 className="display-3">{step.title}</h3>
              <p className="mt-2">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap grid-page gap-y-8 border-t border-rule py-14 md:py-20">
        <h2 className="display-2 col-span-4 md:col-span-4">Common questions</h2>
        <dl className="col-span-4 md:col-span-7 md:col-start-6">
          {service.questions.map(({ question, answer }) => (
            <div key={question} className="mb-8 last:mb-0">
              <dt className="display-3">{question}</dt>
              <dd className="measure mt-2.5">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ContactStrip
        headline="Shall we start?"
        href={enquire}
        label="Send an enquiry"
      />
    </div>
  );
}
