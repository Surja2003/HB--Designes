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
  room: string,
  panels: readonly Panel[],
): THREE.WebGLRenderTarget {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(room);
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
  const target = generator.fromScene(scene, 0.015, 0.1, 100);
  generator.dispose();
  plane.dispose();
  materials.forEach((material) => material.dispose());
  return target;
}
