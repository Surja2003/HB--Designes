import * as THREE from "three";
import { cutEdge, gloss, opening, polygon, sheet, type PaperKit } from "./paper-kit";

export type Building = {
  /** The middle of its front, on the ground: x and z. */
  at: readonly [number, number];
  /** Which way it faces: 0 towards us, positive to its left. */
  turn: number;
  wide: number;
  deep: number;
  floors: number;
  bays: number;
  wall: string;
  trim: string;
  shutter: string;
  top: "gable" | "curve" | "steps" | "rail";
  ground: "shops" | "arches";
  round?: boolean;
  balcony?: readonly number[];
  sign?: SignPicture;
  awning?: readonly [string, string];
  tank?: boolean;
  start: number;
};

export type SignPicture = "cup" | "pot" | "fish" | "pencil" | "umbrella";

const floorHigh = 2.25;
const groundHigh = 2.7;
const card = 0.17;

export const heightOf = ({ floors }: Pick<Building, "floors">) =>
  groundHigh + (floors - 1) * floorHigh;

/** Repeatable odds, so the street is the same on every visit. */
export function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Pictures instead of shop names. We make up no businesses. */
export function picture(name: SignPicture): THREE.Shape[] {
  const round = (x: number, y: number, r: number, squash = 1) => {
    const shape = new THREE.Shape();
    shape.absellipse(x, y, r, r * squash, 0, Math.PI * 2, false, 0);
    return shape;
  };
  switch (name) {
    case "cup": {
      const cup = polygon([[-0.42, 0.36], [-0.3, -0.36], [0.24, -0.36], [0.36, 0.36]]);
      const ear = round(0.44, 0.04, 0.2);
      ear.holes.push(new THREE.Path().absarc(0.44, 0.04, 0.11, 0, Math.PI * 2, true));
      return [cup, ear];
    }
    case "pot": {
      const pot = new THREE.Shape();
      pot.moveTo(-0.3, 0.42);
      pot.quadraticCurveTo(-0.1, 0.26, -0.24, 0.16);
      pot.quadraticCurveTo(-0.62, -0.06, -0.26, -0.42);
      pot.lineTo(0.26, -0.42);
      pot.quadraticCurveTo(0.62, -0.06, 0.24, 0.16);
      pot.quadraticCurveTo(0.1, 0.26, 0.3, 0.42);
      pot.closePath();
      return [pot];
    }
    case "fish": {
      const fish = round(-0.1, 0, 0.44, 0.52);
      return [fish, polygon([[0.24, 0], [0.6, 0.28], [0.6, -0.28]])];
    }
    case "pencil":
      return [
        polygon([[-0.66, 0], [-0.36, 0.17], [0.6, 0.17], [0.6, -0.17], [-0.36, -0.17]]),
      ];
    case "umbrella": {
      const top = new THREE.Shape();
      top.absarc(0, -0.04, 0.46, 0, Math.PI, false);
      top.closePath();
      return [top, sheet(-0.03, -0.46, 0.06, 0.44)];
    }
  }
}

function roofLine(top: Building["top"], w: number, h: number): THREE.Shape {
  const l = w / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-l, 0);
  shape.lineTo(l, 0);
  if (top === "gable") {
    shape.lineTo(l, h + 0.55);
    shape.lineTo(w * 0.27, h + 0.55);
    shape.lineTo(0, h + 1.35);
    shape.lineTo(-w * 0.27, h + 0.55);
    shape.lineTo(-l, h + 0.55);
  } else if (top === "curve") {
    shape.lineTo(l, h + 0.5);
    shape.lineTo(w * 0.3, h + 0.5);
    shape.absarc(0, h + 0.5, w * 0.24, 0, Math.PI, false);
    shape.lineTo(-w * 0.3, h + 0.5);
    shape.lineTo(-l, h + 0.5);
  } else if (top === "steps") {
    for (const [x, y] of [
      [l, 0.4], [w * 0.34, 0.4], [w * 0.34, 0.78], [w * 0.17, 0.78], [w * 0.17, 1.15],
      [-w * 0.17, 1.15], [-w * 0.17, 0.78], [-w * 0.34, 0.78], [-w * 0.34, 0.4], [-l, 0.4],
    ] as const) shape.lineTo(x, h + y);
  } else {
    shape.lineTo(l, h + 0.12);
    shape.lineTo(-l, h + 0.12);
  }
  shape.closePath();
  return shape;
}

