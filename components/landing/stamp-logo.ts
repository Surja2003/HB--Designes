import { logo } from "@/content/logo";

/** Puts the logo, small and on a white card, in the bottom right corner. */
export function stampLogo(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const across = width * 0.13;
  const scale = across / logo.viewBox.width;
  const tall = logo.viewBox.height * scale;
  const pad = across * 0.18;
  const x = width - across - pad * 2.6;
  const y = height - tall - pad * 2.6;
  ctx.fillStyle = "rgba(250,250,247,0.94)";
  ctx.fillRect(x - pad, y - pad, across + pad * 2, tall + pad * 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = logo.colours.mark;
  ctx.fill(new Path2D(logo.mark), "evenodd");
  ctx.fillStyle = logo.colours.word;
  ctx.fill(new Path2D(logo.word));
  ctx.restore();
}
