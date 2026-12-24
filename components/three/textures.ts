import * as THREE from "three";
import { logo } from "@/content/logo";

/** Repeatable random numbers, so every visit paints the same grain. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function board(width: number, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D canvas");
  return { canvas, ctx };
}

function finish<T extends THREE.Texture>(texture: T, colour: boolean): T {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Fine paper, seen close. Red and green hold the slope of the surface, blue the
 * large soft mottling, alpha the height that graphite catches on.
 */
export function paperTexture(size: number): THREE.DataTexture {
  const n = 512;
  const { ctx } = board(n);
  const rnd = random(41);
  ctx.fillStyle = "rgb(128,128,128)";
  ctx.fillRect(0, 0, n, n);

  // Fibres: short curved hairs, wrapped so the sheet repeats without a seam.
  ctx.lineCap = "round";
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * n;
    const y = rnd() * n;
    const angle = rnd() * Math.PI * 2;
    const length = 5 + rnd() * 20;
    const bend = (rnd() - 0.5) * 12;
    const light = rnd() > 0.5;
    ctx.strokeStyle = light
      ? `rgba(255,255,255,${0.05 + rnd() * 0.13})`
      : `rgba(0,0,0,${0.05 + rnd() * 0.13})`;
    ctx.lineWidth = 0.6 + rnd() * 1.1;
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    for (const ox of [-n, 0, n]) {
      for (const oy of [-n, 0, n]) {
        if (x + ox < -40 || x + ox > n + 40 || y + oy < -40 || y + oy > n + 40) continue;
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.quadraticCurveTo(
          x + ox + dx / 2 - dy * 0.02 * bend,
          y + oy + dy / 2 + dx * 0.02 * bend,
          x + ox + dx,
          y + oy + dy,
        );
        ctx.stroke();
      }
    }
  }

  const source = ctx.getImageData(0, 0, n, n).data;
  const height = new Float32Array(n * n);
  for (let i = 0; i < height.length; i++) {
    height[i] = (source[i * 4] ?? 0) / 255 + (rnd() - 0.5) * 0.16;
  }
  const at = (x: number, y: number) =>
    height[((y + n) % n) * n + ((x + n) % n)] ?? 0;

  const data = new Uint8Array(n * n * 4);
  const tau = Math.PI * 2;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const sx = (at(x + 1, y) - at(x - 1, y)) * 0.5;
      const sy = (at(x, y + 1) - at(x, y - 1)) * 0.5;
      const u = (x / n) * tau;
      const v = (y / n) * tau;
      const mottle =
        0.5 +
        0.2 * Math.sin(u + 1.3 * Math.sin(v * 2)) +
        0.17 * Math.sin(v * 2 + 1.1 * Math.sin(u * 3 + 1)) +
        0.1 * Math.sin(u * 5 + v * 3);
      const soft =
        (at(x, y) * 2 + at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) / 6;
      data[i] = Math.round(128 + sx * 300);
      data[i + 1] = Math.round(128 + sy * 300);
      data[i + 2] = Math.round(mottle * 255);
      data[i + 3] = Math.round(Math.min(1, Math.max(0, 0.5 + (soft - 0.5) * 2.1)) * 255);
    }
  }
  void size;
  return finish(new THREE.DataTexture(data, n, n, THREE.RGBAFormat), false);
}

const red = "#E12129";
const yellow = "#EFC82A";

/** Where the HB stamp sits: which stripe, and how far along the body (0 to 1). */
const stamp = { stripe: 2, along: 0.74 };

/**
 * The lacquered body. Eight stripes round the pencil, a fine dark line between
 * each, and the HB mark pressed in silver foil near the end.
 * `surface` holds roughness in green and metal in blue, as three expects.
 */
