import type { Metadata, Viewport } from "next";
import { GraphiteLine } from "@/components/brand/graphite-line";
import { Pencil } from "@/components/brand/pencil";
import { Sketch, type SketchName } from "@/components/brand/sketch";
import { ButtonLink } from "@/components/ui/button";
import { LandingOpening } from "@/components/landing/landing-opening";
import { RegistrationLoader } from "@/components/landing/registration-loader";
import { SaveHoarding } from "@/components/landing/save-hoarding";
import { HomeSections } from "@/components/sections/home-sections";
import { TextLink } from "@/components/ui/text-link";
import { drawingHint, scenes, type SceneId } from "@/content/pages";
import { enquiryHref, site } from "@/content/site";
import { builtScenes, siteId } from "@/lib/story";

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

/** Over the 3D it is the light in the picture that decides. */
const storySurfaces: Partial<Record<SceneId, string>> = {
  outdoor: "slate",
  media: "slate",
  events: "ink",
};

type Scene = (typeof scenes)[number];

/** One scene as words and a drawing. */
function StillScene({ scene, index }: { scene: Scene; index: number }) {
  return (
    <section
      data-surface={surfaces[scene.id] ?? "paper"}
      data-story-surface={storySurfaces[scene.id] ?? "paper"}
      className="py-16 md:py-28"
    >
      <div className="wrap grid-page items-center gap-y-10">
        <div
          className={`col-span-4 md:col-span-12 nav:col-span-6 ${
            index % 2 === 0 ? "" : "nav:order-2 nav:col-start-7"
          }`}
        >
          <h2
            data-headline
            className="display-half max-w-[14ch]"
          >
            {scene.drawnHeadline ? (
              <>
                <span className="when-undrawn">{scene.headline}</span>
                <span className="when-drawn">{scene.drawnHeadline}</span>
              </>
            ) : (
              scene.headline
            )}
          </h2>
          {scene.links ? (
            <p className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
              {scene.id === "outdoor" ? <SaveHoarding /> : null}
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
  );
}

/** Scene 8: the last words. The main site follows straight after them. */
function EndScene({ scene }: { scene: Scene }) {
  return (
    <section data-surface="paper" className="pb-4 pt-20 md:pt-32">
      <div className="wrap">
        <h2 data-headline className="display-1 w-fit max-w-[16ch]">
          {scene.headline}
        </h2>
        {/* The still page draws its own line. In the story, the pencil does. */}
        <div className="sketch">
          <GraphiteLine pencil className="mr-24 mt-28 max-w-4xl" />
        </div>
        <div className="end-buttons mt-10 flex flex-wrap gap-3">
          <ButtonLink href={enquiryHref} arrow>
            Start a project
          </ButtonLink>
          <ButtonLink href={site.phone.href} icon="phone" look="secondary">
            Call {site.phone.display}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

/**
 * The landing page. On its own it is text and drawings, which is the Still
 * version. Where the device can run it, the 3D story takes over the scenes that
 * are built, and the still sections carry on from there.
 */
export default function LandingPage() {
  const [first, ...rest] = scenes;
  const last = rest.at(-1);
  const middle = rest.slice(0, -1).map((scene, index) => ({ scene, index }));
  const isBuilt = ({ scene }: { scene: Scene }) =>
    builtScenes.some((id) => id === scene.id);
  const built = middle.filter(isBuilt);
  const later = middle.filter((entry) => !isBuilt(entry));

  return (
    <>
      <noscript>
        <style>{".registration{display:none}"}</style>
      </noscript>
      <RegistrationLoader />
      <LandingOpening
        skip={
          // Only for the keyboard and screen readers. Everyone else scrolls.
          <a
            href={`#${siteId}`}
            className="sr-only focus:not-sr-only focus:fixed! focus:left-4 focus:top-24 focus:z-50 focus:bg-ink focus:px-5 focus:py-3 focus:font-semibold focus:text-white"
          >
            Skip to the main site
          </a>
        }
        words={
          <>
            <h1 className="display-1 max-w-[12ch]">{first?.headline}</h1>
            <p className="lead mt-6 max-w-[34ch] text-fg-soft">{first?.line}</p>
          </>
        }
        picture={
          <Pencil className="absolute right-[4%] top-[calc(6rem+var(--header-height))] h-[clamp(7rem,100svh-31rem,13rem)] w-auto nav:h-[min(22rem,44svh)]" />
        }
        hint={drawingHint}
        chapters={[
          ...built.map(({ scene, index }) => ({
            id: scene.id,
            node: <StillScene scene={scene} index={index} />,
          })),
          ...(last && builtScenes.some((id) => id === last.id)
            ? [{ id: last.id, node: <EndScene scene={last} /> }]
            : []),
        ]}
      />

      {later.map(({ scene, index }) => (
        <StillScene key={scene.id} scene={scene} index={index} />
      ))}

      {last && !builtScenes.some((id) => id === last.id) ? <EndScene scene={last} /> : null}

      {/* The main site comes next by itself. There is no door to open. */}
      <div id={siteId} tabIndex={-1} data-surface="paper" className="outline-none">
        <HomeSections heading="h2" />
      </div>
    </>
  );
}
