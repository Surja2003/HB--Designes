import * as THREE from "three";

/**
 * What the visitor has drawn. The points live here, in memory, for as long as
 * the page is open. They are never stored or sent anywhere.
 */
export type StrokePoint = {
  x: number;
  y: number;
  /** Half the width of the line here. */
  width: number;
  /** 0 to 1. Pressing harder leaves more graphite. */
  pressure: number;
};

const maxPoints = 9000;

export class Drawing {
  /** Each stroke in the order it was drawn. Scene 4 repaints them the same way. */
  readonly strokes: StrokePoint[][] = [];
  /** Goes up when old points are removed, so the picture is redrawn in full. */
  generation = 0;
  private total = 0;
  /** How far the pencil has travelled on the paper. */
  private length = 0;
  private open = false;

  get isEmpty() {
    return this.total < 2;
  }

  /**
   * Enough to call a drawing. A mouse that only crossed the page leaves a
   * stray line, and that should not go up on a hoarding.
   */
  get isWorthShowing() {
    return this.length > 3.2;
  }

  /** Changes whenever the drawing does. */
  get version() {
    return `${this.generation} ${this.total}`;
  }

  lift() {
    this.open = false;
  }

  add(point: StrokePoint) {
    let stroke = this.strokes.at(-1);
    if (!this.open || !stroke) {
      stroke = [];
      this.strokes.push(stroke);
      this.open = true;
    }
    const last = stroke.at(-1);
    if (last && Math.hypot(last.x - point.x, last.y - point.y) < 0.018) return;
    if (last) this.length += Math.hypot(last.x - point.x, last.y - point.y);
    stroke.push(point);
    this.total++;

    // Someone drawing for a very long time loses their oldest line first.
    if (this.total > maxPoints && this.strokes.length > 1) {
      this.total -= this.strokes.shift()?.length ?? 0;
      this.generation++;
    }
  }

  clear() {
    this.strokes.length = 0;
    this.total = 0;
    this.length = 0;
    this.open = false;
    this.generation++;
  }
}

/**
 * Now and then a speck of graphite breaks off and lies beside the line. Its
 * place comes from the point itself, so a redrawn line has the same crumbs.
 */
function crumbBeside(point: StrokePoint): StrokePoint | null {
  const roll = (salt: number) => {
    const n = Math.sin(point.x * 127.1 + point.y * 311.7 + salt * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  if (roll(1) > 0.07 * point.pressure) return null;
  const angle = roll(2) * Math.PI * 2;
  const away = point.width * (1.8 + roll(3) * 4);
  return {
    x: point.x + Math.cos(angle) * away,
    y: point.y + Math.sin(angle) * away - 0.03,
    width: 0.009 + roll(4) * 0.013,
    pressure: 1,
  };
}

const batch = 512;

/**
 * Lays the strokes down on a texture. New pieces are added as they are drawn,
 * and the whole texture can be rebuilt from the points at any time.
 */
export class StrokeTexture {
  readonly target: THREE.WebGLRenderTarget;
  /** The part of the sheet the texture covers: left, bottom, width, height. */
  readonly area = new THREE.Vector4(-1, -1, 2, 2);

  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly mesh: THREE.Mesh;
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly ends = new THREE.InstancedBufferAttribute(new Float32Array(batch * 4), 4);
  private readonly shape = new THREE.InstancedBufferAttribute(new Float32Array(batch * 4), 4);
  private readonly material: THREE.ShaderMaterial;
  private done = { stroke: 0, point: 0, generation: -1 };

  constructor() {
    this.target = new THREE.WebGLRenderTarget(4, 4, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      generateMipmaps: false,
    });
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
      uniforms: { area: { value: this.area } },
      vertexShader: /* glsl */ `
        attribute vec4 ends;
        attribute vec4 shape;
        uniform vec4 area;
        varying vec2 at;
        varying vec4 vEnds;
        varying vec4 vShape;
        void main() {
          float reach = max(shape.x, shape.y) * 1.5 + 0.01;
          vec2 along = ends.zw - ends.xy;
          float len = max(length(along), 1e-5);
          vec2 dir = along / len;
          vec2 side = vec2(-dir.y, dir.x);
          vec2 mid = (ends.xy + ends.zw) * 0.5;
          at = mid + dir * position.x * (len * 0.5 + reach) + side * position.y * reach;
          vEnds = ends;
          vShape = shape;
          gl_Position = vec4((at - area.xy) / area.zw * 2.0 - 1.0, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 at;
        varying vec4 vEnds;
        varying vec4 vShape;
        void main() {
          vec2 ab = vEnds.zw - vEnds.xy;
          float t = clamp(dot(at - vEnds.xy, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
          float d = distance(at, vEnds.xy + ab * t);
          float r = mix(vShape.x, vShape.y, t);
          float p = mix(vShape.z, vShape.w, t);
          // Fuller in the middle, softer where the side of the lead just touches.
          float body = 1.0 - smoothstep(r * 0.35, r * 1.35, d);
          gl_FragColor = vec4(vec3(body * p), 1.0);
        }
      `,
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  resize(width: number, height: number, area: THREE.Vector4) {
    if (this.target.width === width && this.target.height === height && this.area.equals(area)) {
      return;
    }
    this.target.setSize(width, height);
    this.area.copy(area);
    this.done.generation = -1;
  }

  update(renderer: THREE.WebGLRenderer, drawing: Drawing) {
    const { strokes, generation } = drawing;
    const restart = this.done.generation !== generation;
    if (restart) this.done = { stroke: 0, point: 0, generation };

    const pieces: [StrokePoint, StrokePoint][] = [];
    while (this.done.stroke < strokes.length) {
      const stroke = strokes[this.done.stroke] ?? [];
      while (this.done.point < stroke.length) {
        const to = stroke[this.done.point];
        const from = stroke[Math.max(0, this.done.point - 1)];
        if (from && to) {
          pieces.push([from, to]);
          const crumb = crumbBeside(to);
          if (crumb) pieces.push([crumb, crumb]);
        }
        this.done.point++;
      }
      if (this.done.stroke === strokes.length - 1) break;
      this.done.stroke++;
      this.done.point = 0;
    }
    if (!restart && pieces.length === 0) return;

    const previous = renderer.getRenderTarget();
    const autoClear = renderer.autoClear;
    const colour = renderer.getClearColor(new THREE.Color());
    const alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(this.target);
    renderer.autoClear = false;
    if (restart) {
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
    }
    for (let start = 0; start < pieces.length; start += batch) {
      const part = pieces.slice(start, start + batch);
      part.forEach(([a, b], i) => {
        this.ends.setXYZW(i, a.x, a.y, b.x, b.y);
        this.shape.setXYZW(i, a.width, b.width, a.pressure, b.pressure);
      });
      this.ends.needsUpdate = true;
      this.shape.needsUpdate = true;
      this.geometry.instanceCount = part.length;
      renderer.render(this.scene, this.camera);
    }
    renderer.setRenderTarget(previous);
    renderer.autoClear = autoClear;
    renderer.setClearColor(colour, alpha);
  }

  dispose() {
    this.target.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
