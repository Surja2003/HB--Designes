import * as THREE from "three";
import type { TierSettings } from "@/lib/story";
import { grainTexture, lacquerTextures, woodTextures } from "./textures";

/**
 * The pencil. The tip is at 0,0,0 and the body runs up the Y axis, bending
 * gently towards +X. Measurements are in widths of the pencil: the body is one
 * unit across. `s` is the distance from the tip along the wood.
 */
const apothem = 0.5;
const faces = 8;
const tipRadius = 0.045;
const slope = 0.235;
const leadEnd = 0.56;
const bodyEnd = 6.2;
const collarEnd = 6.62;
const eraserEnd = 7.5;
const bend = 0.42;

export const pencilLength = eraserEnd;

/** The middle line of the pencil, as a flat curve, found by adding small steps. */
const spine = (() => {
  const steps = 400;
  const xs = new Float32Array(steps + 1);
  const ys = new Float32Array(steps + 1);
  const angles = new Float32Array(steps + 1);
  const ds = pencilLength / steps;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const angle = bend * t * t * (3 - 2 * t);
    angles[i] = angle;
    xs[i] = (xs[i - 1] ?? 0) + Math.sin(angle) * ds;
    ys[i] = (ys[i - 1] ?? 0) + Math.cos(angle) * ds;
  }
  const read = (list: Float32Array, s: number) => {
    const f = THREE.MathUtils.clamp(s / ds, 0, steps - 1e-4);
    const i = Math.floor(f);
    const a = list[i] ?? 0;
    return a + ((list[i + 1] ?? a) - a) * (f - i);
  };
  return (s: number) => ({ x: read(xs, s), y: read(ys, s), angle: read(angles, s) });
})();

/** A point on the middle line, in the pencil's own space. */
export function spinePoint(s: number, target: THREE.Vector3): THREE.Vector3 {
  const { x, y } = spine(s);
  return target.set(x, y, 0);
}

/** Roughly half the pencil's width at a distance from the tip. For shadows. */
export function pencilHalfWidth(s: number): number {
  return Math.min(0.5, cone(Math.max(0, s)));
}

/** Half width in each direction: an eight-sided rod with softened corners. */
function outline(theta: number): number {
  const step = (Math.PI * 2) / faces;
  const phi = THREE.MathUtils.euclideanModulo(theta, step) - step / 2;
  // Lacquer builds up in the middle of a face, so it is never quite flat.
  const flat = THREE.MathUtils.lerp(apothem / Math.cos(phi), apothem * 1.026, 0.3);
  const round = apothem * 1.056;
  const k = 0.006;
  return -k * Math.log(Math.exp(-flat / k) + Math.exp(-round / k));
}

/** The sharpened cone, blunt by a hair at the very tip. */
function cone(s: number): number {
  const cos = 1 / Math.sqrt(1 + slope * slope);
  const sin = slope * cos;
  if (s < tipRadius * (1 - sin)) {
    return Math.sqrt(Math.max(0, tipRadius ** 2 - (tipRadius - s) ** 2));
  }
  return (s - tipRadius) * slope + tipRadius / cos;
}

/** Where the cone comes out through the paint. This makes the scallops. */
function paintEdge(theta: number): number {
  const cos = 1 / Math.sqrt(1 + slope * slope);
  return (outline(theta) - tipRadius / cos) / slope + tipRadius;
}

function leadEdge(theta: number): number {
  return leadEnd + 0.018 * Math.sin(theta * 3 + 0.6) + 0.012 * Math.sin(theta * 7 + 2);
}

type Ring = (theta: number) => { s: number; r: number };

