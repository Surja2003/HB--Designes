import type { Metadata } from "next";
import { Sketch } from "@/components/brand/sketch";
import { PageHero } from "@/components/sections/page-hero";
import { PortraitGallery } from "@/components/sections/portrait-gallery";
import { ButtonLink } from "@/components/ui/button";
import { illustrations, portraits } from "@/content/illustrations";
import { site } from "@/content/site";
import { visibleFacts } from "@/lib/facts";

export const metadata: Metadata = {
  title: "Digital portraits",
  description:
    "Digital portraits and illustrations by HB Designs, an advertising and design agency in Kolkata.",
};

export default function IllustrationsPage() {
  const shown = visibleFacts(portraits);

  return (
    <div className="bg-white">
      <PageHero headline={illustrations.headline} intro={illustrations.intro} />
      <div className="wrap pb-20 md:pb-28">
        {shown.length > 0 ? (
          <PortraitGallery portraits={shown} />
        ) : (
          <div className="grid-page items-center gap-y-8 border-t border-rule pt-10">
            <p className="display-2 col-span-4 md:col-span-6">
              {illustrations.empty}
            </p>
            <Sketch
              name="portrait"
              className="col-span-4 w-full md:col-span-6"
            />
          </div>
        )}
        <div className="mt-14 flex flex-wrap gap-3">
          <ButtonLink href="/contact?service=branding-print#enquiry" arrow>
            Ask for a portrait
          </ButtonLink>
          <ButtonLink href={site.phone.href} icon="phone" look="secondary">
            Call us
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