export function lacquerTextures(size: number, around: number, along: number) {
  const colour = board(size);
  const surface = board(size);
  const rnd = random(7);
  const stripe = size / 8;

  surface.ctx.fillStyle = `rgb(0,${Math.round(0.35 * 255)},0)`;
  surface.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 8; i++) {
    colour.ctx.fillStyle = i % 2 === 0 ? red : yellow;
    colour.ctx.fillRect(i * stripe, 0, stripe + 1, size);
  }

  // Lacquer is never perfectly even. Long, barely visible runs along the wood.
  for (let i = 0; i < 520; i++) {
    const x = rnd() * size;
    colour.ctx.fillStyle =
      rnd() > 0.5 ? `rgba(255,255,255,${rnd() * 0.045})` : `rgba(60,10,0,${rnd() * 0.055})`;
    const h = size * (0.15 + rnd() * 0.7);
    colour.ctx.fillRect(x, rnd() * size - h / 2, 0.8 + rnd() * 2.4, h);
    surface.ctx.fillStyle = `rgba(0,${Math.round((0.28 + rnd() * 0.16) * 255)},0,0.35)`;
    surface.ctx.fillRect(x, rnd() * size - h / 2, 1 + rnd() * 3, h);
  }

  // The dark line sits in the soft corner between two faces.
  for (let i = 0; i <= 8; i++) {
    const x = i * stripe;
    const line = colour.ctx.createLinearGradient(x - 7, 0, x + 7, 0);
    line.addColorStop(0, "rgba(35,20,18,0)");
    line.addColorStop(0.36, "rgba(35,20,18,0.9)");
    line.addColorStop(0.64, "rgba(35,20,18,0.9)");
    line.addColorStop(1, "rgba(35,20,18,0)");
    colour.ctx.fillStyle = line;
    colour.ctx.fillRect(x - 7, 0, 14, size);
  }

  // The foil stamp reads along the pencil, from the point towards the eraser.
  const perAround = size / around;
  const perAlong = size / along;
  const { width, height } = logo.markViewBox;
  const tall = 0.27;
  const k = tall / height;
  const cx = (stamp.stripe + 0.5) * stripe + (tall / 2) * perAround;
  const cy = (1 - stamp.along) * size + ((width * k) / 2) * perAlong;
  const mark = new Path2D(logo.mark);
  for (const [target, fill] of [
    [colour.ctx, "#F2EEE6"],
    [surface.ctx, `rgb(0,${Math.round(0.3 * 255)},${Math.round(0.45 * 255)})`],
  ] as const) {
    target.save();
    target.setTransform(0, -perAlong * k, -perAround * k, 0, cx, cy);
    target.fillStyle = fill;
    target.fill(mark, "evenodd");
    target.restore();
  }

  return {
    map: finish(new THREE.CanvasTexture(colour.canvas), true),
    surface: finish(new THREE.CanvasTexture(surface.canvas), false),
  };
}

/** Pale wood with long grain, and the faint rings a sharpener's blade leaves. */
export function woodTextures(size: number) {
  const n = Math.min(size, 512);
  const colour = board(n);
  const bump = board(n);
  const rnd = random(23);
  colour.ctx.fillStyle = "#EDC393";
  colour.ctx.fillRect(0, 0, n, n);
  bump.ctx.fillStyle = "rgb(140,140,140)";
  bump.ctx.fillRect(0, 0, n, n);

  for (let i = 0; i < 330; i++) {
    const x = rnd() * n;
    const deep = rnd();
    const sway = (rnd() - 0.5) * 22;
    const width = 0.6 + rnd() * (deep > 0.86 ? 4.2 : 1.8);
    const tone = deep > 0.86 ? "164,96,46" : deep > 0.45 ? "205,146,88" : "255,226,184";
    for (const ox of [-n, 0, n]) {
      for (const [target, style] of [
        [colour.ctx, `rgba(${tone},${0.07 + rnd() * 0.19})`],
        [bump.ctx, `rgba(${deep > 0.45 ? "40,40,40" : "230,230,230"},${0.1 + rnd() * 0.3})`],
      ] as const) {
        target.strokeStyle = style;
        target.lineWidth = width;
        target.beginPath();
        target.moveTo(x + ox, -4);
        target.bezierCurveTo(x + ox + sway, n * 0.33, x + ox - sway, n * 0.66, x + ox, n + 4);
        target.stroke();
      }
    }
  }
  for (let i = 0; i < 46; i++) {
    bump.ctx.fillStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "0,0,0"},${0.05 + rnd() * 0.12})`;
    bump.ctx.fillRect(0, rnd() * n, n, 0.8 + rnd() * 2);
  }
  return {
    map: finish(new THREE.CanvasTexture(colour.canvas), true),
    bump: finish(new THREE.CanvasTexture(bump.canvas), false),
  };
}

/** A soft crumb for the eraser, and the fine scratches on graphite. */
export function grainTexture(kind: "rubber" | "graphite"): THREE.CanvasTexture {
  const n = 256;
  const { canvas, ctx } = board(n);
  const rnd = random(kind === "rubber" ? 91 : 57);
  ctx.fillStyle = "rgb(128,128,128)";
  ctx.fillRect(0, 0, n, n);
  const count = kind === "rubber" ? 5200 : 900;
  for (let i = 0; i < count; i++) {
    const shade = rnd() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${0.04 + rnd() * 0.16})`;
    if (kind === "rubber") {
      ctx.beginPath();
      ctx.arc(rnd() * n, rnd() * n, 0.5 + rnd() * 1.9, 0, 7);
      ctx.fill();
    } else {
      ctx.fillRect(rnd() * n, rnd() * n, 8 + rnd() * 60, 0.6 + rnd() * 1.4);
    }
  }
  return finish(new THREE.CanvasTexture(canvas), false);
}
