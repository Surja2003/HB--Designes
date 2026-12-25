import Image from "next/image";
import { serviceScenes } from "@/content/scenes";
import type { ServiceSlug } from "@/content/service-names";

/** The service's own illustration, from the 3D story. */
export function ScenePicture({
  slug,
  sizes,
  small = false,
  priority = false,
  className = "",
}: {
  slug: ServiceSlug;
  sizes: string;
  small?: boolean;
  priority?: boolean;
  className?: string;
}) {
  const scene = serviceScenes[slug];
  return (
    <Image
      src={small ? scene.small : scene.src}
      alt={scene.alt}
      width={small ? 800 : 1600}
      height={small ? 550 : 1100}
      sizes={sizes}
      priority={priority}
      className={`h-auto w-full rounded-cut bg-silver/30 ${className}`}
    />
  );
}
