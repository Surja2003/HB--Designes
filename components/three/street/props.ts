import * as THREE from "three";
import { opening, PaperKit, polygon, sheet, standing, type Fold } from "./paper-kit";
import { picture } from "./buildings";

/** A shape with a side view, pushed out to a width. Good for anything on wheels. */
function profile(kit: PaperKit, points: readonly (readonly [number, number])[], half: number, colour: string, edge = colour) {
  // Drawn facing along z: x in the drawing is z on the street.
  kit.within([0, 0, 0], [-Math.PI / 2, 0, 0], () =>
    kit.card(polygon(points), -half, half * 2, colour, edge, 4, true),
  );
}

/** Glass laid on a sloping piece of the outline. Points are [z, y]. */
function pane(kit: PaperKit, a: readonly [number, number], b: readonly [number, number], half: number, colour: string, out = 0.015, glow?: { at: number; power: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nz = (b[1] - a[1]) / len;
  const ny = -(b[0] - a[0]) / len;
  const p = (q: readonly [number, number], x: number) => [x, q[1] + ny * out, q[0] + nz * out] as const;
  kit.quad(p(a, -half), p(a, half), p(b, half), p(b, -half), colour, glow);
}

function wheel(kit: PaperKit, x: number, z: number, r: number, wide: number) {
  kit.within([x, r, z], [0, 0, Math.PI / 2], () => {
    kit.drum(0, -wide / 2, 0, r, wide, "#26282B", 14, r, "#26282B");
    kit.drum(0, wide / 2, 0, r * 0.56, 0.02, "#CFC9BC", 10);
    kit.within([0, 0, 0], [0, Math.PI, 0], () => kit.drum(0, wide / 2, 0, r * 0.56, 0.02, "#CFC9BC", 10));
  });
}

/** Built with its nose towards us (+z). */
export function taxi(): THREE.BufferGeometry {
  const kit = new PaperKit();
  const yellow = "#EFC02A";
  // The round-shouldered saloon that Kolkata's yellow taxis are known for.
  profile(kit, [
    [-2.02, 0.42], [2.05, 0.42], [2.12, 0.78], [2.02, 1.08], [1.72, 1.2], [0.92, 1.28],
    [-1.18, 1.28], [-1.78, 1.18], [-2.06, 0.98], [-2.12, 0.66],
  ], 0.82, yellow);
  profile(kit, [
    [0.98, 1.26], [0.42, 1.82], [0.08, 1.93], [-0.66, 1.93], [-0.98, 1.8], [-1.44, 1.26],
  ], 0.7, yellow);
  const glass = "#39464C";
  pane(kit, [0.93, 1.33], [0.47, 1.79], 0.6, glass);
  pane(kit, [-1.02, 1.74], [-1.38, 1.32], 0.56, glass);
  for (const s of [-1, 1]) {
    kit.within([s * 0.705, 0, 0], [(s * Math.PI) / 2, 0, 0], () => {
      const m = -s;
      kit.card(polygon([[m * 0.78, 1.33], [m * 0.36, 1.76], [m * -0.12, 1.8], [m * -0.12, 1.33]]), 0, 0.012, glass, glass);
      kit.card(polygon([[m * -0.2, 1.33], [m * -0.2, 1.8], [m * -0.84, 1.76], [m * -1.2, 1.33]]), 0, 0.012, glass, glass);
    });
    kit.box(s * 0.825, 0.78, 0, 0.02, 0.05, 3.7, "#2C2E30");
    for (const z of [1.28, -1.26]) wheel(kit, s * 0.72, z, 0.37, 0.24);
    kit.within([s * 0.56, 0.86, 2.06], [0, Math.PI / 2, 0], () => kit.drum(0, 0, 0, 0.16, 0.06, "#E8E0CC", 12, 0.15, "#FFF6DC"));
    kit.quad([s * 0.56 - 0.13, 0.74, 2.135], [s * 0.56 + 0.13, 0.74, 2.135], [s * 0.56 + 0.13, 0.98, 2.135], [s * 0.56 - 0.13, 0.98, 2.135], "#FFF6DC", { at: 0.12, power: 1.5 });
    kit.box(s * 0.62, 0.72, -2.1, 0.2, 0.2, 0.05, "#B5231C", { glow: { at: 0.12, power: 0.32 } });
  }
  // Grille, bumpers and the light on the roof.
  for (let i = 0; i < 5; i++) kit.box(0, 0.66 + i * 0.07, 2.1, 0.74, 0.03, 0.08, i % 2 ? "#E9E4D8" : "#5A5E60");
  kit.box(0, 0.4, 2.14, 1.66, 0.14, 0.12, "#D8D2C4");
  kit.box(0, 0.4, -2.12, 1.66, 0.14, 0.12, "#D8D2C4");
  kit.box(0, 1.92, -0.2, 0.46, 0.2, 0.2, "#F5EBD2", { glow: { at: 0.2, power: 0.55 } });
  return kit.build();
}

/** Nose towards us. A small lorry whose whole job is the panel it carries. */
export function van(): THREE.BufferGeometry {
  const kit = new PaperKit();
  const body = "#E9E3D5";
  profile(kit, [[1.05, 0.5], [2.7, 0.5], [2.78, 1.15], [2.6, 1.32], [2.28, 2.16], [1.05, 2.16]], 0.86, body);
  pane(kit, [2.58, 1.38], [2.31, 2.08], 0.74, "#39464C");
  kit.box(0, 0.5, -0.9, 1.6, 0.24, 3.8, "#4A5058");
  const red = "#E12129";
  for (const s of [-1, 1]) {
    for (const z of [1.86, -1.7]) wheel(kit, s * 0.74, z, 0.44, 0.26);
    kit.quad([s * 0.6 - 0.14, 0.72, 2.775], [s * 0.6 + 0.14, 0.72, 2.775], [s * 0.6 + 0.14, 0.94, 2.79], [s * 0.6 - 0.14, 0.94, 2.79], "#FFF6DC", { at: 0.1, power: 1.5 });
    kit.within([s * 0.865, 0, 1.75], [(s * Math.PI) / 2, 0, 0], () =>
      kit.card(sheet(-0.42, 1.32, 0.84, 0.68), 0, 0.012, "#39464C", "#39464C"),
    );
    // The panel: a pencil, drawn large.
    kit.within([s * 0.2, 0, -0.9], [(s * Math.PI) / 2, 0, 0], () => {
      kit.card(sheet(-1.92, 0.86, 3.84, 2.24), 0, 0.08, "#FAFAF7");
      kit.box(0, 0.74, 0.05, 4, 0.14, 0.2, "#4A5058");
      kit.box(0, 3.06, 0.05, 4, 0.14, 0.2, "#4A5058");
      kit.within([0, 1.98, 0.08], [0, 0, 0.32], () => {
        kit.card(polygon([[-1.42, 0], [-1.2, 0.09], [-1.2, -0.09]]), 0, 0.02, "#24282D", "#24282D");
        kit.card(polygon([[-1.2, 0.09], [-0.78, 0.27], [-0.78, -0.27], [-1.2, -0.09]]), 0, 0.02, "#EDC393", "#EDC393");
        kit.card(sheet(-0.78, 0.09, 1.86, 0.18), 0, 0.02, "#EFC82A", "#EFC82A");
        kit.card(sheet(-0.78, -0.09, 1.86, 0.18), 0, 0.02, red, red);
        kit.card(sheet(-0.78, -0.27, 1.86, 0.18), 0, 0.02, "#EFC82A", "#EFC82A");
        kit.card(sheet(1.08, -0.27, 0.3, 0.54), 0, 0.02, "#CDBDB8", "#CDBDB8");
      });
    });
  }
  // Seen from the front and the back, the panels make an A.
  kit.box(0, 0.74, 1.0, 0.6, 2.4, 0.06, "#4A5058");
  kit.box(0, 0.74, -2.8, 0.6, 2.4, 0.06, "#4A5058");
  kit.box(0, 0.48, 2.8, 1.72, 0.16, 0.12, "#5A5E60");
  return kit.build();
}

/** A single-deck tram, nose towards us, cream over green. */
export function tram(detail: number): THREE.BufferGeometry {
  const kit = new PaperKit();
  const long = 9.4;
  const half = 1.14;
  const cream = "#F0E2C0";
  const green = "#2F6B5B";
  for (const end of [1, -1]) {
    kit.within([0, 0, (end * long) / 2], [end > 0 ? 0 : Math.PI, 0, 0], () => {
      const front = new THREE.Shape();
      front.moveTo(-half, 0.5);
      front.lineTo(half, 0.5);
      front.lineTo(half, 2.72);
      front.quadraticCurveTo(half * 0.7, 3.24, 0, 3.26);
      front.quadraticCurveTo(-half * 0.7, 3.24, -half, 2.72);
      front.closePath();
      for (const x of [-0.7, 0, 0.7]) front.holes.push(opening(x, 1.66, x === 0 ? 0.68 : 0.5, 0.9, false));
      kit.card(front, 0, 0.14, cream);
      kit.card(sheet(-half, 0.5, half * 2, 0.98), 0.14, 0.03, green, "#E9DFC6");
      kit.quad([-half * 0.94, 1.6, 0.03], [half * 0.94, 1.6, 0.03], [half * 0.94, 2.62, 0.03], [-half * 0.94, 2.62, 0.03], "#3B4648", { at: 0.05, power: 0.75 });
      kit.within([0, 1.06, 0.17], [0, Math.PI / 2, 0], () => kit.drum(0, 0, 0, 0.2, 0.07, "#D8D2C4", 14, 0.18, "#FFF6DC"));
      kit.quad([-0.15, 0.91, 0.246], [0.15, 0.91, 0.246], [0.15, 1.21, 0.246], [-0.15, 1.21, 0.246], "#FFF6DC", { at: 0.03, power: end > 0 ? 1.7 : 0.1 });
      // Where the route would be: a plain lit blind, with no words on it.
      kit.box(0, 2.72, 0.16, 1, 0.3, 0.1, "#2E3238");
      kit.quad([-0.44, 2.76, 0.215], [0.44, 2.76, 0.215], [0.44, 2.98, 0.215], [-0.44, 2.98, 0.215], "#EFE3C2", { at: 0.04, power: 0.6 });
      kit.box(0, 0.28, 0.14, 1.5, 0.24, 0.3, "#3A3F42");
    });
  }
  for (const s of [-1, 1]) {
    kit.within([s * half, 0, 0], [(s * Math.PI) / 2, 0, 0], () => {
      const flank = sheet(-long / 2, 0.5, long, 2.24);
      const count = 9;
      const step = (long - 0.6) / count;
      for (let i = 0; i < count; i++) {
        flank.holes.push(opening((i + 0.5 - count / 2) * step, 1.62, step * 0.74, 0.86, false));
      }
      kit.card(flank, -0.1, 0.1, cream);
      kit.card(sheet(-long / 2, 0.5, long, 0.94), 0, 0.03, green, "#E9DFC6");
      kit.box(0, 1.46, 0.04, long, 0.05, 0.05, "#EFC82A");
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5 - count / 2) * step;
        const h = step * 0.37;
        kit.quad([x - h, 1.62, -0.08], [x + h, 1.62, -0.08], [x + h, 2.48, -0.08], [x - h, 2.48, -0.08], "#3B4648", {
          at: 0.05 + i * 0.012,
          power: 0.8,
        });
      }
    });
  }
  // The roof, curved in a few flat folds.
  const roof: [number, number][] = [[-half - 0.06, 2.7], [-half * 0.7, 3.12], [-0.3, 3.26], [0.3, 3.26], [half * 0.7, 3.12], [half + 0.06, 2.7]];
  for (let i = 1; i < roof.length; i++) {
    const a = roof[i - 1] as [number, number];
    const b = roof[i] as [number, number];
    kit.quad([a[0], a[1], long / 2], [b[0], b[1], long / 2], [b[0], b[1], -long / 2], [a[0], a[1], -long / 2], "#C9B98F");
  }
  kit.box(0, 0.24, 0, half * 1.7, 0.28, long * 0.92, "#3A3F42");
  for (const z of [-3, -2.1, 2.1, 3]) for (const s of [-1, 1]) wheel(kit, s * 0.62, z, 0.3, 0.14);
  // The arm that reaches for the wire.
  kit.beam([0, 3.26, -0.2], [0, 4.0, -1.5], 0.07, "#2E3238");
  kit.beam([0, 4.0, -1.5], [0, 4.98, -0.5], 0.06, "#2E3238");
  kit.box(0, 4.95, -0.5, 1.1, 0.07, 0.08, "#2E3238");
  if (detail > 0.5) for (const z of [1.2, 3]) kit.box(0, 3.24, z, 0.9, 0.16, 0.8, "#B5A67E");
  return kit.build();
}

