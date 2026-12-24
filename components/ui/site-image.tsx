import Image from "next/image";
import type { SiteImage as SiteImageData } from "@/content/images";
import { showUnconfirmed } from "@/lib/facts";

/**
 * A picture from content/images.ts. Until the client supplies the file it is a
 * labelled grey placeholder at the right shape. Like any missing fact, the
 * placeholder does not appear in production.
 */
export function SiteImage({
  image,
  sizes = "100vw",
  className = "",
}: {
  image: SiteImageData;
  sizes?: string;
  className?: string;
}) {
  const { src, alt, label, width, height } = image;

  if (src) {
    return (
      <Image
        {...{ src, alt, width, height, sizes }}
        className={`h-auto w-full rounded-cut ${className}`}
      />
    );
  }

  if (!showUnconfirmed) return null;

  return (
    <div
      role="img"
      aria-label={`Placeholder: ${label}`}
      style={{ aspectRatio: `${width} / ${height}` }}
      className={`flex w-full items-end overflow-hidden rounded-cut bg-silver p-3 text-ink ${className}`}
    >
      <span className="small leading-snug">
        {label}
        <br />
        {width} × {height}
      </span>
    </div>
  );
}
