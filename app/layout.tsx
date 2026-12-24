import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { BottomBar } from "@/components/layout/bottom-bar";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { site } from "@/content/site";
import { bangla, body, display } from "./fonts";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: {
    default: `${site.name}, ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  // Every page names its own address as the one to show in search.
  alternates: siteUrl ? { canonical: "./" } : undefined,
  openGraph: { siteName: site.name, locale: "en_IN", type: "website" },
  twitter: { card: "summary_large_image" },
  // Until the new domain is set, keep every build out of search results.
  robots: siteUrl ? undefined : { index: false, follow: false },
  // Phone numbers are already links. Stop iPhones restyling them.
  formatDetection: { telephone: false },
};

/** The business, in the form search engines read. Only confirmed facts. */
const business = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: site.name,
  description: site.description,
  telephone: site.phone.href.replace("tel:", ""),
  email: site.email.display,
  foundingDate: String(site.established),
  url: siteUrl,
  address: {
    "@type": "PostalAddress",
    streetAddress: `${site.office.street}, ${site.office.area}`,
    addressLocality: site.office.city,
    postalCode: site.office.postcode,
    addressCountry: "IN",
  },
};

export const viewport: Viewport = {
  themeColor: "#fafaf7",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${display.variable} ${body.variable} ${bangla.variable}`}
    >
      <head>
        {/* The landing's loader shows once a visit. Seen already: it stays
            away from the very first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('hb-registered')==='1'){var s=document.createElement('style');s.textContent='.registration{display:none}';document.head.appendChild(s)}}catch(e){}",
          }}
        />
      </head>
      {/* Leaves room under the footer for the bottom bar on small screens. */}
      <body className="flex min-h-dvh flex-col bg-slate pb-[calc(var(--bar-height)+env(safe-area-inset-bottom))] nav:pb-0">
        <a
          href="#main"
          className="fixed left-4 top-0 z-50 -translate-y-[120%] rounded-cut bg-ink px-5 py-3 font-semibold text-white focus:translate-y-4"
        >
          Skip to content
        </a>
        {/* Paper runs behind the header too, so no slate shows while it moves.
            The slate body is only for the area below the footer. */}
        <div className="flex-1 bg-paper">
          <Header />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <Footer />
        </div>
        <BottomBar />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replaceAll("<", "\\u003c") }}
        />
      </body>
    </html>
  );
}
