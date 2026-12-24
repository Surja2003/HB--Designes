import type { Metadata } from "next";
import { ContactForm } from "@/components/forms/contact-form";
import { MapOnClick } from "@/components/sections/map-on-click";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { contact } from "@/content/pages";
import { site } from "@/content/site";
import { addressLine, mapEmbedUrl, mapSearchUrl } from "@/lib/address";
import { serviceOptions } from "@/lib/enquiry-text";

export const metadata: Metadata = {
  title: contact.title,
  description: contact.description,
};

type Props = { searchParams: Promise<{ service?: string | string[] }> };

export default async function ContactPage({ searchParams }: Props) {
  const { service } = await searchParams;
  const chosen = serviceOptions.find(({ value }) => value === service)?.value;

  return (
    <>
      <div className="wrap grid-page items-end gap-y-8 pb-14 pt-10 md:pb-20 md:pt-20">
        <h1 className="display-1 col-span-4 md:col-span-7">
          {contact.headline}
        </h1>
        <div className="col-span-4 md:col-span-5">
          <ButtonLink
            href={site.phone.href}
            icon="phone"
            className="min-h-20! w-full text-2xl!"
          >
            Call us
          </ButtonLink>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-3">
            Or dial
            <span className="display-2 select-all tabular-nums">
              {site.phone.display}
            </span>
          </p>
        </div>
      </div>

      <div className="wrap grid-page gap-y-14 border-t border-rule py-14 md:py-20">
        <section
          id="enquiry"
          aria-labelledby="enquiry-title"
          className="col-span-4 md:col-span-7"
        >
          <h2 id="enquiry-title" className="display-2">
            Send an enquiry
          </h2>
          <p className="measure mb-8 mt-3 text-graphite">{contact.intro}</p>
          <ContactForm
            // A new choice in the address bar starts the form afresh.
            key={chosen}
            options={serviceOptions}
            chosen={chosen}
            consent={contact.consent}
            phone={site.phone}
            whatsapp={site.whatsapp.href}
          />
        </section>

        <section className="col-span-4 md:col-span-4 md:col-start-9">
          <h2 className="display-2">The office</h2>
          <address className="mt-4 not-italic">
            {addressLine(site.office)}
          </address>
          <p className="mb-6 mt-4">
            <TextLink href={mapSearchUrl(site.office)}>
              Open in Google Maps
            </TextLink>
          </p>
          <MapOnClick
            src={mapEmbedUrl(site.office)}
            title={`Map of ${site.name}, ${addressLine(site.office)}`}
          />
          <h2 className="display-3 mt-10">Other ways</h2>
          <ul className="mt-3 space-y-3">
            <li>
              <TextLink href={site.whatsapp.href}>
                WhatsApp {site.whatsapp.display}
              </TextLink>
            </li>
            <li>
              <TextLink href={site.email.href} className="wrap-anywhere">
                {site.email.display}
              </TextLink>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
