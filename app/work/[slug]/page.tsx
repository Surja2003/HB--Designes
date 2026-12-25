import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmBadge } from "@/components/facts/confirm";
import { ContactStrip } from "@/components/sections/contact-strip";
import { SiteImage } from "@/components/ui/site-image";
import { TextLink } from "@/components/ui/text-link";
import { projects } from "@/content/work";
import { confirmedFacts } from "@/lib/facts";

export const dynamicParams = false;

export function generateStaticParams() {
  return confirmedFacts(projects).map(({ value }) => ({ slug: value.slug }));
}

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) =>
  confirmedFacts(projects).find(({ value }) => value.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = find((await params).slug)?.value;
  return project ? { title: project.title, description: project.did } : {};
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = find(slug);
  if (!project) notFound();

  const { title, type, client, did, result, images } = project.value;
  const all = confirmedFacts(projects);
  const next =
    all[(all.findIndex(({ value }) => value.slug === slug) + 1) % all.length];

  return (
    <>
      <div className="wrap pb-10 pt-10 md:pt-16">
        <TextLink href="/work">All work</TextLink>
        <h1 className="display-1 mt-8">
          {title}
          {project.confirmed ? null : <ConfirmBadge />}
        </h1>
      </div>

      <div className="wrap space-y-6">
        {images.map((image) => (
          <SiteImage
            key={image.id}
            image={image}
            className="mx-auto max-h-[85svh] w-auto! max-w-full"
          />
        ))}
      </div>

      <dl className="wrap grid-page gap-y-8 py-14 md:py-20">
        <div className="col-span-4 md:col-span-3">
          <dt className="text-graphite">Client</dt>
          <dd className="display-3 mt-1.5">{client}</dd>
          <dt className="mt-6 text-graphite">Kind of work</dt>
          <dd className="display-3 mt-1.5">{type}</dd>
        </div>
        <div className="col-span-4 md:col-span-4 md:col-start-5">
          <dt className="text-graphite">What we did</dt>
          <dd className="lead mt-1.5">{did}</dd>
        </div>
        <div className="col-span-4 md:col-span-4 md:col-start-9">
          <dt className="text-graphite">The result</dt>
          <dd className="lead mt-1.5">{result}</dd>
        </div>
      </dl>

      {next && next.value.slug !== slug ? (
        <p className="wrap pb-16">
          <TextLink href={`/work/${next.value.slug}`} arrow>
            Next: {next.value.title}
          </TextLink>
        </p>
      ) : null}

      <ContactStrip headline="Want something like this?" />
    </>
  );
}
