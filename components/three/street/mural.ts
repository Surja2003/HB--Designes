import * as THREE from "three";
import { logo } from "@/content/logo";
import type { Drawing } from "../strokes";

/** A point on the board, measured from its middle. */
type Mark = { x: number; y: number; width: number };
type Stroke = { marks: Mark[]; from: number; to: number };

const { clamp, lerp } = THREE.MathUtils;
const ease = (t: number) => t * t * (3 - 2 * t);
const batch = 512;

/** Where the pencil is while it paints. */
export type Hand = { x: number; y: number; lift: number };

/**
 * The painting on the hoarding. It takes the visitor's strokes, in their own
 * order, and gives each its share of the time. The texture holds, for every
 * spot, how far it is from the line and when the line reached it, so any moment
 * of the painting can be shown at once, forwards or backwards.
 */
export class Mural {
  readonly target: THREE.WebGLRenderTarget;
  readonly logo: THREE.CanvasTexture;
  /** True when there is no drawing worth painting, so the logo goes up. */
  isLogo = true;
  private strokes: Stroke[] = [];
  private painted = "";

  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly ends = new THREE.InstancedBufferAttribute(new Float32Array(batch * 4), 4);
  private readonly shape = new THREE.InstancedBufferAttribute(new Float32Array(batch * 4), 4);
  private readonly material: THREE.ShaderMaterial;

