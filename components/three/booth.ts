import * as THREE from "three";
import { aim, sway } from "./light-rig";
import type { Shoot } from "./scenery";
import { printedPaper, paperShadow, streetUniforms } from "./street/paper-look";
import { toStory } from "./street/street";
import { follow, type Track } from "./track";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

export type Point = readonly [number, number, number];

/** A camera move: where it stands and where it looks, along the scene. */
export type Shot = {
  x: Track;
  y: Track;
  z: Track;
  lookX: Track;
  lookY: Track;
  lookZ: Track;
  lens: Track;
};

/** Which side of the screen a scene's words sit on, on a wide screen. */
export type WordsSide = "left" | "right";

/**
 * The shared workshop for the later scenes. Each one is built with y up, like
 * the street, and turned into the story's own space, where z is up.
 */
export class Booth {
  readonly group = new THREE.Group();
  readonly uniforms = streetUniforms();
  /** Printed card that stands up from the page, the same as the street's. */
  readonly card = printedPaper(this.uniforms, false);
  readonly cardShadow = paperShadow(this.uniforms);
  private readonly bin: { dispose(): void }[] = [this.card, this.cardShadow];
  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();

  constructor(fibre: THREE.Texture) {
    this.group.rotation.x = Math.PI / 2;
    this.uniforms.uFibre.value = fibre;
    this.uniforms.uStand.value = 1;
    this.uniforms.uPage.value = 0;
    this.uniforms.uHazeAmount.value = 0;
    this.uniforms.uSpill.value = 0;
  }

  /** Adds a shape that lives in the booth's space and casts a shadow. */
  add<T extends THREE.Object3D>(thing: T, parent: THREE.Object3D = this.group): T {
    thing.traverse((each) => {
      if (each instanceof THREE.Mesh) {
        each.castShadow = each.castShadow || !each.userData.noShadow;
        each.receiveShadow = true;
        each.frustumCulled = false;
      }
    });
    parent.add(thing);
    return thing;
  }

  /** Card from a paper kit, with the shadow it should cast while it stands up. */
  paper(geometry: THREE.BufferGeometry, parent: THREE.Object3D = this.group) {
    const mesh = new THREE.Mesh(geometry, this.card);
    mesh.customDepthMaterial = this.cardShadow;
    this.keep(geometry);
    return this.add(mesh, parent);
  }

  keep<T extends { dispose(): void }>(thing: T): T {
    this.bin.push(thing);
    return thing;
  }

  /** The light that reaches paper from everywhere but the sun. */
  ambient(sky: THREE.ColorRepresentation, bounce: THREE.ColorRepresentation, strength = 1) {
    this.uniforms.uSky.value.set(sky).multiplyScalar(strength);
    this.uniforms.uBounce.value.set(bounce).multiplyScalar(strength);
  }

  /**
   * Points the camera along a shot. The subject moves away from the words: to
   * the other side on a wide screen, and up on a tall one.
   */
  film(shoot: Shoot, shot: Shot, share: number, side: WordsSide, shift = 0.17, lift = 0.2) {
    const { camera, size, gaze } = shoot;
    toStory([follow(shot.x, share), follow(shot.y, share), follow(shot.z, share)], this.eye);
    toStory([follow(shot.lookX, share), follow(shot.lookY, share), follow(shot.lookZ, share)], this.look);
    sway(this.eye, this.look, gaze);
    const aspect = size.width / size.height;
    const tall = clamp((1.15 - aspect) / 0.45, 0, 1);
    const lens = follow(shot.lens, share);
    // A tall screen sees less across, so it opens the lens until most of the
    // subject fits. The words take the foot of a phone's screen.
    const more = Math.max(1, 0.9 / aspect);
    const half = (lens * Math.PI) / 360;
    const opened = Math.min(64, (Math.atan(Math.tan(half) * more) * 360) / Math.PI);
    const angle = lerp(lens, opened, tall);
    const right = (side === "left" ? shift : -shift) * (1 - tall);
    aim(camera, size, this.eye, this.look, angle, right, lift * tall);
    return this.look;
  }

  dispose() {
    this.bin.forEach((item) => item.dispose());
    this.group.traverse((each) => {
      if (each instanceof THREE.Mesh || each instanceof THREE.InstancedMesh) {
        each.geometry.dispose();
      }
    });
  }
}

