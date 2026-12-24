import { ImageResponse } from "next/og";
import { logo } from "@/content/logo";
import { site } from "@/content/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${site.name}, ${site.tagline}`;

/** What people see when a page is shared: the logo between the pencil's stripes. */
export default function SharePicture() {
  const { width, height } = logo.viewBox;
  const tall = 330;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#fafaf7" }}>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
        <svg viewBox={`0 0 ${width} ${height}`} width={Math.round((tall * width) / height)} height={tall}>
          <path fill={logo.colours.mark} fillRule="evenodd" d={logo.mark} />
          <path fill={logo.colours.word} d={logo.word} />
        </svg>
      </div>
      <div style={{ display: "flex", height: 34, background: "#efc82a" }} />
      <div style={{ display: "flex", height: 34, background: "#e12129" }} />
      <div style={{ display: "flex", height: 34, background: "#efc82a" }} />
    </div>,
    size,
  );
}