/** One old Kolkata house: shutters, sunshades, balconies and a shop below. */
export function buildHouse(kit: PaperKit, plan: Building, detail: number, seed: number) {
  const roll = dice(seed * 7919 + 13);
  const { wide: w, deep, floors, bays, wall, trim, shutter } = plan;
  const h = heightOf(plan);
  const full = detail > 0.6;
  const some = detail > 0.5;
  kit.place(plan.at[0], 0, plan.at[1], plan.turn);
  // It lies on its back, printed side up, until it stands.
  kit.fold = { lean: [-Math.sin(plan.turn), -Math.cos(plan.turn)], start: plan.start };

  const face = roofLine(plan.top, w, h);
  const gap = w / bays;
  const windowWide = Math.min(1, gap * 0.46);
  const windowHigh = 1.42;
  const places: { x: number; y: number }[] = [];
  for (let f = 1; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const x = (b + 0.5 - bays / 2) * gap;
      const y = groundHigh + (f - 1) * floorHigh + 0.42;
      places.push({ x, y });
      face.holes.push(opening(x, y, windowWide, windowHigh, plan.round ?? false));
    }
  }
  if (plan.top === "gable") face.holes.push(opening(0, h + 0.55, 0.36, 0.42, true));
  // The ground floor opens to the street.
  const doors = plan.ground === "arches" ? bays : Math.max(1, Math.round(bays / 2));
  const doorGap = w / doors;
  const doorWide = doorGap * (plan.ground === "arches" ? 0.6 : 0.78);
  const doorHigh = plan.ground === "arches" ? 2.1 : 1.85;
  for (let i = 0; i < doors; i++) {
    const x = (i + 0.5 - doors / 2) * doorGap;
    face.holes.push(opening(x, 0.02, doorWide, doorHigh, plan.ground === "arches"));
  }
  kit.card(face, 0, card, wall, cutEdge, some ? 7 : 4);

  // The rest of the house stands behind its front.
  const side = new THREE.Color(wall).multiplyScalar(0.82).getStyle();
  kit.box(0, 0, -deep / 2 - 0.06, w - 0.12, h, deep, side, { edge: side });
  kit.box(0, h, -deep / 2, w - 0.12, 0.34, deep - 0.05, side, { edge: "#CFC4AF" });

  // Windows: dark glass by day, lamp light by evening.
  places.forEach(({ x, y }, i) => {
    const l = x - windowWide / 2;
    const r = x + windowWide / 2;
    const glow = roll() < 0.76 ? { at: roll() * 0.92, power: 0.5 + roll() * 0.42 } : undefined;
    kit.shine = gloss.glass;
    kit.quad([l, y, 0.03], [r, y, 0.03], [r, y + windowHigh, 0.03], [l, y + windowHigh, 0.03], "#2A3236", glow);
    kit.shine = gloss.card;
    kit.box(x, y, 0.06, 0.05, windowHigh, 0.05, trim);
    kit.box(x, y + windowHigh * 0.6, 0.06, windowWide, 0.05, 0.05, trim);
    kit.box(x, y - 0.12, card + 0.07, windowWide + 0.26, 0.11, 0.22, trim, { edge: cutEdge });
    // The sunshade every Kolkata window has.
    if (!plan.round) {
      kit.within([x, y + windowHigh + 0.1, card], [0, 0.2, 0], () =>
        kit.box(0, 0, 0.24, windowWide + 0.42, 0.06, 0.52, trim, { edge: cutEdge }),
      );
    }
    // Louvred shutters, each left at its own angle.
    for (const hand of [-1, 1]) {
      const open = 0.25 + roll() * 0.75;
      const leaf = windowWide * 0.5;
      kit.within([x + hand * (windowWide / 2 + 0.01), y, card], [hand * -open, 0, 0], () => {
        kit.box((hand * leaf) / 2, 0.02, 0.03, leaf, windowHigh - 0.06, 0.05, shutter);
        if (!full) return;
        const slats = 6;
        const pale = new THREE.Color(shutter).lerp(new THREE.Color("#ffffff"), 0.22).getStyle();
        for (let k = 0; k < slats; k++) {
          const at = 0.12 + (k * (windowHigh - 0.3)) / slats;
          const a = (hand * leaf) / 2 - leaf * 0.36;
          const b = (hand * leaf) / 2 + leaf * 0.36;
          kit.quad([a, at, 0.09], [b, at, 0.09], [b, at + 0.12, 0.062], [a, at + 0.12, 0.062], pale);
        }
      });
    }
    void i;
  });

  // Bands and a cornice, so every floor has a line of shadow.
  for (let f = 1; f < floors; f++) {
    const y = groundHigh + (f - 1) * floorHigh;
    kit.box(0, y - 0.06, card + 0.05, w + 0.08, 0.14, 0.16, trim, { edge: cutEdge });
  }
  kit.box(0, h - 0.16, card + 0.12, w + 0.26, 0.17, 0.34, trim, { edge: cutEdge });
  if (some) {
    const teeth = Math.round(w / 0.42);
    for (let i = 0; i < teeth; i++) {
      kit.box((i + 0.5 - teeth / 2) * (w / teeth), h - 0.36, card + 0.09, 0.13, 0.2, 0.2, trim, { edge: cutEdge });
    }
  }
  if (plan.top === "rail") {
    const posts = Math.round(w / 0.34);
    for (let i = 0; i <= posts; i++) {
      const heavy = i % 5 === 0;
      if (!some && !heavy) continue;
      kit.box((i / posts - 0.5) * (w - 0.1), h + 0.1, 0.09, heavy ? 0.2 : 0.09, 0.62, heavy ? 0.2 : 0.09, trim, { edge: cutEdge });
    }
    kit.box(0, h + 0.7, 0.09, w + 0.06, 0.1, 0.24, trim, { edge: cutEdge });
  }

  // Balconies, with thin iron bars.
  for (const f of plan.balcony ?? []) {
    const y = groundHigh + (f - 1) * floorHigh + 0.08;
    const bw = w * 0.88;
    kit.box(0, y, card + 0.44, bw, 0.1, 0.92, trim, { edge: cutEdge });
    for (const x of [-0.42, -0.14, 0.14, 0.42]) {
      kit.beam([x * bw, y - 0.42, card], [x * bw, y, card + 0.62], 0.1, trim);
    }
    const bars = Math.round(bw / (full ? 0.2 : 0.42));
    for (let i = 0; i <= bars; i++) {
      kit.box((i / bars - 0.5) * (bw - 0.06), y + 0.1, card + 0.86, 0.035, 0.72, 0.035, "#3A3F42");
    }
    kit.box(0, y + 0.8, card + 0.86, bw, 0.06, 0.07, "#3A3F42");
    for (const s of [-1, 1]) {
      kit.beam([s * (bw / 2 - 0.03), y + 0.83, card], [s * (bw / 2 - 0.03), y + 0.83, card + 0.88], 0.06, "#3A3F42");
      kit.beam([s * (bw / 2 - 0.03), y + 0.4, card], [s * (bw / 2 - 0.03), y + 0.4, card + 0.88], 0.04, "#3A3F42");
    }
    // Washing on the rail.
    if (some) {
      let x = -bw * 0.4;
      for (const cloth of ["#E9E2D2", "#C8674B", "#7FA3B5", "#EFC82A"]) {
        const cw = 0.34 + roll() * 0.34;
        if (roll() > 0.35) {
          kit.quad([x, y + 0.22, card + 0.95], [x + cw, y + 0.26, card + 0.95], [x + cw, y + 0.85, card + 0.9], [x, y + 0.85, card + 0.9], cloth);
        }
        x += cw + 0.22;
      }
    }
  }

  // Shops glow first: they light up before the flats above them.
  for (let i = 0; i < doors; i++) {
    const x = (i + 0.5 - doors / 2) * doorGap;
    const l = x - doorWide / 2;
    const r = x + doorWide / 2;
    kit.quad([l, 0.02, 0.03], [r, 0.02, 0.03], [r, doorHigh, 0.03], [l, doorHigh, 0.03], "#4B4038", {
      at: 0.02 + roll() * 0.2,
      power: 0.85,
    });
    if (plan.ground === "arches") {
      kit.box(x, 0.02, 0.07, 0.06, doorHigh - 0.2, 0.05, shutter);
      kit.box(x, 0.95, 0.07, doorWide, 0.06, 0.05, shutter);
      continue;
    }
    // Goods on the counter, as plain blocks of colour.
    kit.box(x, 0.02, 0.1, doorWide * 0.96, 0.5, 0.1, shutter);
    if (some) {
      const count = Math.floor(doorWide / 0.34);
      for (let k = 0; k < count; k++) {
        const colour = ["#C8674B", "#E0A94E", "#9DBFA6", "#E7D9BC", "#7FA3B5"][Math.floor(roll() * 5)] as string;
        kit.box(l + 0.2 + k * 0.34, 0.52, 0.11, 0.24, 0.16 + roll() * 0.34, 0.1, colour);
      }
    }
    if (plan.awning) {
      const [one, two] = plan.awning;
      const stripes = Math.max(4, Math.round(doorWide / 0.34));
      for (let k = 0; k < stripes; k++) {
        const a = l - 0.12 + (k * (doorWide + 0.24)) / stripes;
        const b = a + (doorWide + 0.24) / stripes;
        const colour = k % 2 === 0 ? one : two;
        kit.quad([a, doorHigh - 0.32, card + 1.02], [b, doorHigh - 0.32, card + 1.02], [b, doorHigh + 0.12, card], [a, doorHigh + 0.12, card], colour);
        const m = (a + b) / 2;
        kit.quad([a, doorHigh - 0.5, card + 1.03], [m, doorHigh - 0.6, card + 1.03], [m, doorHigh - 0.32, card + 1.02], [a, doorHigh - 0.32, card + 1.02], colour);
        kit.quad([m, doorHigh - 0.6, card + 1.03], [b, doorHigh - 0.5, card + 1.03], [b, doorHigh - 0.32, card + 1.02], [m, doorHigh - 0.32, card + 1.02], colour);
      }
    }
  }
  if (plan.ground === "shops") {
    const y = doorHigh + 0.16;
    kit.box(0, y, card + 0.06, w * 0.92, groundHigh - doorHigh - 0.3, 0.12, shutter, { edge: cutEdge });
  }
  // A sign that sticks out over the pavement, with a picture on it.
  if (plan.sign) {
    const x = w / 2 - 0.35;
    const y = groundHigh + 0.55;
    kit.beam([x, y + 1.02, card], [x, y + 1.02, card + 1.3], 0.06, "#2E3238");
    kit.within([x, y + 0.42, card + 0.74], [Math.PI / 2, 0, 0], () => {
      const disc = new THREE.Shape();
      disc.absarc(0, 0, 0.62, 0, Math.PI * 2, false);
      kit.card(disc, -0.05, 0.1, "#F4EAD3", cutEdge, 14, true);
      const ring = new THREE.Shape();
      ring.absarc(0, 0, 0.62, 0, Math.PI * 2, false);
      ring.holes.push(new THREE.Path().absarc(0, 0, 0.55, 0, Math.PI * 2, true));
      kit.card(ring, 0.05, 0.02, "#C5281F", "#C5281F", 14);
      for (const shape of picture(plan.sign as SignPicture)) kit.card(shape, 0.05, 0.03, "#24282D", "#24282D", 6);
      kit.within([0, 0, 0], [Math.PI, 0, 0], () => {
        kit.card(ring, 0.05, 0.02, "#C5281F", "#C5281F", 14);
        for (const shape of picture(plan.sign as SignPicture)) kit.card(shape, 0.05, 0.03, "#24282D", "#24282D", 6);
      });
    });
  }
  // On the roof: a water tank on its stand, and an aerial.
  if (plan.tank) {
    const x = w * (roll() > 0.5 ? 0.22 : -0.22);
    const z = -deep * 0.5;
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) {
      kit.box(x + a, h + 0.3, z + b, 0.1, 0.6, 0.1, "#6E675B");
    }
    kit.drum(x, h + 0.9, z, 0.66, 1.05, "#3B4146", 14, 0.66, "#575D61");
    kit.drum(x, h + 1.95, z, 0.24, 0.12, "#575D61", 10);
    if (some) {
      const ax = -x * 1.3;
      kit.box(ax, h + 0.3, z, 0.05, 2.1, 0.05, "#5B6066");
      for (const [y, half] of [[2.1, 0.5], [1.85, 0.4], [1.6, 0.3]] as const) {
        kit.box(ax, h + y + 0.2, z, half * 2, 0.04, 0.04, "#5B6066");
      }
    }
  }
}

