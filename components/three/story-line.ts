import * as THREE from "three";
import { potFrom, ringFrom, type LinePath, type LineState } from "./line-path";

/**
 * The graphite line as a ribbon. Its points are placed along the path, and the
 * shader shows only the part that has been drawn, so its end is always exact.
 */
export class StoryLine {
  readonly mesh: THREE.Mesh;
  readonly uniforms = {
    uDrawn: { value: 0 },
    uPaper: { value: null as THREE.Texture | null },
    uColour: { value: new THREE.Color("#4B5057") },
    uQuiet: { value: new THREE.Vector4(2, 2, 3, 3) },
    uClean: { value: 0 },
    /** How visible the headline is. The line only makes way for words that show. */
    uWords: { value: 0 },
  };
  private readonly count: number;
  private readonly positions: Float32Array;
  private readonly points: THREE.Vector3[];
  private readonly outs: THREE.Vector3[];
  private readonly shares: Float32Array;
  private last = "";
  private laid = false;
  private readonly firstMoving: number;

  constructor(
    private readonly path: LinePath,
    paper: THREE.Texture,
    detail: number,
  ) {
    this.uniforms.uPaper.value = paper;
    this.count = Math.round(1100 * Math.max(0.5, detail));
    const { count } = this;
    this.positions = new Float32Array(count * 2 * 3);
    this.points = Array.from({ length: count }, () => new THREE.Vector3());
    this.outs = Array.from({ length: count }, () => new THREE.Vector3());
    this.shares = Float32Array.from({ length: count }, (_, i) => i / (count - 1));

    this.firstMoving = this.shares.findIndex((share) => share >= ringFrom);

    const geometry = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(this.positions, 3);
    position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", position);
    const along = new Float32Array(count * 2 * 2);
    const index: number[] = [];
    for (let i = 0; i < count; i++) {
      const u = this.shares[i] ?? 0;
      along.set([u, -1, u, 1], i * 4);
      // The paper's line ends where it meets the ring, and the ring may turn.
      const joins = u < ringFrom && (this.shares[i + 1] ?? 0) >= ringFrom;
      if (i < count - 1 && !joins) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    geometry.setAttribute("along", new THREE.BufferAttribute(along, 2));
    geometry.setIndex(index);

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        attribute vec2 along;
        varying vec2 vAlong;
        varying vec4 vClip;
        void main() {
          vAlong = along;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vClip = gl_Position;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uDrawn, uClean, uWords;
        uniform sampler2D uPaper;
        uniform vec3 uColour;
        uniform vec4 uQuiet;
        varying vec2 vAlong;
        varying vec4 vClip;
        void main() {
          if (vAlong.x > uDrawn) discard;
          // On the symbol the line is clean white ink. Elsewhere it is graphite.
          float ink = uClean * step(${potFrom.toFixed(3)}, vAlong.x);
          vec3 colour = mix(uColour, vec3(0.955, 0.955, 0.93), ink);
          // The paper's tooth shows through graphite, and not through ink.
          float tooth = texture2D(uPaper, vec2(vAlong.x * 46.0, vAlong.y * 0.05 + 0.3)).a;
          float across = abs(vAlong.y);
          float edge = 1.0 - smoothstep(0.62 + (tooth - 0.5) * 0.5 * (1.0 - ink), 1.0, across);
          float body = mix(0.66 + 0.5 * (tooth - 0.25), 1.0, ink);
          // Nothing may run behind the headline.
          vec2 screen = vClip.xy / vClip.w;
          vec2 near = max(uQuiet.xy - screen, screen - uQuiet.zw);
          float open = mix(1.0, smoothstep(0.0, 0.1, max(near.x, near.y)), uWords);
          gl_FragColor = vec4(colour, clamp(edge * body, 0.0, 1.0) * open);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  /** Lays the ribbon along the path. Skips the work if nothing has moved. */
  update(state: LineState, camera: THREE.Camera, thickness: number) {
    this.uniforms.uDrawn.value = state.drawn;
    this.mesh.visible = state.drawn > 0;
    if (!this.mesh.visible) return;
    const eye = camera.position;
    const key = [
      state.drawn, state.top, state.done, state.simple, state.flat, state.wheel, thickness,
      eye.x, eye.y, eye.z,
    ].map((value) => value.toFixed(4)).join();
    if (key === this.last) return;
    this.last = key;

    const { count, points, outs, positions, shares } = this;
    // The part on the paper never moves, so it is worked out once.
    const from = this.laid ? this.firstMoving : 0;
    this.laid = true;
    for (let i = from; i < count; i++) {
      this.path.at(shares[i] ?? 0, state, points[i] as THREE.Vector3, outs[i] as THREE.Vector3);
    }
    const ahead = new THREE.Vector3();
    const side = new THREE.Vector3();
    const look = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const p = points[i] as THREE.Vector3;
      const out = outs[i] as THREE.Vector3;
      ahead
        .copy(points[Math.min(count - 1, i + 1)] as THREE.Vector3)
        .sub(points[Math.max(0, i - 1)] as THREE.Vector3);
      // Flat on the paper it lies down. On the pot it turns to the camera.
      const standing = 1 - Math.abs(out.z);
      look.copy(eye).sub(p).normalize();
      side.crossVectors(ahead, look.multiplyScalar(standing).addScaledVector(out, 1 - standing * 0.6));
      side.normalize();
      const wander = 1 + 0.16 * Math.sin(i * 0.071) + 0.1 * Math.sin(i * 0.23 + 1);
      // As a symbol, only the front of each turn shows, tapering at the sides.
      const onPot = (shares[i] ?? 0) >= potFrom ? state.simple : 0;
      const high = ((shares[i] ?? 0) - potFrom) / (1 - potFrom);
      const plain = high > 0.05 && (high < 0.55 || high > 0.895) ? 1 : 0;
      const deep = THREE.MathUtils.lerp(1, 0.045, state.flat);
      const facing = -out.y / Math.max(1e-5, Math.hypot(out.x / deep, out.y));
      const front = plain * THREE.MathUtils.smoothstep(facing, 0.12, 0.6);
      const half = thickness * THREE.MathUtils.lerp(wander, 2.1 * front, onPot);
      const lift = out.z > 0.5 ? 0.014 : 0;
      positions.set(
        [
          p.x - side.x * half, p.y - side.y * half, p.z - side.z * half + lift,
          p.x + side.x * half, p.y + side.y * half, p.z + side.z * half + lift,
        ],
        i * 6,
      );
    }
    (this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
