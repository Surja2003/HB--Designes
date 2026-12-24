import * as THREE from "three";

/**
 * The graphite line in the later scenes: a flat strip that follows a curve,
 * drawn from its start to `drawn`. Grain comes from the paper's own fibre, and
 * it gets a little thinner and thicker along the way, as a pencil line does.
 */
export class Ribbon {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly uniforms = {
    uDrawn: { value: 0 },
    /** Where the line starts to show, for a line that is being used up. */
    uFrom: { value: 0 },
    uColour: { value: new THREE.Color("#2B2E33") },
    uOpacity: { value: 1 },
    uFibre: { value: null as THREE.Texture | null },
    /** A travelling wave across the strip's own plane, for the sound wave. */
    uWave: { value: 0 },
    uTime: { value: 0 },
    /** Glows instead of taking the light, for the dark scenes. */
    uGlow: { value: 0 },
  };

  /**
   * @param points the curve, in the booth's own space
   * @param width the strip's width
   * @param normal the way the flat of the strip faces
   */
  constructor(points: readonly THREE.Vector3[], width: number, normal: THREE.Vector3, fibre: THREE.Texture | null, closed = false) {
    this.uniforms.uFibre.value = fibre;
    const curve = new THREE.CatmullRomCurve3(points.map((p) => p.clone()), closed, "centripetal");
    this.curve = curve;
    const steps = Math.max(32, points.length * 40);
    const positions: number[] = [];
    const along: number[] = [];
    const sides: number[] = [];
    const ups: number[] = [];
    const index: number[] = [];
    const tangent = new THREE.Vector3();
    const across = new THREE.Vector3();
    const length = curve.getLength();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = curve.getPointAt(t);
      curve.getTangentAt(t, tangent);
      across.crossVectors(normal, tangent).normalize();
      // Pressure: a little wider in the middle of a stroke, never quite even.
      const w = width * (0.82 + 0.18 * Math.sin(t * 23.0 + 1.3) * Math.sin(t * 7.0));
      for (const s of [-1, 1]) {
        positions.push(p.x + across.x * w * 0.5 * s, p.y + across.y * w * 0.5 * s, p.z + across.z * w * 0.5 * s);
        along.push(t, length * t);
        sides.push(s);
        ups.push(across.x, across.y, across.z);
      }
      if (i < steps) {
        const a = i * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("along", new THREE.Float32BufferAttribute(along, 2));
    geometry.setAttribute("side", new THREE.Float32BufferAttribute(sides, 1));
    geometry.setAttribute("across", new THREE.Float32BufferAttribute(ups, 3));
    geometry.setIndex(index);

    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec2 along;
        attribute float side;
        attribute vec3 across;
        uniform float uWave, uTime;
        varying vec2 vAlong;
        varying float vSide;
        void main() {
          vAlong = along;
          vSide = side;
          vec3 p = position;
          // The sound wave: the strip moves along its own width.
          float wave = sin(along.y * 2.6 - uTime * 3.1) * 0.6 + sin(along.y * 6.3 + uTime * 4.7) * 0.25;
          p += across * wave * uWave;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uDrawn, uFrom, uOpacity, uGlow;
        uniform vec3 uColour;
        uniform sampler2D uFibre;
        varying vec2 vAlong;
        varying float vSide;
        void main() {
          if (vAlong.x > uDrawn || vAlong.x < uFrom) discard;
          vec4 fibre = texture2D(uFibre, vec2(vAlong.y * 0.9, vSide * 0.08 + 0.5));
          // Graphite sits on the tops of the fibres and skips the valleys.
          float catch_ = smoothstep(0.3, 0.75, fibre.a + 0.2);
          float edge = 1.0 - smoothstep(0.55, 1.0, abs(vSide));
          float alpha = uOpacity * mix(0.55, 1.0, catch_) * mix(0.75, 1.0, edge);
          vec3 colour = uColour * mix(1.0, 1.0 + 0.7 * catch_, uGlow);
          gl_FragColor = vec4(colour, alpha);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  readonly curve: THREE.CatmullRomCurve3;

  /** The end of the line at `t`, in the booth's space. */
  pointAt(t: number, out: THREE.Vector3) {
    return this.curve.getPointAt(THREE.MathUtils.clamp(t, 0, 1), out);
  }

  set drawn(value: number) {
    this.uniforms.uDrawn.value = value;
    this.mesh.visible = value > 0.0005 && value > this.uniforms.uFrom.value;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