  constructor(
    readonly width: number,
    readonly height: number,
    pixels: number,
  ) {
    const long = Math.min(1536, pixels);
    const k = long / Math.max(width, height);
    this.target = new THREE.WebGLRenderTarget(Math.round(width * k), Math.round(height * k), {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      generateMipmaps: false,
    });
    this.logo = this.paintLogo(Math.min(1024, pixels));

    this.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
    );
    this.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.geometry.setAttribute("ends", this.ends);
    this.geometry.setAttribute("shape", this.shape);
    this.material = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.MaxEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      toneMapped: false,
      uniforms: { half_: { value: new THREE.Vector2(width / 2, height / 2) } },
      vertexShader: /* glsl */ `
        attribute vec4 ends;
        attribute vec4 shape;
        uniform vec2 half_;
        varying vec2 at;
        varying vec4 vEnds;
        varying vec4 vShape;
        void main() {
          float reach = max(shape.x, shape.y) * 1.45;
          vec2 along = ends.zw - ends.xy;
          float len = length(along);
          vec2 dir = len > 1e-5 ? along / len : vec2(1.0, 0.0);
          vec2 side = vec2(-dir.y, dir.x);
          at = (ends.xy + ends.zw) * 0.5 + dir * position.x * (len * 0.5 + reach) + side * position.y * reach;
          vEnds = ends;
          vShape = shape;
          gl_Position = vec4(at / half_, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 at;
        varying vec4 vEnds;
        varying vec4 vShape;
        void main() {
          vec2 ab = vEnds.zw - vEnds.xy;
          float t = clamp(dot(at - vEnds.xy, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
          float d = distance(at, vEnds.xy + ab * t) / mix(vShape.x, vShape.y, t);
          // 0.5 on the edge of the line, 1 inside it, and 0 just outside.
          float near = clamp(0.5 + (1.0 - d) * 1.5, 0.0, 1.0);
          float early = 1.0 - mix(vShape.z, vShape.w, t);
          gl_FragColor = vec4(near, near > 0.0 ? early : 0.0, 0.0, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  private paintLogo(size: number) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = Math.round((size * this.height) / this.width);
    if (this.height > this.width) {
      canvas.height = size;
      canvas.width = Math.round((size * this.width) / this.height);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No 2D canvas");
    ctx.fillStyle = "#FAFAF7";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const { width, height } = logo.viewBox;
    const k = Math.min((canvas.height * 0.76) / height, (canvas.width * 0.76) / width);
    ctx.setTransform(k, 0, 0, k, (canvas.width - width * k) / 2, (canvas.height - height * k) / 2);
    ctx.fillStyle = logo.colours.mark;
    ctx.fill(new Path2D(logo.mark), "evenodd");
    ctx.fillStyle = logo.colours.word;
    ctx.fill(new Path2D(logo.word), "evenodd");
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  /** Lays out the strokes again when the drawing has changed. */
  update(renderer: THREE.WebGLRenderer, drawing: Drawing) {
    const key = drawing.isWorthShowing ? drawing.version : "logo";
    if (key === this.painted) return;
    this.painted = key;
    this.isLogo = key === "logo";
    this.time(this.isLogo ? this.hatching() : this.enlarge(drawing));
    this.paint(renderer);
  }

  /** Fits the drawing to the board. It keeps its shape and its order. */
  private enlarge(drawing: Drawing): Mark[][] {
    const box = new THREE.Box2();
    const at = new THREE.Vector2();
    const strokes = drawing.strokes.filter((stroke) => stroke.length > 1);
    for (const stroke of strokes) for (const p of stroke) box.expandByPoint(at.set(p.x, p.y));
    const size = box.getSize(new THREE.Vector2());
    const middle = box.getCenter(new THREE.Vector2());
    const room = Math.min(this.width, this.height) * 0.13;
    const k = Math.min(
      (this.width - room * 2) / Math.max(size.x, 0.01),
      (this.height - room * 2) / Math.max(size.y, 0.01),
      6,
    );
    const least = this.width * this.height > 0 ? Math.sqrt(this.width * this.height) * 0.0088 : 0;
    return strokes.map((stroke) =>
      stroke.map((p) => ({
        x: (p.x - middle.x) * k,
        y: (p.y - middle.y) * k,
        width: clamp(p.width * k, least, least * 2.4),
      })),
    );
  }

  /** With nothing drawn, the pencil fills the logo in with broad strokes. */
  private hatching(): Mark[][] {
    const { width, height } = logo.viewBox;
    const k = Math.min((this.height * 0.76) / height, (this.width * 0.76) / width);
    const w = (width * k) / 2 + 0.35;
    const h = (height * k) / 2 + 0.3;
    const slant = 0.55;
    const step = (this.height * 0.76) / 13;
    const marks: Mark[] = [];
    let across = -1;
    for (let y = h + slant * w; y > -h - slant * w; y -= step) {
      for (let i = 0; i <= 24; i++) {
        const x = lerp(across * w, -across * w, i / 24);
        const at = y + slant * x - step * (i / 24);
        if (at > h + step || at < -h - step) continue;
        marks.push({ x, y: at, width: step * 0.78 });
      }
      across = -across;
    }
    return [marks];
  }

  /** Long strokes take longer, and the hand moves over between them. */
  private time(all: Mark[][]) {
    const lengths = all.map((marks) => {
      let sum = 0;
      for (let i = 1; i < marks.length; i++) {
        const a = marks[i - 1] as Mark;
        const b = marks[i] as Mark;
        sum += Math.hypot(b.x - a.x, b.y - a.y);
      }
      return sum;
    });
    const weights = lengths.map((length) => 0.35 + length ** 0.8);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    // Moving between strokes never takes more than a third of the time.
    const hop = all.length > 1 ? Math.min(0.045, 0.33 / (all.length - 1)) : 0;
    const drawing = 1 - hop * (all.length - 1);
    let at = 0;
    this.strokes = all.map((marks, i) => {
      const lasts = ((weights[i] ?? 0) / total) * drawing;
      const stroke = { marks, from: at, to: at + lasts };
      at += lasts + hop;
      return stroke;
    });
  }

  private paint(renderer: THREE.WebGLRenderer) {
    const pieces: number[][] = [];
    for (const { marks, from, to } of this.strokes) {
      marks.forEach((b, i) => {
        const a = marks[Math.max(0, i - 1)] as Mark;
        const steps = Math.max(1, marks.length - 1);
        const at = (index: number) => lerp(from, to, Math.max(0, index) / steps);
        pieces.push([a.x, a.y, b.x, b.y, a.width, b.width, at(i - 1), at(i)]);
      });
    }
    const before = renderer.getRenderTarget();
    const autoClear = renderer.autoClear;
    const colour = renderer.getClearColor(new THREE.Color());
    const alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(this.target);
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    for (let start = 0; start < pieces.length; start += batch) {
      const part = pieces.slice(start, start + batch);
      part.forEach((p, i) => {
        this.ends.setXYZW(i, p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, p[3] ?? 0);
        this.shape.setXYZW(i, p[4] ?? 0, p[5] ?? 0, p[6] ?? 0, p[7] ?? 0);
      });
      this.ends.needsUpdate = true;
      this.shape.needsUpdate = true;
      this.geometry.instanceCount = part.length;
      renderer.render(this.scene, this.camera);
    }
    renderer.setRenderTarget(before);
    renderer.autoClear = autoClear;
    renderer.setClearColor(colour, alpha);
  }

  /** Where the tip is at a moment of the painting, from 0 to 1. */
  hand(moment: number, out: Hand): Hand {
    const { strokes } = this;
    const last = strokes.at(-1);
    if (!last) return out;
    const point = (stroke: Stroke, t: number) => {
      const f = clamp(t, 0, 1) * (stroke.marks.length - 1);
      const i = Math.min(stroke.marks.length - 1, Math.floor(f));
      const a = stroke.marks[i] as Mark;
      const b = stroke.marks[Math.min(stroke.marks.length - 1, i + 1)] as Mark;
      return [lerp(a.x, b.x, f - i), lerp(a.y, b.y, f - i)] as const;
    };
    for (let i = 0; i < strokes.length; i++) {
      const stroke = strokes[i] as Stroke;
      if (moment <= stroke.to || stroke === last) {
        const before = strokes[i - 1];
        if (moment >= stroke.from || !before) {
          const t = (moment - stroke.from) / Math.max(1e-6, stroke.to - stroke.from);
          [out.x, out.y] = point(stroke, t);
          out.lift = 0;
        } else {
          // In the air, from the end of one stroke to the start of the next.
          const t = (moment - before.to) / Math.max(1e-6, stroke.from - before.to);
          const a = point(before, 1);
          const b = point(stroke, 0);
          out.x = lerp(a[0], b[0], ease(t));
          out.y = lerp(a[1], b[1], ease(t));
          out.lift = Math.sin(t * Math.PI) * 0.7;
        }
        return out;
      }
    }
    return out;
  }

  dispose() {
    this.target.dispose();
    this.logo.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
