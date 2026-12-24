import { useId } from "react";
import { Pencil } from "./pencil";

type GraphiteLineProps = {
  /** Show the pencil that is drawing the line, with its tip on the line's end. */
  pencil?: boolean;
  className?: string;
};

/**
 * One stroke of graphite, drawn left to right. The line stretches to any width.
 * The pencil does not: it is pinned to the point where the line ends.
 */
export function GraphiteLine({ pencil = false, className }: GraphiteLineProps) {
  const id = useId();

  return (
    <div aria-hidden="true" className={`relative ${className ?? ""}`}>
      {/* Applied from CSS, so the grain keeps its size however far the line
          is stretched. */}
      <svg width="0" height="0" className="absolute">
        <filter id={id} x="-2%" y="-50%" width="104%" height="200%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.7"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feColorMatrix
            in="noise"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.6 2.6"
            result="tooth"
          />
          <feComposite in="SourceGraphic" in2="tooth" operator="in" />
        </filter>
      </svg>
      <svg
        viewBox="0 0 1200 16"
        preserveAspectRatio="none"
        className="block h-4 w-full overflow-visible"
        style={{ filter: `url(#${id})` }}
      >
        <g
          fill="none"
          stroke="var(--graphite)"
          strokeLinecap="round"
        >
          <path
            vectorEffect="non-scaling-stroke"
            strokeWidth="3.25"
            d="M0 9C90 6.5 170 10.5 290 8.5S480 6 610 8.8 830 11 930 8.6 1110 7 1200 8"
          />
          <path
            vectorEffect="non-scaling-stroke"
            strokeWidth="1.5"
            strokeOpacity="0.7"
            d="M0 10.4C120 7.6 230 11.6 350 9.6S560 7.4 690 9.8 900 9.6 1010 7.9 1150 8.6 1200 8"
          />
        </g>
      </svg>
      {pencil ? (
        <Pencil className="absolute bottom-1/2 left-full h-20 w-auto" />
      ) : null}
    </div>
  );
}
