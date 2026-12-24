import { ImageResponse } from "next/og";
import { logo } from "@/content/logo";

/** The HB part of the logo on paper, as a square picture for browser icons. */
export function markImage(size: number) {
  const { width, height } = logo.markViewBox;
  const drawn = Math.round(size * 0.84);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#fafaf7",
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={drawn}
        height={Math.round((drawn * height) / width)}
      >
        <path fill={logo.colours.mark} fillRule="evenodd" d={logo.mark} />
      </svg>
    </div>,
    { width: size, height: size },
  );
}
