import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "./icon";

type Look = "primary" | "secondary";

const base =
  "group/button inline-flex min-h-13 items-center justify-center gap-2.5 rounded-cut px-6 py-3 text-[1.0625rem] font-semibold leading-tight transition-colors duration-200";

const looks: Record<Look, string> = {
  primary: "bg-(--btn-bg) text-(--btn-fg) hover:bg-(--btn-bg-hover)",
  secondary:
    "border-[1.5px] border-fg text-fg hover:bg-fg hover:text-(--surface)",
};

const disabledLook =
  "disabled:cursor-not-allowed disabled:border-[1.5px] disabled:border-dashed disabled:border-fg-soft disabled:bg-transparent disabled:text-fg-soft";

type Shared = {
  look?: Look;
  icon?: IconName;
  /** Adds an arrow that moves forward a little on hover. */
  arrow?: boolean;
  children: ReactNode;
};

function Contents({ icon, arrow, children }: Omit<Shared, "look">) {
  return (
    <>
      {icon ? <Icon name={icon} className="size-5" /> : null}
      <span>{children}</span>
      {arrow ? (
        <Icon
          name="arrow"
          className="size-5 transition-transform duration-200 group-hover/button:translate-x-1"
        />
      ) : null}
    </>
  );
}

export function ButtonLink({
  look = "primary",
  icon,
  arrow,
  children,
  className = "",
  href,
  ...rest
}: Shared & Omit<ComponentProps<"a">, "href" | "children"> & { href: string }) {
  const classes = `${base} ${looks[look]} ${className}`;
  const contents = (
    <Contents icon={icon} arrow={arrow}>
      {children}
    </Contents>
  );

  // Phone, email and outside links are plain anchors.
  return href.startsWith("/") ? (
    <Link href={href} className={classes} {...rest}>
      {contents}
    </Link>
  ) : (
    <a href={href} className={classes} {...rest}>
      {contents}
    </a>
  );
}

export function Button({
  look = "primary",
  icon,
  arrow,
  busy = false,
  children,
  className = "",
  type = "button",
  ...rest
}: Shared &
  Omit<ComponentProps<"button">, "children"> & {
    /** Being sent. Stays focusable, and says so to screen readers. */
    busy?: boolean;
  }) {
  return (
    <button
      type={type}
      aria-disabled={busy || undefined}
      className={`${base} ${looks[look]} ${disabledLook} ${busy ? "cursor-progress opacity-80" : ""} ${className}`}
      {...rest}
    >
      <Contents icon={icon} arrow={arrow && !busy}>
        {children}
      </Contents>
    </button>
  );
}
