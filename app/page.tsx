import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { GraphiteLine } from "@/components/brand/graphite-line";
import { Pencil } from "@/components/brand/pencil";
import { Sketch, type SketchName } from "@/components/brand/sketch";
import { ButtonLink } from "@/components/ui/button";
import { darkOpeningId } from "@/lib/dark-opening";
import { TextLink } from "@/components/ui/text-link";
import { scenes, type SceneId } from "@/content/pages";
import { homeHref, site } from "@/content/site";

export const metadata: Metadata = {
  title: { absolute: `${site.name}, ${site.tagline}. Kolkata` },
  description: site.description,
};

/** Phones tint the bar above the page to match the dark opening. */
export const viewport: Viewport = { themeColor: "#373c42" };

const sketches: Partial<Record<SceneId, readonly SketchName[]>> = {
  line: ["pot"],
  print: ["branding-print"],
  outdoor: ["outdoor-advertising"],
  media: ["media-planning"],
  events: ["event-management"],
  screen: ["web-design", "photography"],
};

/** Where the light has moved on in the story, the page changes with it. */
const surfaces: Partial<Record<SceneId, string>> = {
  media: "wood",
  events: "ink",
};

/**
 * The landing page as text and drawings. The 3D story will be a layer behind
 * these same sections, and this version stays for anyone who cannot run it.
 */
export default function LandingPage() {
  const [first, ...rest] = scenes;
  const last = rest.at(-1);
  const middle = rest.slice(0, -1);

  return (
    <>
      <section
        id={darkOpeningId}
        data-surface="slate"
        className="relative overflow-hidden"
      >
        <div className="wrap flex min-h-[calc(100svh-var(--header-height)-var(--bar-height))] flex-col justify-between gap-10 py-8 nav:min-h-[calc(100svh-var(--header-height))] md:py-14">
          <Link
            href={homeHref}
            className="self-end py-2 font-semibold underline decoration-pencil-yellow decoration-2 underline-offset-4"
          >
            Skip to site
          </Link>
          <Pencil className="absolute right-[4%] top-24 h-52 w-auto nav:right-[4%] nav:top-24 nav:h-[min(22rem,44svh)]" />
          <div className="relative pt-56 nav:pt-0">
            <h1 className="display-1 max-w-[12ch]">
              {first?.headline}
            </h1>
            <p className="lead mt-6 max-w-[34ch] text-fg-soft">{first?.line}</p>
          </div>
        </div>
      </section>

      {middle.map((scene, index) => (
        <section
          key={scene.id}
          data-surface={surfaces[scene.id] ?? "paper"}
          className="py-16 md:py-28"
        >
          <div className="wrap grid-page items-center gap-y-10">
            <div
              className={`col-span-4 md:col-span-12 nav:col-span-6 ${
                index % 2 === 0 ? "" : "nav:order-2 nav:col-start-7"
              }`}
            >
              <h2 className="display-half max-w-[14ch]">{scene.headline}</h2>
              {scene.links ? (
                <p className="mt-7 flex flex-wrap gap-x-8 gap-y-4">
                  {scene.links.map((link) => (
                    <TextLink key={link.href} href={link.href} arrow>
                      {link.label}
                    </TextLink>
                  ))}
                </p>
              ) : null}
            </div>
            <div
              className={`col-span-4 flex gap-6 max-w-lg md:col-span-8 nav:col-span-5 ${
                index % 2 === 0 ? "nav:col-start-8" : "nav:col-start-1 nav:row-start-1"
              } ${sketches[scene.id]?.length === 2 ? "nav:flex-col" : ""}`}
            >
              {sketches[scene.id]?.map((name) => (
                <Sketch
                  key={name}
                  name={name}
                  className="w-full min-w-0 flex-1"
                />
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="pb-4 pt-20 md:pt-32">
        <div className="wrap">
          <h2 className="display-1 max-w-[16ch]">
            {last?.headline}
          </h2>
          <GraphiteLine pencil className="mr-24 mt-28 max-w-4xl" />
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href={homeHref} arrow>
              Enter the site
            </ButtonLink>
            <ButtonLink href={site.phone.href} icon="phone" look="secondary">
              Call {site.phone.display}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
