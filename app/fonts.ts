import { Anek_Bangla, Anek_Latin, Anybody } from "next/font/google";

/** Headings. The width axis is what gives HB Designs its wide, squared voice. */
export const display = Anybody({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-anybody",
  display: "swap",
  // A wide system fallback is defined in globals.css, so text does not jump.
  adjustFontFallback: false,
});

export const body = Anek_Latin({
  subsets: ["latin"],
  variable: "--font-anek-latin",
  display: "swap",
});

/** Bengali words only, so it is fetched when a page actually uses it. */
export const bangla = Anek_Bangla({
  subsets: ["bengali"],
  variable: "--font-anek-bangla",
  display: "swap",
  preload: false,
});
