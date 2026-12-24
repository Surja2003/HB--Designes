import Link from "next/link";
import { HideDuringStory } from "@/components/landing/during-story";
import { Icon } from "@/components/ui/icon";
import { enquiryHref, site } from "@/content/site";

const item =
  "flex min-h-(--bar-height) items-center justify-center gap-2 font-semibold active:bg-slate focus-visible:-outline-offset-4";

/** Call, WhatsApp and Enquire, as three equal buttons. */
export function BottomBarButtons() {
  return (
    <ul
      data-surface="ink"
      className="grid grid-cols-3 divide-x divide-slate pb-[env(safe-area-inset-bottom)]"
    >
      <li>
        <a href={site.phone.href} className={item}>
          <Icon name="phone" className="size-5 text-pencil-yellow" />
          Call
        </a>
      </li>
      <li>
        <a href={site.whatsapp.href} className={item}>
          <Icon name="whatsapp" className="size-5 text-pencil-yellow" />
          WhatsApp
        </a>
      </li>
      <li>
        <Link href={enquiryHref} className={item}>
          <Icon name="enquire" className="size-5 text-pencil-yellow" />
          Enquire
        </Link>
      </li>
    </ul>
  );
}

/** Fixed to the bottom of the screen wherever the full navigation is hidden. */
export function BottomBar() {
  return (
    <HideDuringStory>
      <nav
        aria-label="Contact us"
        className="fixed inset-x-0 bottom-0 z-40 nav:hidden"
      >
        <BottomBarButtons />
      </nav>
    </HideDuringStory>
  );
}