/** A scooter and its rider, seen best from the side. Nose towards us. */
export function scooter(): THREE.BufferGeometry {
  const kit = new PaperKit();
  const blue = "#4E87A0";
  profile(kit, [[-0.86, 0.42], [-0.92, 0.78], [-0.6, 0.98], [0.06, 0.92], [0.1, 0.4], [0.5, 0.4], [0.7, 1.12], [0.82, 1.1], [0.66, 0.3], [0.1, 0.26], [-0.5, 0.3]], 0.2, blue, "#3E6F86");
  profile(kit, [[-0.82, 0.96], [-0.78, 1.06], [0, 1.02], [0.04, 0.92]], 0.18, "#2E3238");
  for (const z of [-0.56, 0.72]) wheel(kit, 0, z, 0.26, 0.14);
  kit.box(0, 1.14, 0.76, 0.72, 0.06, 0.06, "#2E3238");
  kit.quad([-0.1, 0.94, 0.83], [0.1, 0.94, 0.83], [0.1, 1.12, 0.84], [-0.1, 1.12, 0.84], "#FFF6DC", { at: 0.1, power: 1.5 });
  // The rider: a few folded pieces.
  profile(kit, [[-0.4, 1.02], [-0.44, 1.7], [-0.12, 1.76], [-0.02, 1.04]], 0.21, "#C8674B", "#B45A40");
  profile(kit, [[-0.36, 0.98], [-0.3, 1.14], [0.2, 1.12], [0.34, 0.44], [0.18, 0.42], [0.06, 0.94]], 0.17, "#3B4A5A");
  for (const s of [-1, 1]) kit.beam([s * 0.24, 1.6, -0.2], [s * 0.3, 1.18, 0.7], 0.1, "#B45A40");
  kit.box(0, 1.76, -0.22, 0.13, 0.1, 0.13, "#A8734F");
  const head = new THREE.Shape();
  head.absarc(-0.2, 1.98, 0.19, 0, Math.PI * 2, false);
  kit.within([0, 0, 0], [-Math.PI / 2, 0, 0], () => kit.card(head, -0.15, 0.3, "#EFC82A", "#D9B020", 8, true));
  kit.box(0, 1.86, -0.04, 0.24, 0.14, 0.05, "#39464C");
  return kit.build();
}

