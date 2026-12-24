import type { Metadata } from "next";
import { Pencil } from "@/components/brand/pencil";
import { ButtonLink } from "@/components/ui/button";
import { notFoundPage } from "@/content/pages";
import { homeHref } from "@/content/site";

export const metadata: Metadata = { title: notFoundPage.title };

export default function NotFound() {
  return (
    <div className="wrap grid-page items-center gap-y-6 pb-10 pt-10 md:pb-20 md:pt-20">
      {/* The number, mostly rubbed out, with the eraser still on the page. */}
      <div
        aria-hidden="true"
        className="relative col-span-4 md:order-2 md:col-span-6"
      >
        <svg viewBox="0 0 520 250" className="w-full overflow-visible">
          <text
            x="0"
            y="195"
            fill="var(--graphite)"
            className="font-display"
            style={{ fontSize: 210, fontStretch: "125%", fontWeight: 650 }}
            textLength="500"
          >
            404
          </text>
          <path
            d="M-10 78 90 40 30 128 178 34 74 178 262 40 150 206 342 52 236 214 408 78 320 216"
            fill="none"
            stroke="var(--paper)"
            strokeWidth="30"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M96 226 104 229M140 236 150 233M188 228 194 232M236 238 247 236M282 230 289 234M60 238 66 235"
            stroke="var(--pencil-red)"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
        <Pencil className="absolute bottom-[8%] left-[58%] h-[62%] w-auto rotate-180" />
      </div>
      <div className="col-span-4 md:col-span-6">
        <h1 className="display-1">{notFoundPage.headline}</h1>
        <p className="lead mt-5">{notFoundPage.text}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={homeHref}>Go to Home</ButtonLink>
          <ButtonLink href="/work" look="secondary">
            See our work
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
