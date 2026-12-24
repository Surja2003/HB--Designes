import * as THREE from "three";
import { body, headlamp, wheel, type Part } from "./coachwork";
import { gloss, PaperKit, polygon, sheet, standing, type Fold } from "./paper-kit";
import { picture } from "./buildings";

/** A shape with a side view, pushed out to a width. Good for anything on wheels. */
function profile(kit: PaperKit, points: readonly (readonly [number, number])[], half: number, colour: string, edge = colour) {
  // Drawn facing along z: x in the drawing is z on the street.
  kit.within([0, 0, 0], [-Math.PI / 2, 0, 0], () =>
    kit.card(polygon(points), -half, half * 2, colour, edge, 4, true),
  );
}

/** Built with its nose towards us (+z). */
export function taxi(): THREE.BufferGeometry {
  const kit = new PaperKit();
  const paint = { colour: "#F2B90F", shine: gloss.paint };
  const glass = { colour: "#1E272B", shine: gloss.glass };
  // The round-shouldered saloon that Kolkata's yellow taxis are known for.
  body(kit, [
    { y: 0.3, half: 0.74, nose: 1.98, tail: -1.98, corner: 0.34, bulge: 0.05 },
    { y: 0.42, half: 0.84, nose: 2.1, tail: -2.1, corner: 0.42, bulge: 0.08 },
    { y: 0.62, half: 0.885, nose: 2.15, tail: -2.16, corner: 0.46, bulge: 0.09 },
    { y: 0.82, half: 0.885, nose: 2.14, tail: -2.15, corner: 0.48, bulge: 0.09 },
    { y: 0.98, half: 0.85, nose: 2.06, tail: -2.06, corner: 0.5, bulge: 0.08 },
    { y: 1.08, half: 0.78, nose: 1.92, tail: -1.9, corner: 0.5, bulge: 0.07 },
    { y: 1.16, half: 0.66, nose: 1.72, tail: -1.72, corner: 0.48, bulge: 0.06 },
    { y: 1.22, half: 0.46, nose: 1.4, tail: -1.5, corner: 0.4 },
    { y: 1.24, half: 0.1, nose: 0.9, tail: -1.1, corner: 0.09 },
  ], [0, 0.2, 0.4, 0.6, 0.8, 1], () => paint);
  // The cabin: glass between posts, under a domed roof.
  const post = (part: Part, stop: number) =>
    part === "noseCorner" ? stop >= 1 : part === "tailCorner" ? true : part === "side" ? stop % 2 === 0 : false;
  body(kit, [
    { y: 1.1, half: 0.76, nose: 1.02, tail: -1.36, corner: 0.3, bulge: 0.05 },
    { y: 1.27, half: 0.745, nose: 0.93, tail: -1.3, corner: 0.3, bulge: 0.05 },
    { y: 1.5, half: 0.7, nose: 0.68, tail: -1.14, corner: 0.3, bulge: 0.05 },
    { y: 1.71, half: 0.645, nose: 0.46, tail: -0.98, corner: 0.3, bulge: 0.04 },
    { y: 1.8, half: 0.6, nose: 0.36, tail: -0.9, corner: 0.3, bulge: 0.03 },
    { y: 1.87, half: 0.5, nose: 0.22, tail: -0.78, corner: 0.28 },
    { y: 1.905, half: 0.32, nose: 0.02, tail: -0.58, corner: 0.2 },
    { y: 1.915, half: 0.06, nose: -0.2, tail: -0.34, corner: 0.05 },
  ], [0, 0.06, 0.46, 0.54, 0.92, 1], (band, part, stop) => (band === 1 || band === 2) && !post(part, stop) ? glass : paint);
  for (const s of [-1, 1] as const) {
    // Arches first, so the wheels sit in shadow.
    for (const z of [1.28, -1.26]) {
      kit.within([s * 0.872, 0.4, z], [(s * Math.PI) / 2, 0, 0], () => {
        const arch = new THREE.Shape();
        arch.absarc(0, 0, 0.45, 0, Math.PI, false);
        arch.lineTo(-0.45, -0.1);
        arch.lineTo(0.45, -0.1);
        kit.card(arch, 0, 0.02, "#141517", "#141517", 16);
      });
      wheel(kit, s * 0.8, z, 0.36, 0.24, s);
    }
    kit.shine = gloss.chrome;
    // A trim line, door handles and the wing mirror.
    kit.box(s * 0.888, 0.8, -0.02, 0.014, 0.03, 3.1, "#C9CDCF");
    for (const z of [0.12, -0.72]) kit.box(s * 0.875, 0.98, z, 0.03, 0.03, 0.15, "#C9CDCF");
    kit.box(s * 0.86, 1.2, 0.84, 0.16, 0.09, 0.05, "#C9CDCF");
    kit.shine = gloss.card;
    headlamp(kit, s * 0.6, 0.86, 2.13, 0.14);
    kit.shine = gloss.glass;
    kit.within([s * 0.6, 0.62, 2.17], [0, Math.PI / 2, 0], () => kit.drum(0, 0, 0, 0.055, 0.04, "#E58A1F", 12, 0.045));
    kit.within([s * 0.6, 0.84, -2.16], [0, -Math.PI / 2, 0], () => kit.drum(0, 0, 0, 0.1, 0.05, "#B5140F", 16, 0.085, "#D3201A", { at: 0.12, power: 0.45 }));
    kit.shine = gloss.card;
  }
  // The wide grille, bumpers, plates and the light on the roof.
  kit.shine = gloss.chrome;
  kit.box(0, 0.56, 2.2, 0.72, 0.3, 0.05, "#D9DCDE");
  kit.shine = gloss.rubber;
  for (let i = 0; i < 4; i++) kit.box(0, 0.585 + i * 0.066, 2.215, 0.66, 0.036, 0.035, "#17191B");
  kit.shine = gloss.chrome;
  for (const s of [-1, 1]) {
    kit.box(0, 0.34, s * 2.26, 1.66, 0.13, 0.1, "#D9DCDE");
    for (const x of [-0.42, 0.42]) kit.box(x, 0.3, s * 2.3, 0.09, 0.24, 0.09, "#D9DCDE");
  }
  kit.shine = gloss.paint;
  kit.box(0, 0.5, -2.27, 0.52, 0.14, 0.03, "#F3D34A");
  kit.shine = gloss.glass;
  kit.box(0, 1.9, -0.2, 0.44, 0.15, 0.17, "#F8F1DC", { glow: { at: 0.2, power: 0.6 } });
  return kit.build();
}

