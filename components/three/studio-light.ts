import * as THREE from "three";

type Panel = {
  position: [number, number, number];
  size: [number, number];
  colour: string;
  power: number;
  /** Turns the panel to lie along the pencil, in radians. */
  roll?: number;
};

/**
 * Soft light for reflections: a few glowing panels round the set, rendered once
 * into an environment map. This is what drei's Lightformer does, without the
 * image loaders drei brings along with it.
 */
export function panelEnvironment(
  renderer: THREE.WebGLRenderer,
  room: THREE.Color,
  panels: readonly Panel[],
): THREE.WebGLCubeRenderTarget {
  const scene = new THREE.Scene();
  scene.background = room;
  const plane = new THREE.PlaneGeometry(1, 1);
  const materials: THREE.Material[] = [];
  for (const panel of panels) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(panel.colour).multiplyScalar(panel.power),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(plane, material);
    mesh.position.set(...panel.position);
    mesh.scale.set(panel.size[0], panel.size[1], 1);
    mesh.lookAt(0, 0, 0);
    mesh.rotateZ(panel.roll ?? 0);
    scene.add(mesh);
    materials.push(material);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(scene, 0.015, 0.1, 100, {
    size: 64,
  }) as unknown as THREE.WebGLCubeRenderTarget;
  generator.dispose();
  plane.dispose();
  materials.forEach((material) => material.dispose());
  return target;
}

/**
 * Mixes two neighbours from a list of those environments into one, so
 * reflections can change with the time of day. Each is a cube with several levels of blur, one for each
 * roughness, so every side of every level is mixed. It only works when the mix
 * changes.
 */
export class LightMix {
  readonly target: THREE.WebGLCubeRenderTarget;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.CubeCamera;
  private readonly material: THREE.ShaderMaterial;
  private readonly box: THREE.Mesh;
  private last = -1;

  constructor(private readonly hours: readonly THREE.WebGLCubeRenderTarget[]) {
    const { texture, width } = hours[0] as THREE.WebGLCubeRenderTarget;
    this.target = new THREE.WebGLCubeRenderTarget(width, {
      minFilter: THREE.LinearMipmapLinearFilter,
      generateMipmaps: false,
      type: THREE.HalfFloatType,
      colorSpace: THREE.LinearSRGBColorSpace,
      depthBuffer: false,
    });
    this.target.texture.name = "PMREM";
    this.target.texture.isPMREMTexture = true;
    this.target.texture.mipmaps = (texture.mipmaps ?? []).map((_, level) => ({
      width: width >> level,
      height: width >> level,
    })) as unknown as typeof texture.mipmaps;

    this.material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        a: { value: texture },
        b: { value: texture },
        k: { value: 0 },
        level: { value: 0 },
      },
      vertexShader: THREE.ShaderChunk.cube_vert,
      fragmentShader: /* glsl */ `
        uniform samplerCube a;
        uniform samplerCube b;
        uniform float k, level;
        varying vec3 vWorldDirection;
        void main() {
          gl_FragColor = mix(
            textureLod(a, vWorldDirection, level),
            textureLod(b, vWorldDirection, level),
            k
          );
        }
      `,
    });
    this.box = new THREE.Mesh(new THREE.BoxGeometry(), this.material);
    this.box.frustumCulled = false;
    this.scene.add(this.box);
    this.camera = new THREE.CubeCamera(0.1, 10, this.target);
  }

  /** 0 is the first hour on the list, 1 the second, and 0.5 halfway between. */
  set(renderer: THREE.WebGLRenderer, exact: number) {
    // Fixed steps, not "close enough to last time": the same moment must look
    // the same whichever way the visitor came to it.
    const amount = Math.round(exact * 24) / 24;
    if (amount === this.last) return;
    this.last = amount;
    const { uniforms } = this.material;
    const first = Math.min(this.hours.length - 2, Math.floor(amount));
    if (uniforms.a) uniforms.a.value = this.hours[first]?.texture;
    if (uniforms.b) uniforms.b.value = this.hours[first + 1]?.texture;
    if (uniforms.k) uniforms.k.value = amount - first;
    const { target, camera } = this;
    const levels = target.texture.mipmaps?.length ?? 1;
    for (let level = 0; level < levels; level++) {
      if (uniforms.level) uniforms.level.value = level;
      const size = target.width >> level;
      target.viewport.set(0, 0, size, size);
      camera.activeMipmapLevel = level;
      camera.update(renderer, this.scene);
    }
    target.viewport.set(0, 0, target.width, target.height);
  }

  dispose() {
    this.target.dispose();
    this.hours.forEach((hour) => hour.dispose());
    this.material.dispose();
    this.box.geometry.dispose();
  }
}
