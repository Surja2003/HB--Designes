import { unconfirmed, type Fact } from "@/lib/facts";
import { images, type SiteImage } from "./images";

export type Portrait = {
  image: SiteImage;
  /** From the client. We never guess who a portrait shows. */
  caption: string;
};

export const portraits: readonly Fact<Portrait>[] = [
  images.portrait,
  images.portrait2,
  images.portrait3,
  images.portrait4,
  images.portrait5,
].map((image) =>
  unconfirmed({ image, caption: "Caption, to be supplied" }),
);

export const illustrations = {
  headline: "Faces, drawn on a screen.",
  intro:
    "Our digital portraits start the way everything here does, with a line. Then come the shadows, the skin and the light in the eyes.",
  empty:
    "We are choosing which portraits to hang here. If you would like one drawn, tell us who it is for.",
} as const;