/** A tree in layers of cut green, like leaves of a book. */
export function buildTree(kit: PaperKit, x: number, z: number, high: number, start: number, seed: number) {
  const roll = dice(seed * 104729 + 3);
  kit.place(x, 0, z);
  kit.fold = { lean: [0, -1], start };
  kit.box(0, 0, 0, 0.22, high * 0.55, 0.22, "#7A5B40");
  const greens = ["#3F6B4F", "#55835A", "#6F9A62", "#8DB06F"];
  greens.forEach((green, layer) => {
    const r = high * (0.36 - layer * 0.055);
    const lobes = 9;
    const blob = new THREE.Shape();
    for (let i = 0; i <= lobes * 4; i++) {
      const a = (i / (lobes * 4)) * Math.PI * 2;
      const wave = 1 + 0.1 * Math.abs(Math.sin((a * lobes) / 2 + layer)) + 0.05 * Math.sin(a * 3 + layer * 2);
      const px = Math.cos(a) * r * wave;
      const py = Math.sin(a) * r * wave * 0.86;
      if (i === 0) blob.moveTo(px, py);
      else blob.lineTo(px, py);
    }
    kit.within(
      [(roll() - 0.5) * 0.4, high * (0.68 - layer * 0.03), -0.42 + layer * 0.3],
      [0, 0, roll() * 6],
      () => kit.card(blob, 0, 0.06, green, "#DDE6CF", 4, true),
    );
  });
}
