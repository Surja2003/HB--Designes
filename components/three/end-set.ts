import * as THREE from "three";
import { between, holdPencil } from "./booth";
import { aim } from "./light-rig";
import { pagePaper } from "./paper-flood";
import { beforeToneCurve } from "./tone";
import { Ribbon } from "./ribbon";
import type { Scenery, Shoot, Tone } from "./scenery";

const { clamp, lerp } = THREE.MathUtils;

/** The headline's place among the scenes. */
const endIndex = 7;

/**
 * Scene 8: everything has cleared. On a calm sheet of paper, the pencil
 * underlines the words and comes to rest beside the button.
 */
export class EndSet implements Scenery {
  readonly scene = "end";
  readonly group = new THREE.Group();
  private sheet: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> | null = null;
  private line: Ribbon | null = null;
  private readonly ray = new THREE.Raycaster();
  private readonly page = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly ndc = new THREE.Vector2();
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private readonly rest = new THREE.Vector3();
  private readonly tip = new THREE.Vector3();
  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly lean = new THREE.Vector3();
  private readonly plain = { value: 0 };
  private readonly paper = new THREE.Color("#F6F3EC");
  private readonly morning = new THREE.Color("#FFFBF4");

  private build(shoot: Shoot) {
    if (this.sheet && this.line) return { sheet: this.sheet, line: this.line };
    const material = new THREE.MeshStandardMaterial({ color: this.paper, roughness: 0.95, map: null });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uFibre = { value: shoot.fibre };
      shader.uniforms.uPlain = this.plain;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform sampler2D uFibre;\nuniform float uPlain;\n${beforeToneCurve}`)
        // By the end it is exactly the page that follows.
        .replace(
          "#include <opaque_fragment>",
          `outgoingLight = mix(outgoingLight, beforeShoulder(${pagePaper}), uPlain);\n#include <opaque_fragment>`,
        )
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
          vec4 fibre_ = texture2D(uFibre, gl_FragCoord.xy / 900.0);
          diffuseColor.rgb *= 1.0 + 0.05 * (fibre_.a - 0.5);`,
        );
    };
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), material);
    sheet.receiveShadow = true;
    sheet.frustumCulled = false;
    this.group.add(sheet);
    // A straight stroke, a hair uneven, made once and stretched to fit.
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      points.push(new THREE.Vector3(t, Math.sin(t * Math.PI) * 0.006 + Math.sin(t * 9) * 0.002, 0.003));
    }
    const line = new Ribbon(points, 1, new THREE.Vector3(0, 0, 1), shoot.fibre);
    this.group.add(line.mesh);
    this.sheet = sheet;
    this.line = line;
    return { sheet, line };
  }

  /** Where a point on the screen lands on the paper. */
  private onPage(shoot: Shoot, x: number, y: number, out: THREE.Vector3) {
    this.ndc.set(x, y);
    this.ray.setFromCamera(this.ndc, shoot.camera);
    return this.ray.ray.intersectPlane(this.page, out) ?? out.set(x * 10, y * 10, 0);
  }

  update(shoot: Shoot, share: number): Tone {
    const { line } = this.build(shoot);
    const { camera, size, input } = shoot;

    // Square to the page, settling, and then still.
    const settle = between(share, 0, 0.4);
    this.look.set(0, 0, 0);
    this.eye.set(0, lerp(-9, -0.8, settle), lerp(26, 30, settle));
    aim(camera, size, this.eye, this.look, 30);

    // The underline goes under the headline, where the page has put it.
    const words = input.words[endIndex];
    const rect = words?.rect;
    const known = rect !== undefined && rect.x > -1.5 && rect.z < 1.5;
    const left = known ? rect.x : -0.8;
    const right = known ? Math.min(rect.z, left + 1.7) : 0.2;
    const bottom = known ? rect.y : -0.3;
    this.onPage(shoot, left, bottom - 0.035, this.from);
    this.onPage(shoot, right, bottom - 0.035, this.to);
    // It rests beside the buttons, a little below and to the right.
    this.onPage(shoot, clamp(right + 0.08, -0.9, 0.9), bottom - 0.32, this.rest);
    const length = this.from.distanceTo(this.to);
    line.mesh.position.copy(this.from);
    line.mesh.rotation.z = Math.atan2(this.to.y - this.from.y, this.to.x - this.from.x);
    // Its width is set by the screen, about 6 pixels, like a soft pencil.
    const pixel = this.onPage(shoot, 0, 0, this.tip).distanceTo(this.onPage(shoot, 2 / size.width, 0, this.way));
    line.mesh.scale.set(length, pixel * 6, 1);
    const drawn = between(share, 0.25, 0.62);
    line.drawn = drawn;

    // The pencil draws the line, lifts, and lies down beside the button.
    const lies = between(share, 0.66, 0.86);
    const reach = this.tip.lerpVectors(this.from, this.to, drawn);
    const lifted = Math.sin(between(share, 0.62, 0.86) * Math.PI) * length * 0.25;
    reach.lerp(this.rest, lies);
    reach.z += lifted + (1 - between(share, 0.12, 0.25)) * length * 2;
    this.lean.set(lerp(0.5, 0.97, lies), lerp(0.55, 0.2, lies), lerp(0.66, 0.06, lies)).normalize();
    const scale = length / 11;
    const shown = share > 0.12;
    holdPencil(shoot, shown ? [reach.x, reach.z, -reach.y] : null, this.lean, scale, 0.18);

    // A clean new morning: calm and almost without shadow.
    this.way.set(-0.3, 0.2, 1).normalize();
    shoot.light.sun(this.look, this.way, 12, 2.2, this.morning, 0.14, 3.6);
    shoot.light.room(1, 1.15);
    shoot.light.backdrop(this.paper);
    const plain = between(share, 0.45, 0.85);
    this.plain.value = plain;
    shoot.light.finish(0, 30, this.look, 0.1 * (1 - plain), 0.5 * (1 - plain));
    return "light";
  }

  dispose() {
    this.sheet?.geometry.dispose();
    this.sheet?.material.dispose();
    this.line?.dispose();
  }
}
