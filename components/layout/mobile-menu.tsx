"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import type { NavItem } from "@/content/site";
import { NavLink } from "./nav-link";

/**
 * The full-screen menu. A native modal dialog gives us the focus trap, the
 * Escape key and an inert page behind it.
 */
export function MobileMenu({
  items,
  logo,
  children,
}: {
  items: readonly NavItem[];
  logo: ReactNode;
  /** Buttons and address, rendered on the server. */
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const close = () => dialog.current?.close();

  // Turning a tablet to landscape brings back the full navigation.
  useEffect(() => {
    const wide = window.matchMedia("(width >= 56rem)");
    const onChange = () => wide.matches && dialog.current?.close();
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-controls={id}
        onClick={() => dialog.current?.showModal()}
        className="-mr-2 flex min-h-12 items-center gap-2 px-2 font-semibold"
      >
        Menu
        <Icon name="menu" className="size-7" />
      </button>

      <dialog
        ref={dialog}
        id={id}
        aria-label="Menu"
        data-surface="ink"
        // The layout stays mounted between pages, so any link must close it.
        onClick={(event) => {
          if ((event.target as Element).closest("a")) close();
        }}
        className="menu m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain"
      >
        <div className="flex min-h-full flex-col">
          <div className="wrap flex min-h-(--header-height) items-center justify-between">
            {logo}
            <button
              type="button"
              onClick={close}
              className="-mr-2 flex min-h-12 items-center gap-2 px-2 font-semibold"
            >
              Close
              <Icon name="close" className="size-7" />
            </button>
          </div>
          <nav aria-label="Menu" className="wrap my-auto py-6">
            <ul>
              {items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    className="display-1 inline-block py-2.5"
                  />
                </li>
              ))}
            </ul>
          </nav>
          <div className="wrap pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </div>
      </dialog>
    </>
  );
}