export type Walker = { body: THREE.BufferGeometry; head: THREE.BufferGeometry; neck: number };

/** Paper people, cut from the back, in three layers. */
export function walker(kind: 0 | 1 | 2): Walker {
  const kit = new PaperKit();
  const skin = ["#8F5F40", "#A8734F", "#9A6847"][kind] as string;
  const tall = [1.42, 1.54, 1.0][kind] as number;
  const k = tall / 1.5;
  const at = (points: readonly (readonly [number, number])[]) =>
    polygon(points.map(([x, y]) => [x * k, y * k] as const));
  if (kind === 0) {
    // A sari, with its border and its end over the shoulder.
    kit.card(at([[-0.3, 0.04], [0.32, 0.04], [0.24, 0.8], [0.2, 1.24], [-0.2, 1.24], [-0.22, 0.8]]), 0, 0.05, "#D9503F");
    kit.card(at([[-0.31, 0.04], [0.33, 0.04], [0.32, 0.14], [-0.3, 0.14]]), 0.05, 0.02, "#EFC82A", "#EFC82A");
    kit.card(at([[0.2, 1.24], [0.06, 1.26], [-0.26, 0.42], [-0.1, 0.36]]), 0.05, 0.025, "#EFC82A", "#F7F3E9");
    kit.card(at([[-0.2, 1.2], [-0.31, 0.8], [-0.24, 0.64], [-0.17, 0.8]]), -0.03, 0.04, skin, skin);
  } else if (kind === 1) {
    kit.card(at([[-0.22, 0.02], [-0.03, 0.02], [0, 0.62], [0.05, 0.02], [0.24, 0.02], [0.2, 0.78], [-0.2, 0.78]]), 0, 0.05, "#3B4A5A");
    kit.card(at([[-0.24, 0.66], [0.24, 0.66], [0.25, 1.22], [0.1, 1.3], [-0.1, 1.3], [-0.25, 1.22]]), 0.04, 0.05, "#F1E9D8");
    kit.card(at([[0.24, 1.18], [0.37, 0.74], [0.29, 0.7], [0.18, 1.0]]), 0.02, 0.04, "#F1E9D8");
    kit.card(at([[-0.24, 1.18], [-0.35, 0.76], [-0.27, 0.72], [-0.18, 1.0]]), 0.02, 0.04, "#F1E9D8");
    // A cloth bag on its strap.
    kit.card(at([[0.22, 0.52], [0.46, 0.52], [0.44, 0.8], [0.24, 0.8]]), 0.09, 0.04, "#C8674B");
    kit.beam([-0.18 * k, 1.26 * k, 0.1], [0.34 * k, 0.8 * k, 0.11], 0.035, "#C8674B", 0.02);
  } else {
    kit.card(at([[-0.2, 0.02], [-0.04, 0.02], [0, 0.5], [0.04, 0.02], [0.2, 0.02], [0.2, 0.62], [-0.2, 0.62]]), 0, 0.05, "#7A5B40");
    kit.card(at([[-0.25, 0.56], [0.25, 0.56], [0.23, 1.16], [-0.23, 1.16]]), 0.04, 0.05, "#5C93A8");
    kit.card(at([[-0.23, 1.12], [-0.4, 0.82], [-0.32, 0.76], [-0.18, 0.96]]), 0.02, 0.04, "#5C93A8");
    kit.card(at([[-0.16, 0.66], [0.16, 0.66], [0.16, 1.08], [-0.16, 1.08]]), 0.09, 0.07, "#E12129");
  }
  const head = new PaperKit();
  const r = kind === 2 ? 0.17 : 0.155;
  const round = new THREE.Shape();
  round.absarc(0, r, r, 0, Math.PI * 2, false);
  head.box(0, -0.09, 0.03, 0.1, 0.14, 0.05, skin);
  head.card(round, 0, 0.05, skin);
  const hair = new THREE.Shape();
  hair.absarc(0, r * 1.06, r * 1.12, -0.35, Math.PI + 0.35, false);
  hair.closePath();
  head.card(hair, 0.05, 0.035, "#26211E", "#4A423C");
  if (kind === 0) {
    const bun = new THREE.Shape();
    bun.absarc(0, r * 0.62, r * 0.55, 0, Math.PI * 2, false);
    head.card(bun, 0.085, 0.05, "#26211E", "#4A423C");
    const flower = new THREE.Shape();
    flower.absarc(r * 0.5, r * 0.8, r * 0.24, 0, Math.PI * 2, false);
    head.card(flower, 0.13, 0.02, "#F7F3E9");
  }
  return { body: kit.build(), head: head.build(), neck: (kind === 2 ? 1.2 : 1.32) * k };
}

