import { logo } from "@/content/logo";
import { site } from "@/content/site";

type LogoProps = {
  /**
   * By default the logo is in colour on paper and white on dark, following the
   * surface it sits on. "white" forces the white version.
   */
  tone?: "auto" | "white";
  /** Drawn height in pixels. Never below 50, so DESIGNS stays readable. */
  height?: number;
  className?: string;
};

export function Logo({ tone = "auto", height = 56, className }: LogoProps) {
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
        fill={white ? colours.reversed : `var(--logo, ${colours.mark})`}
        fillRule="evenodd"
        d={logo.mark}
      />
      <path fill={white ? colours.reversed : `var(--logo, ${colours.word})`} d={logo.word} />
    </svg>
  );
}