/** Skins a set of rings, running from the tip towards the eraser. */
function skin(rings: readonly Ring[], around: number, uvScale: [number, number]) {
  const columns = faces * around;
  const rows = rings.length;
  const positions = new Float32Array((columns + 1) * rows * 3);
  const uvs = new Float32Array((columns + 1) * rows * 2);
  const index: number[] = [];

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i <= columns; i++) {
      // Put more points near the corners, where the light needs them.
      const face = Math.floor(i / around);
      const t = (i % around) / around;
      const eased = t - Math.sin(t * Math.PI * 2) * 0.09;
      const theta = ((face + eased) / faces) * Math.PI * 2;
      const { s, r } = (rings[j] as Ring)(theta);
      const { x, y, angle } = spine(s);
      const side = Math.cos(theta) * r;
      const at = (j * (columns + 1) + i) * 3;
      positions[at] = x + Math.cos(angle) * side;
      positions[at + 1] = y - Math.sin(angle) * side;
      positions[at + 2] = Math.sin(theta) * r;
      const uv = (j * (columns + 1) + i) * 2;
      uvs[uv] = (theta / (Math.PI * 2)) * uvScale[0];
      uvs[uv + 1] = s * uvScale[1];
      if (j < rows - 1 && i < columns) {
        const a = j * (columns + 1) + i;
        const b = a + columns + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();

  // Close the seam, where the first and last columns are the same edge.
  const normals = geometry.getAttribute("normal") as THREE.BufferAttribute;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let j = 0; j < rows; j++) {
    const first = j * (columns + 1);
    const last = first + columns;
    a.fromBufferAttribute(normals, first);
    b.fromBufferAttribute(normals, last);
    a.add(b).normalize();
    normals.setXYZ(first, a.x, a.y, a.z);
    normals.setXYZ(last, a.x, a.y, a.z);
  }
  return geometry;
}

const lerp = THREE.MathUtils.lerp;
const span = (count: number) => Array.from({ length: count }, (_, i) => i / (count - 1));

/** On a wall or a table seen from the front, we stand at minus y. */
const towardsUs = new THREE.Vector3(0, -1, 0);

export class Pencil {
  readonly group = new THREE.Group();
  private readonly bin: { dispose(): void }[] = [];

