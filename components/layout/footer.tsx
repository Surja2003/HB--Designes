import Link from "next/link";
import { GraphiteLine } from "@/components/brand/graphite-line";
import { Logo } from "@/components/brand/logo";
import { floor } from "@/content/floor";
import { services } from "@/content/services";
import { homeHref, legalNav, site } from "@/content/site";
import { addressLine } from "@/lib/address";

const link =
  "inline-block py-1.5 decoration-pencil-yellow decoration-2 underline-offset-4 hover:underline";

export function Footer() {
  return (
    <footer>
      {/* The line lies along the footer's top edge and stops at the pencil. */}
      <div className="overflow-hidden pt-20">
        <GraphiteLine pencil className="mr-24 md:mr-40" />
      </div>
      <div data-surface="slate">
        <div className="wrap grid-page gap-y-10 py-14 md:py-20">
          <div className="col-span-4 md:col-span-12 nav:col-span-3">
            <Link
              href={homeHref}
              aria-label={`${site.name}, home`}
              className="inline-block"
            >
              <Logo tone="white" height={92} />
            </Link>
            <p className="mt-4 text-fg-soft">{site.tagline}</p>
          </div>

          <div className="col-span-4 md:col-span-7 nav:col-span-5">
            <h2 className="sr-only">Contact</h2>
            <a
              href={site.phone.href}
              className="display-2 pencil-link inline-block"
              aria-label={`Call ${site.phone.display}`}
            >
              {site.phone.display}
            </a>
            <ul className="mt-5">
              <li>
                <a href={site.whatsapp.href} className={link}>
                  WhatsApp {site.whatsapp.display}
                </a>
              </li>
              <li>
                <a href={site.email.href} className={`${link} break-all`}>
                  {site.email.display}
                </a>
              </li>
            </ul>
            <address className="mt-4 max-w-[26ch] not-italic text-fg-soft">
              {addressLine(site.office)}
            </address>
          </div>

          <nav
            aria-label="Services"
            className="col-span-4 md:col-span-5 nav:col-span-4"
          >
            <h2 className="font-semibold">Services</h2>
            <ul className="mt-2">
              {services.map((service) => (
                <li key={service.slug}>
                  <Link href={service.href} className={link}>
                    {service.name}
                  </Link>
                </li>
              ))}
              <li className="mt-3 border-t border-rule pt-3">
                <Link href={floor.href} className={link}>
                  {floor.name}, studio for rent
                </Link>
              </li>
              {legalNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={link}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
