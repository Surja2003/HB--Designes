import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { OnlyDuringStory } from "@/components/landing/during-story";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { enquiryHref, homeHref, mainNav, site } from "@/content/site";
import { addressLine } from "@/lib/address";
import { HeaderShell } from "./header-shell";
import { MobileMenu } from "./mobile-menu";
import { NavLink } from "./nav-link";

/** The bar itself. It takes its colours from the surface it sits on. */
export function HeaderBar() {
  return (
    <div className="wrap flex min-h-(--header-height) items-center justify-between gap-4 nav:gap-6">
      <Link href={homeHref} aria-label={`${site.name}, home`}>
        <Logo height={54} />
      </Link>

      {/* On the still page this link sits in the picture. Over the 3D story it
          moves up here, clear of the pencil. */}
      <OnlyDuringStory>
        <Link
          href={homeHref}
          className="mr-auto whitespace-nowrap py-2 font-semibold underline decoration-(--btn-bg) decoration-2 underline-offset-4"
        >
          Skip to site
        </Link>
      </OnlyDuringStory>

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

      <div className="flex items-center gap-1 nav:hidden">
        {/* Stands in for the bottom bar, which is hidden during the story. */}
        <OnlyDuringStory>
          <a
            href={site.phone.href}
            className="flex min-h-12 items-center gap-2 px-3 font-semibold"
          >
            <Icon name="phone" className="size-5 text-(--btn-bg)" />
            <span className="max-[26rem]:sr-only">Call</span>
          </a>
        </OnlyDuringStory>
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