/** Striped paper gores, a skirt and a basket. Its foot is at 0, 0, 0. */
export function balloon(detail: number): THREE.BufferGeometry {
  const kit = new PaperKit();
  const gores = 16;
  const rows = detail > 0.6 ? 14 : 9;
  const colours = ["#E12129", "#FAFAF7", "#EFC82A", "#FAFAF7"];
  const size = 2.35;
  const shape = (t: number): [number, number] => {
    // Round above, drawn in to a mouth below.
    const a = t * Math.PI * 0.86;
    const r = Math.sin(a) * size * (1 - 0.18 * smooth(0.55, 1, t));
    return [Math.max(t > 0.98 ? 0.55 : 0, r), 2.1 + size + Math.cos(a) * size * (t > 0.5 ? 1.18 : 1)];
  };
  for (let i = 0; i < gores; i++) {
    const colour = colours[i % 4] as string;
    for (let j = 0; j < rows; j++) {
      const [ra, ya] = shape(j / rows);
      const [rb, yb] = shape((j + 1) / rows);
      const p = (k: number, r: number, y: number) => {
        const a = ((i + k) / gores) * Math.PI * 2;
        return [Math.sin(a) * r, y, Math.cos(a) * r] as const;
      };
      kit.quad(p(0, rb, yb), p(1, rb, yb), p(1, ra, ya), p(0, ra, ya), colour);
    }
  }
  const [mouth, low] = shape(1);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    kit.beam([x * 0.36, 0.62, z * 0.36], [x * mouth * 0.7, low, z * mouth * 0.7], 0.04, "#5A4632");
  }
  kit.box(0, 0, 0, 0.8, 0.62, 0.8, "#A97B4C", { edge: "#8D6338" });
  kit.box(0, 0.56, 0, 0.92, 0.1, 0.92, "#D8B383", { edge: "#8D6338" });
  return kit.build();
}
function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** A bus shelter with a lit advertising panel at its end. Faces +z. */
export function buildShelter(kit: PaperKit, x: number, z: number, turn: number, start: number) {
  kit.place(x, 0, z, turn);
  kit.fold = { lean: [-Math.sin(turn), -Math.cos(turn)], start };
  const steel = "#4A5058";
  for (const px of [-1.7, 1.7]) for (const pz of [-0.5, 0.5]) kit.box(px, 0, pz, 0.1, 2.3, 0.1, steel);
  kit.within([0, 2.3, 0], [0, 0.07, 0], () => kit.box(0, 0, 0.1, 4, 0.12, 1.7, "#E12129", { edge: "#F7F3E9" }));
  kit.box(0, 0.5, -0.3, 2.4, 0.1, 0.5, "#A97B4C", { edge: "#D8B383" });
  kit.box(-0.9, 0, -0.3, 0.1, 0.5, 0.4, steel);
  kit.box(0.9, 0, -0.3, 0.1, 0.5, 0.4, steel);
  kit.quad([-1.7, 0.7, -0.5], [1.7, 0.7, -0.5], [1.7, 2.1, -0.5], [-1.7, 2.1, -0.5], "#A9BDBE");
  kit.within([2.05, 0, 0], [0, 0, 0], () => {
    kit.box(0, 0.35, 0, 0.16, 1.85, 1.1, steel);
    for (const s of [-1, 1]) {
      kit.within([s * 0.085, 0, 0], [(s * Math.PI) / 2, 0, 0], () => {
        kit.quad([-0.48, 0.45, 0], [0.48, 0.45, 0], [0.48, 2.1, 0], [-0.48, 2.1, 0], "#FAFAF7", { at: 0.08, power: 0.55 });
        kit.within([0, 1.3, 0], [0, 0, 0], () => {
          for (const shape of picture("pot")) kit.card(shape, 0.005, 0.02, "#C8674B", "#C8674B");
        });
      });
    }
  });
}