  constructor(settings: TierSettings) {
    const around = Math.max(6, Math.round(12 * settings.detail));
    const rows = (n: number) => Math.max(6, Math.round(n * settings.detail));
    const bodyStart = 1.5;
    const bodyLength = bodyEnd - bodyStart;

    const lacquer = lacquerTextures(
      settings.texture,
      Math.PI * 2 * apothem * 1.03,
      bodyLength,
    );
    const wood = woodTextures(settings.texture);
    const rubber = grainTexture("rubber");
    const scratches = grainTexture("graphite");
    this.bin.push(lacquer.map, lacquer.surface, wood.map, wood.bump, rubber, scratches);

    // Graphite: a dark mineral with a faint shine, worn a little on one side.
    this.add(
      skin(
        span(rows(18)).map((t) => (theta) => {
          const s = t * t * leadEdge(theta);
          const worn = 1 - 0.3 * Math.exp(-s * 16) * Math.max(0, Math.cos(theta - 0.8));
          return { s, r: cone(s) * worn };
        }),
        around,
        [3, 1.4],
      ),
      new THREE.MeshStandardMaterial({
        color: "#5d626a",
        metalness: 0.6,
        roughness: 0.4,
        bumpMap: scratches,
        bumpScale: 0.5,
      }),
    );

    // Bare wood, cut to a cone. It starts a hair proud of the graphite.
    this.add(
      skin(
        span(rows(12)).map((t) => (theta) => {
          const s = lerp(leadEdge(theta), paintEdge(theta), t);
          return { s, r: cone(s) + 0.006 * Math.min(1, t * 6) };
        }),
        around,
        [3, 0.42],
      ),
      new THREE.MeshStandardMaterial({
        map: wood.map,
        roughness: 0.74,
        bumpMap: wood.bump,
        bumpScale: 0.45,
      }),
    );

    // Lacquer. The first three rings are the thickness of the paint.
    const lip = 0.011;
    const body = skin(
      [
        (theta) => ({ s: paintEdge(theta) - 0.004, r: outline(theta) - 0.004 }),
        (theta) => ({ s: paintEdge(theta) + 0.002, r: outline(theta) + lip * 0.7 }),
        (theta) => ({ s: paintEdge(theta) + 0.014, r: outline(theta) + lip }),
        ...span(rows(34)).map<Ring>((t) => (theta) => ({
          s: lerp(paintEdge(theta) + 0.05, bodyEnd - 0.03, t),
          r: outline(theta) + lip,
        })),
        (theta) => ({ s: bodyEnd - 0.008, r: outline(theta) + lip * 0.5 }),
        (theta) => ({ s: bodyEnd, r: outline(theta) - 0.02 }),
      ],
      around,
      [1, 1 / bodyLength],
    );
    // Texture runs from the start of the paint, not from the tip.
    const uv = body.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) - bodyStart / bodyLength);
    this.add(
      body,
      new THREE.MeshPhysicalMaterial({
        map: lacquer.map,
        roughness: 1,
        metalness: 1,
        roughnessMap: lacquer.surface,
        metalnessMap: lacquer.surface,
        clearcoat: 0.6,
        clearcoatRoughness: 0.3,
        // A fill light for the lacquer alone, set by `fill`. It keeps the brand
        // red and yellow true while the room around them is still dark.
        emissive: "#ffffff",
        emissiveMap: lacquer.map,
        emissiveIntensity: 0,
      }),
    );

    // A turned collar of the same wood, with one fine groove.
    const collar: [number, number][] = [
      [bodyEnd - 0.01, 0.4], [bodyEnd, 0.462], [bodyEnd + 0.012, 0.476], [bodyEnd + 0.03, 0.482],
      [bodyEnd + 0.15, 0.484], [bodyEnd + 0.165, 0.472], [bodyEnd + 0.185, 0.472], [bodyEnd + 0.2, 0.484],
      [collarEnd - 0.03, 0.482], [collarEnd - 0.012, 0.476], [collarEnd, 0.462], [collarEnd + 0.01, 0.4],
    ];
    this.add(
      skin(collar.map(([s, r]) => () => ({ s, r })), around, [3, 0.7]),
      new THREE.MeshStandardMaterial({
        map: wood.map,
        roughness: 0.62,
        bumpMap: wood.bump,
        bumpScale: 0.6,
      }),
    );

    // The eraser: soft, matte, rounded, and rubbed down on one side.
    this.add(
      skin(
        [
          () => ({ s: collarEnd - 0.005, r: 0.42 }),
          () => ({ s: collarEnd + 0.004, r: 0.462 }),
          () => ({ s: collarEnd + 0.03, r: 0.474 }),
          () => ({ s: eraserEnd - 0.4, r: 0.476 }),
          ...span(rows(22)).map<Ring>((t) => (theta) => {
            const a = t * Math.PI * 0.5;
            const round = Math.pow(Math.max(0, Math.cos(a)), 0.7);
            const rise = Math.pow(Math.sin(a), 0.92);
            // Worn down where it has been used, mostly on one side.
            const worn = (0.5 + 0.5 * Math.cos(theta + 0.7)) * 0.13 * round * rise;
            return {
              s: eraserEnd - 0.4 + rise * 0.36 - worn,
              r: 0.476 * round * (1 - 0.05 * rise * (0.5 + 0.5 * Math.cos(theta + 0.7))),
            };
          }),
        ],
        around,
        [3, 0.9],
      ),
      new THREE.MeshPhysicalMaterial({
        color: "#CDBDB8",
        roughness: 0.96,
        bumpMap: rubber,
        bumpScale: 1.4,
        sheen: 0.35,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color("#ffffff"),
      }),
    );
  }

  private readonly x = new THREE.Vector3();
  private readonly y = new THREE.Vector3();
  private readonly z = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();

  /**
   * Puts the tip somewhere and points the body along `lean`, with its stripes
   * turned towards `facing`.
   */
  aim(tip: THREE.Vector3, lean: THREE.Vector3, scale = 1, facing: THREE.Vector3 = towardsUs) {
    const { group, x, y, z, basis } = this;
    y.copy(lean).normalize();
    z.copy(facing).addScaledVector(y, -y.dot(facing)).normalize();
    x.crossVectors(y, z);
    group.quaternion.setFromRotationMatrix(basis.makeBasis(x, y, z));
    group.position.copy(tip);
    group.scale.setScalar(scale);
    group.updateMatrixWorld();
  }

  /** Brightness of the lacquer's own fill light. */
  set fill(value: number) {
    for (const mesh of this.group.children) {
      const { material } = mesh as THREE.Mesh;
      if (material instanceof THREE.MeshPhysicalMaterial && material.emissiveMap) {
        material.emissiveIntensity = value;
      }
    }
  }

  private add(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.bin.push(geometry, material);
  }

  dispose() {
    this.bin.forEach((item) => item.dispose());
  }
}