/** A point in a booth, in the story's own space. */
export function inStory(point: Point, out: THREE.Vector3) {
  return toStory(point, out);
}

/** Rises from 0 to 1 between two moments, smoothly. */
export function between(share: number, from: number, to: number) {
  return smoothstep(share, from, to);
}

/** Up, then back down: 0 outside, 1 in the middle. */
export function during(share: number, a: number, b: number, c: number, d: number) {
  return smoothstep(share, a, b) * (1 - smoothstep(share, c, d));
}

/** Repeatable random numbers. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** A small drawing surface for printed faces, signs and screens. */
export function canvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D canvas");
  paint(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The display face the site uses, for lettering painted in the 3D. */
export function displayFont(size: number, weight = 700) {
  const family =
    typeof document !== "undefined"
      ? getComputedStyle(document.documentElement).getPropertyValue("--font-anybody").trim()
      : "";
  return `${weight} ${size}px ${family || "Georgia, serif"}`;
}

export function bodyFont(size: number, weight = 500) {
  const family =
    typeof document !== "undefined"
      ? getComputedStyle(document.documentElement).getPropertyValue("--font-anek-latin").trim()
      : "";
  return `${weight} ${size}px ${family || "system-ui, sans-serif"}`;
}

/** The HB mark drawn into a 2D canvas, `width` wide, its top left at x, y. */
export function drawMark(
  ctx: CanvasRenderingContext2D,
  path: string,
  viewWidth: number,
  x: number,
  y: number,
  width: number,
  colour: string,
) {
  ctx.save();
  ctx.translate(x, y);
  const scale = width / viewWidth;
  ctx.scale(scale, scale);
  ctx.fillStyle = colour;
  ctx.fill(new Path2D(path), "evenodd");
  ctx.restore();
}

/** Turns a value that should take time into one that does, on a screen frame. */
export class Eased {
  value: number;
  private at = -1;
  constructor(start = 0) {
    this.value = start;
  }
  /** Moves towards `target` with a time constant in seconds. Jumps when settled. */
  step(target: number, time: number, seconds: number, settled: boolean) {
    const dt = this.at < 0 ? 0 : Math.max(0, Math.min(0.1, time - this.at));
    this.at = time;
    if (settled || dt === 0 && this.value === target) {
      this.value = target;
      return this.value;
    }
    this.value += (target - this.value) * (1 - Math.exp(-dt / seconds));
    if (Math.abs(target - this.value) < 0.002) this.value = target;
    return this.value;
  }
}

/** Shared by a set's materials: 1 turns every surface to plain page. */
export type Whitener = { value: number };

/**
 * Lets a material fade into plain paper. Used where one scene hands over to the
 * next by going back to the bare page.
 */
export function whitened<T extends THREE.MeshStandardMaterial>(material: T, white: Whitener, paper = "#F6F3EC"): T {
  const colour = new THREE.Color(paper);
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uWhite = white;
    shader.uniforms.uPaperTone = { value: colour };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uWhite;\nuniform vec3 uPaperTone;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uPaperTone, uWhite);",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - uWhite;",
      );
  };
  material.customProgramCacheKey = () => `whitened-${material.type}-${material.map ? 1 : 0}-${material.emissiveMap ? 1 : 0}`;
  return material;
}

/** Places the pencil in a booth. `tip` is in the booth's space. */
export function holdPencil(
  shoot: Shoot,
  tip: Point | THREE.Vector3 | null,
  lean: THREE.Vector3,
  scale: number,
  fill: number,
  out = new THREE.Vector3(),
) {
  const { pencil } = shoot;
  if (!tip) {
    pencil.group.visible = false;
    return;
  }
  pencil.group.visible = true;
  const p: Point = tip instanceof THREE.Vector3 ? [tip.x, tip.y, tip.z] : tip;
  toStory(p, out);
  pencil.aim(out, lean, scale);
  pencil.fill = fill;
}

/** A story-space direction from a booth one, for leaning the pencil. */
export function storyWay(x: number, y: number, z: number) {
  return new THREE.Vector3(x, -z, y).normalize();
}