/** A street lamp with one arm over the road. */
export function buildLamp(kit: PaperKit, x: number, z: number, arm: number, start: number) {
  kit.place(x, 0, z);
  kit.fold = { lean: [-Math.sign(arm), 0], start };
  kit.drum(0, 0, 0, 0.16, 0.5, "#3A3F42", 8, 0.1);
  kit.box(0, 0.4, 0, 0.1, 4.7, 0.1, "#3A3F42");
  kit.beam([0, 4.9, 0], [arm, 5.35, 0], 0.08, "#3A3F42");
  kit.box(arm, 5.22, 0, 0.62, 0.12, 0.26, "#3A3F42");
  kit.quad([arm - 0.26, 5.21, -0.1], [arm + 0.26, 5.21, -0.1], [arm + 0.26, 5.21, 0.1], [arm - 0.26, 5.21, 0.1], "#FFF0CF", { at: 0.0, power: 1.7 });
}

/** Clouds in two layers of white card, hung on threads. */
export function buildCloud(kit: PaperKit, x: number, y: number, z: number, size: number, start: number) {
  kit.place(x, y, z);
  kit.fold = { lean: [0, 0], start, drops: true } satisfies Fold;
  const puff = (grow: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(-2.2 * grow, 0);
    shape.bezierCurveTo(-3 * grow, 0.1, -2.7 * grow, 1.1 * grow, -1.8 * grow, 0.9 * grow);
    shape.bezierCurveTo(-1.6 * grow, 1.9 * grow, -0.2 * grow, 2 * grow, 0.1 * grow, 1.3 * grow);
    shape.bezierCurveTo(0.7 * grow, 1.9 * grow, 1.8 * grow, 1.5 * grow, 1.6 * grow, 0.8 * grow);
    shape.bezierCurveTo(2.7 * grow, 0.9 * grow, 2.8 * grow, 0.05, 2.1 * grow, 0);
    shape.closePath();
    return shape;
  };
  kit.within([0, 0, 0], [0, 0, 0], () => {
    kit.card(puff(size), -0.2, 0.1, "#F6EBDD", cloudEdge, 8);
    kit.within([size * 0.7, -size * 0.35, 0], [0, 0, 0], () => kit.card(puff(size * 0.66), 0.25, 0.1, "#FFF8EE", cloudEdge, 8));
    for (const t of [-1.2, 1.1]) kit.box(t * size, size * 1.2, 0, 0.03, 30, 0.03, "#C9BFB0");
  });
}
const cloudEdge = "#FFFFFF";

