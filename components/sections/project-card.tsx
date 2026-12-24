import Link from "next/link";
import { ConfirmBadge } from "@/components/facts/confirm";
import { SiteImage } from "@/components/ui/site-image";
import type { Project } from "@/content/work";
import type { Fact } from "@/lib/facts";

export function ProjectCard({
  project,
  sizes,
  heading: Heading = "h3",
}: {
  project: Fact<Project>;
  sizes?: string;
  heading?: "h2" | "h3";
}) {
  const { slug, title, type, cover } = project.value;
  return (
    <article className="group relative">
      <SiteImage image={cover} sizes={sizes} />
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <Heading className="display-3">
          <Link
            href={`/work/${slug}`}
            className="underline-offset-4 group-hover:underline after:absolute after:inset-0"
          >
            {title}
          </Link>
          {project.confirmed ? null : <ConfirmBadge />}
        </Heading>
        <p className="text-graphite">{type}</p>
      </div>
    </article>
  );
}
