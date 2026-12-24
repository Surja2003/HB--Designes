import type { ReactNode } from "react";

/** The opening of an inner page: headline, a line or two, and room for more. */
export function PageHero({
  headline,
  intro,
  children,
}: {
  headline: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="wrap pb-12 pt-10 md:pb-16 md:pt-20">
      <h1 className="display-1 max-w-[18ch]">{headline}</h1>
      {intro ? (
        <p className="lead measure mt-6 md:mt-8">{intro}</p>
      ) : null}
      {children}
    </div>
  );
}
