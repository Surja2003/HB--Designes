import { ButtonLink } from "@/components/ui/button";
import { enquiryHref, site } from "@/content/site";
import { addressLine } from "@/lib/address";

/** Closes a page with the three things we want a visitor to do next. */
export function ContactStrip({
  headline,
  href = enquiryHref,
  label = "Start a project",
}: {
  headline: string;
  href?: string;
  label?: string;
}) {
  return (
    <section data-surface="wood" className="py-16 md:py-24">
      <div className="wrap grid-page items-end gap-y-8">
        <h2 className="display-1 col-span-4 max-w-[14ch] md:col-span-7">
          {headline}
        </h2>
        <div className="col-span-4 md:col-span-5">
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={site.phone.href} icon="phone">
              Call {site.phone.display}
            </ButtonLink>
            <ButtonLink
              href={site.whatsapp.href}
              icon="whatsapp"
              look="secondary"
            >
              WhatsApp
            </ButtonLink>
            <ButtonLink href={href} look="secondary">
              {label}
            </ButtonLink>
          </div>
          <address className="mt-5 not-italic text-fg-soft">
            {addressLine(site.office)}
          </address>
        </div>
      </div>
    </section>
  );
}