/** Wires that the tram runs under, and the posts between them. */
export function buildWires(kit: PaperKit, x: number, near: number, far: number, half: number, start: number) {
  kit.place(0, 0, 0);
  kit.fold = { lean: [0, -1], start };
  kit.beam([x, 5.0, near], [x, 5.0, far], 0.035, "#2E3238");
  for (let z = near - 4; z > far; z -= 9) {
    kit.beam([-half, 5.7, z], [x, 5.06, z], 0.03, "#2E3238");
    kit.beam([x, 5.06, z], [half, 5.7, z], 0.03, "#2E3238");
    for (const s of [-1, 1]) kit.box(s * half, 0, z, 0.11, 5.8, 0.11, "#3A3F42");
  }
}

/** The big bridge over the river, far away, as one cut silhouette. */
export function buildBridge(kit: PaperKit, x: number, z: number, k: number, colour: string, start: number) {
  kit.place(x, 0, z);
  kit.fold = { lean: [0, -1], start };
  // Cantilever: two tall towers, the top line falling to the middle and ends.
  const top = (u: number) => {
    const a = Math.abs(u);
    if (a < 5) return 4.6 + (a / 5) ** 1.7 * 5.4;
    return 10 - ((a - 5) / 6.5) ** 0.8 * 7;
  };
  const deck = 2.6;
  const step = 1.25;
  const p = (u: number, y: number) => [u * k, y * k, 0] as const;
  for (let u = -11.25; u < 11.24; u += step) {
    const v = u + step;
    kit.beam(p(u, top(u)), p(v, top(v)), 0.34 * k, colour, 0.2);
    const middle = Math.abs(u + step / 2);
    const low = (w: number) => (Math.abs(w) < 5.01 ? deck + 0.3 : deck);
    kit.beam(p(u, low(u)), p(u, top(u)), (Math.abs(Math.abs(u) - 5) < 0.1 ? 0.6 : 0.2) * k, colour, 0.2);
    if (middle < 11) {
      const up = (u + step / 2 < 0) === (Math.abs(u) > 5);
      kit.beam(p(u, up ? low(u) : top(u)), p(v, up ? top(v) : low(v)), 0.16 * k, colour, 0.2);
    }
  }
  kit.box(0, deck * k, 0, 27 * k, 0.42 * k, 0.3, colour);
  for (const u of [-5, 5]) kit.box(u * k, 0, 0, 1.5 * k, deck * k, 0.5, colour);
}