/** Nose towards us. A small lorry whose whole job is the panel it carries. */
export function van(): THREE.BufferGeometry {
  const kit = new PaperKit();
  const paint = { colour: "#E6E4DE", shine: gloss.paint };
  const glass = { colour: "#1E272B", shine: gloss.glass };
  body(kit, [
    { y: 0.42, half: 0.82, nose: 2.72, tail: 1.02, corner: 0.2, bulge: 0.04 },
    { y: 0.6, half: 0.88, nose: 2.82, tail: 1, corner: 0.24, bulge: 0.06 },
    { y: 1.05, half: 0.89, nose: 2.82, tail: 1, corner: 0.26, bulge: 0.06 },
    { y: 1.34, half: 0.875, nose: 2.72, tail: 1, corner: 0.26, bulge: 0.06 },
    { y: 1.7, half: 0.85, nose: 2.52, tail: 1, corner: 0.24, bulge: 0.05 },
    { y: 2.06, half: 0.81, nose: 2.32, tail: 1.02, corner: 0.24, bulge: 0.05 },
    { y: 2.17, half: 0.74, nose: 2.2, tail: 1.08, corner: 0.22 },
    { y: 2.23, half: 0.5, nose: 1.96, tail: 1.3, corner: 0.16 },
    { y: 2.24, half: 0.06, nose: 1.66, tail: 1.58, corner: 0.03 },
  ], [0, 0.08, 0.86, 1], (band, part, stop) =>
    (band === 3 || band === 4) && (part === "nose" || (part === "noseCorner" && stop < 1) || (part === "side" && stop === 1)) ? glass : paint);
  kit.shine = gloss.rubber;
  kit.box(0, 0.5, -0.9, 1.6, 0.24, 3.8, "#2B2E31");
  const red = "#E12129";
  for (const s of [-1, 1] as const) {
    for (const z of [1.9, -1.7]) wheel(kit, s * 0.76, z, 0.42, 0.28, s);
    headlamp(kit, s * 0.6, 0.86, 2.83, 0.13);
    kit.shine = gloss.card;
    // The panel: a pencil, drawn large.
    kit.within([s * 0.2, 0, -0.9], [(s * Math.PI) / 2, 0, 0], () => {
      kit.shine = gloss.paint * 0.6;
      kit.card(sheet(-1.92, 0.86, 3.84, 2.24), 0, 0.08, "#FAFAF7");
      kit.shine = gloss.rubber;
      kit.box(0, 0.74, 0.05, 4, 0.14, 0.2, "#3A3F44");
      kit.box(0, 3.06, 0.05, 4, 0.14, 0.2, "#3A3F44");
      kit.shine = gloss.card;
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
  kit.shine = gloss.rubber;
  kit.box(0, 0.74, 1.0, 0.6, 2.4, 0.06, "#3A3F44");
  kit.box(0, 0.74, -2.8, 0.6, 2.4, 0.06, "#3A3F44");
  kit.shine = gloss.chrome;
  kit.box(0, 0.42, 2.88, 1.7, 0.15, 0.1, "#A9AEB2");
  return kit.build();
}

/** A single-deck tram, nose towards us, cream over green. */
export function tram(detail: number): THREE.BufferGeometry {
  const kit = new PaperKit();
  const long = 9.4;
  const end = long / 2;
  const cream = { colour: "#EBDCB4", shine: gloss.paint * 0.7 };
  const green = { colour: "#1F5A49", shine: gloss.paint };
  const line = { colour: "#E8BE2B", shine: gloss.paint };
  const roof = { colour: "#B9AB86", shine: gloss.rubber };
  const windows = 9;
  // Posts are thin, windows are wide, all along the side.
  const stops: number[] = [];
  for (let i = 0; i < windows; i++) stops.push(i / windows, (i + 0.14) / windows);
  stops.push(1);
  body(kit, [
    { y: 0.42, half: 1.06, nose: end - 0.12, tail: -end + 0.12, corner: 0.42, bulge: 0.1 },
    { y: 0.56, half: 1.14, nose: end, tail: -end, corner: 0.46, bulge: 0.14 },
    { y: 1.4, half: 1.16, nose: end + 0.02, tail: -end - 0.02, corner: 0.46, bulge: 0.14 },
    { y: 1.47, half: 1.16, nose: end + 0.02, tail: -end - 0.02, corner: 0.46, bulge: 0.14 },
    { y: 1.64, half: 1.155, nose: end + 0.01, tail: -end - 0.01, corner: 0.46, bulge: 0.14 },
    { y: 2.1, half: 1.14, nose: end - 0.03, tail: -end + 0.03, corner: 0.46, bulge: 0.13 },
    { y: 2.5, half: 1.12, nose: end - 0.08, tail: -end + 0.08, corner: 0.46, bulge: 0.12 },
    { y: 2.74, half: 1.12, nose: end - 0.1, tail: -end + 0.1, corner: 0.46, bulge: 0.12 },
    { y: 2.8, half: 1.17, nose: end - 0.04, tail: -end + 0.04, corner: 0.48, bulge: 0.12 },
    { y: 2.98, half: 1.02, nose: end - 0.26, tail: -end + 0.26, corner: 0.5, bulge: 0.1 },
    { y: 3.14, half: 0.74, nose: end - 0.66, tail: -end + 0.66, corner: 0.5, bulge: 0.06 },
    { y: 3.22, half: 0.4, nose: end - 1.1, tail: -end + 1.1, corner: 0.34 },
    { y: 3.24, half: 0.04, nose: end - 1.5, tail: -end + 1.5, corner: 0.02 },
  ], stops, (band, part, stop) => {
    if (band >= 7) return roof;
    if (band === 2) return line;
    if (band < 2) return green;
    if (band === 4 || band === 5) {
      const open = part === "side" ? stop % 2 === 1 : (part === "nose" || part === "tail") && stop !== 1 && stop !== 4;
      if (open) return { colour: "#28343A", shine: gloss.glass, glow: { at: 0.05 + stop * 0.006, power: part === "side" ? 0.85 : 0.6 } };
    }
    return cream;
  });
  for (const s of [1, -1]) {
    kit.within([0, 0, s * (end + 0.15)], [s > 0 ? 0 : Math.PI, 0, 0], () => {
      headlamp(kit, 0, 1.02, 0.02, 0.17, s > 0 ? 1.7 : 0.1);
      kit.shine = gloss.rubber;
      // Where the route would be: a plain lit blind, with no words on it.
      kit.box(0, 2.52, -0.06, 1.06, 0.27, 0.1, "#17191B");
      kit.shine = gloss.glass;
      kit.quad([-0.48, 2.55, 0], [0.48, 2.55, 0], [0.48, 2.75, 0], [-0.48, 2.75, 0], "#EFE3C2", { at: 0.04, power: 0.6 });
      kit.shine = gloss.rubber;
      kit.box(0, 0.24, -0.04, 1.6, 0.24, 0.3, "#26292C");
      kit.shine = gloss.chrome;
      kit.box(0, 0.46, 0.02, 1.7, 0.05, 0.06, "#B9BDC0");
    });
  }
  kit.shine = gloss.rubber;
  kit.box(0, 0.22, 0, 1.9, 0.26, long * 0.9, "#1E2022");
  for (const z of [-3, -2.1, 2.1, 3]) for (const s of [-1, 1] as const) wheel(kit, s * 0.72, z, 0.3, 0.14, s);
  // The arm that reaches for the wire.
  kit.beam([0, 3.22, -0.2], [0, 4.0, -1.5], 0.06, "#26292C");
  kit.beam([0, 4.0, -1.5], [0, 4.98, -0.5], 0.05, "#26292C");
  kit.box(0, 4.95, -0.5, 1.1, 0.05, 0.07, "#26292C");
  if (detail > 0.5) for (const z of [1.2, 3]) kit.box(0, 3.18, z, 0.9, 0.16, 0.8, "#A3966F");
  return kit.build();
}

/** A scooter and its rider, seen best from the side. Nose towards us. */
export function scooter(): THREE.BufferGeometry {
  const kit = new PaperKit();
  const paint = { colour: "#2E7C9C", shine: gloss.paint };
  // The round tail over the back wheel, the footboard, and the curved shield.
  body(kit, [
    { y: 0.34, half: 0.13, nose: -0.06, tail: -0.86, corner: 0.12 },
    { y: 0.52, half: 0.23, nose: 0, tail: -0.96, corner: 0.22 },
    { y: 0.74, half: 0.235, nose: 0.02, tail: -0.96, corner: 0.22 },
    { y: 0.9, half: 0.17, nose: 0, tail: -0.84, corner: 0.16 },
    { y: 0.95, half: 0.05, nose: -0.2, tail: -0.6, corner: 0.04 },
  ], [0, 0.5, 1], () => paint);
  kit.shine = gloss.paint;
  kit.box(0, 0.32, 0.24, 0.36, 0.06, 0.62, "#26687F");
  body(kit, [
    { y: 0.34, half: 0.2, nose: 0.6, tail: 0.5, corner: 0.05, bulge: 0.05 },
    { y: 0.7, half: 0.25, nose: 0.72, tail: 0.62, corner: 0.05, bulge: 0.07 },
    { y: 1.02, half: 0.2, nose: 0.78, tail: 0.68, corner: 0.05, bulge: 0.06 },
    { y: 1.16, half: 0.1, nose: 0.82, tail: 0.7, corner: 0.05, bulge: 0.02 },
  ], [0, 1], () => paint);
  kit.shine = gloss.rubber;
  profile(kit, [[-0.86, 0.94], [-0.82, 1.05], [0, 1.02], [0.04, 0.92]], 0.17, "#1B1C1E");
  for (const z of [-0.56, 0.72]) {
    wheel(kit, 0.02, z, 0.25, 0.12, 1);
    wheel(kit, -0.02, z, 0.25, 0.12, -1);
  }
  kit.box(0, 1.16, 0.74, 0.74, 0.045, 0.045, "#1B1C1E");
  headlamp(kit, 0, 1.06, 0.86, 0.09);
  // The rider, softly rounded under the shirt.
  kit.shine = gloss.card;
  const shirt = { colour: "#C8583A", shine: gloss.card };
  body(kit, [
    { y: 1.0, half: 0.17, nose: -0.06, tail: -0.42, corner: 0.15 },
    { y: 1.24, half: 0.19, nose: -0.05, tail: -0.44, corner: 0.17 },
    { y: 1.52, half: 0.23, nose: -0.04, tail: -0.42, corner: 0.18 },
    { y: 1.68, half: 0.19, nose: -0.08, tail: -0.36, corner: 0.13 },
    { y: 1.75, half: 0.07, nose: -0.15, tail: -0.3, corner: 0.06 },
  ], [0, 1], () => shirt);
  for (const s of [-1, 1]) {
    kit.beam([s * 0.12, 1.02, -0.2], [s * 0.15, 0.98, 0.22], 0.17, "#2C3644");
    kit.beam([s * 0.15, 1.02, 0.2], [s * 0.13, 0.4, 0.34], 0.13, "#2C3644");
    kit.box(s * 0.13, 0.36, 0.4, 0.11, 0.08, 0.24, "#1B1C1E");
    kit.beam([s * 0.25, 1.6, -0.2], [s * 0.3, 1.34, 0.18], 0.11, "#C8583A");
    kit.beam([s * 0.3, 1.34, 0.18], [s * 0.3, 1.2, 0.68], 0.08, "#A8734F");
  }
  kit.drum(0, 1.7, -0.22, 0.065, 0.14, "#A8734F", 12);
  const helmet = { colour: "#EFC21A", shine: gloss.paint };
  body(kit, [
    { y: 1.8, half: 0.12, nose: -0.08, tail: -0.36, corner: 0.11 },
    { y: 1.9, half: 0.17, nose: -0.03, tail: -0.41, corner: 0.16 },
    { y: 2.02, half: 0.175, nose: -0.03, tail: -0.41, corner: 0.165 },
    { y: 2.12, half: 0.13, nose: -0.08, tail: -0.36, corner: 0.125 },
    { y: 2.17, half: 0.03, nose: -0.19, tail: -0.25, corner: 0.02 },
  ], [0, 1], (band, part) => (band === 1 && part === "nose" ? { colour: "#1E272B", shine: gloss.glass } : helmet));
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
