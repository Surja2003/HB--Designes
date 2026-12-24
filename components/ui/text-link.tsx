import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icon";

export function TextLink({
  href,
  arrow = false,
  children,
  className = "",
}: {
  href: string;
  arrow?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const classes = `group/link inline-flex items-center gap-2 font-semibold ${className}`;
  const contents = (
    <>
      <span className="pencil-link">{children}</span>
      {arrow ? (
        <Icon
          name="arrow"
          className="size-5 transition-transform duration-200 group-hover/link:translate-x-1"
        />
      ) : null}
    </>
  );

  return href.startsWith("/") ? (
    <Link href={href} className={classes}>
      {contents}
    </Link>
  ) : (
    <a href={href} className={classes}>
      {contents}
    </a>
  );
}
