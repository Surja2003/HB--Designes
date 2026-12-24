import type { Metadata } from "next";
import { PageHero } from "@/components/sections/page-hero";
import { privacy } from "@/content/privacy";

export const metadata: Metadata = {
  title: privacy.title,
  description: privacy.description,
};

export default function PrivacyPage() {
  return (
    <>
      <PageHero headline={privacy.headline} intro={privacy.intro} />
      <div className="wrap pb-14">
        {privacy.sections.map((section) => (
          <section
            key={section.title}
            className="grid-page gap-y-3 border-t border-rule py-8"
          >
            <h2 className="display-3 col-span-4">{section.title}</h2>
            <div className="col-span-4 space-y-4 md:col-span-8">
              {section.text.map((text) => (
                <p key={text} className="measure wrap-anywhere">
                  {text}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
