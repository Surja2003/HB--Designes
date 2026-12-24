import { logo } from "@/content/logo";
import { site } from "@/content/site";

type LogoProps = {
  /** "colour" on paper, "white" on slate or ink. */
  tone?: "colour" | "white";
  /** Drawn height in pixels. Never below 50, so DESIGNS stays readable. */
  height?: number;
  className?: string;
};

export function Logo({ tone = "colour", height = 56, className }: LogoProps) {
  const { viewBox, colours } = logo;
  const drawn = Math.max(50, height);
  const white = tone === "white";

  return (
    <svg
      viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
      width={Math.round((drawn * viewBox.width) / viewBox.height)}
      height={drawn}
      role="img"
      aria-label={site.name}
      className={className}
    >
      <path
        fill={white ? colours.reversed : colours.mark}
        fillRule="evenodd"
        d={logo.mark}
      />
      <path fill={white ? colours.reversed : colours.word} d={logo.word} />
    </svg>
  );
}
