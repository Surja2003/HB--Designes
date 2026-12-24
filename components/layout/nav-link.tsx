"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/content/site";

/** A navigation link that knows when the visitor is on that page or below it. */
export function NavLink({
  item,
  className = "",
}: {
  item: NavItem;
  className?: string;
}) {
  const pathname = usePathname();
  const exact = pathname === item.href;
  const within = exact || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      aria-current={exact ? "page" : within ? "true" : undefined}
      className={`${className} ${within ? "pencil-link" : ""}`}
    >
      {item.label}
    </Link>
  );
}
