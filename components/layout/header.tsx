import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { enquiryHref, homeHref, mainNav, site } from "@/content/site";
import { addressLine } from "@/lib/address";
import { HeaderShell } from "./header-shell";
import { MobileMenu } from "./mobile-menu";
import { NavLink } from "./nav-link";

/** The bar itself. It takes its colours from the surface it sits on. */
export function HeaderBar({ tone = "colour" }: { tone?: "colour" | "white" }) {
  return (
    <div className="wrap flex min-h-(--header-height) items-center justify-between gap-6">
      <Link href={homeHref} aria-label={`${site.name}, home`}>
        <Logo tone={tone} height={54} />
      </Link>

      <nav aria-label="Main" className="hidden nav:block">
        <ul className="flex items-center gap-7">
          {mainNav.map((item) => (
            <li key={item.href}>
              <NavLink
                item={item}
                className="py-2 font-semibold underline-offset-8 hover:underline"
              />
            </li>
          ))}
          <li className="ml-2">
            <ButtonLink href={enquiryHref}>Start a project</ButtonLink>
          </li>
        </ul>
      </nav>

      <div className="nav:hidden">
        <MobileMenu
          items={mainNav}
          logo={
            <Link href={homeHref} aria-label={`${site.name}, home`}>
              <Logo tone="white" height={54} />
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <ButtonLink href={site.phone.href} icon="phone" className="px-3!">
              Call
            </ButtonLink>
            <ButtonLink
              href={site.whatsapp.href}
              icon="whatsapp"
              look="secondary"
              className="px-3!"
            >
              WhatsApp
            </ButtonLink>
            <ButtonLink
              href={enquiryHref}
              look="secondary"
              className="col-span-2"
            >
              Start a project
            </ButtonLink>
          </div>
          <address className="small mt-5 not-italic text-fg-soft">
            {addressLine(site.office)}
          </address>
        </MobileMenu>
      </div>
    </div>
  );
}

export function Header() {
  return (
    <HeaderShell>
      <HeaderBar />
    </HeaderShell>
  );
}