/** Far roofs in one flat piece, with a few lit windows. */
export function buildSkyline(kit: PaperKit, z: number, from: number, to: number, low: number, high: number, colour: string, start: number, seed: number) {
  let s = seed;
  const roll = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  kit.place(0, 0, z);
  kit.fold = { lean: [0, -1], start };
  const points: [number, number][] = [[from, 0]];
  const lights: [number, number][] = [];
  let x = from;
  while (x < to) {
    const w = 1.6 + roll() * 2.6;
    const h = low + roll() * (high - low);
    const r = Math.min(to, x + w);
    points.push([x, h]);
    if (roll() > 0.66) {
      points.push([x + w * 0.3, h], [x + w * 0.3, h + 0.9], [x + w * 0.6, h + 0.9], [x + w * 0.6, h]);
    }
    points.push([r, h]);
    for (let i = 0; i < 3; i++) if (roll() > 0.45) lights.push([x + 0.4 + roll() * (w - 0.8), h - 0.8 - roll() * h * 0.4]);
    x = r;
  }
  points.push([to, 0]);
  points.reverse();
  kit.card(polygon(points), 0, 0.1, colour, colour);
  for (const [lx, ly] of lights) {
    kit.quad([lx, ly, 0.13], [lx + 0.26, ly, 0.13], [lx + 0.26, ly + 0.36, 0.13], [lx, ly + 0.36, 0.13], colour, { at: 0.3 + roll() * 0.65, power: 0.6 });
  }
}

export { standing };
