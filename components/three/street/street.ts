import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import type { TierSettings } from "@/lib/story";
import { CastShadow } from "../cast-shadow";
import { follow, type Track } from "../track";
import type { StoryValues } from "../timeline";
import { buildHouse, buildTree } from "./buildings";
import { Board, buildFrame, lampCount, lampPlace } from "./hoarding";
import { Mural } from "./mural";
import { PaperKit } from "./paper-kit";
import { groundPaper, paperShadow, printedPaper, skyPaper, streetUniforms } from "./paper-look";
import { tallPlan, widePlan, type StreetPlan } from "./plans";
import {
  balloon,
  buildBridge,
  buildCloud,
  buildLamp,
  buildShelter,
  buildSkyline,
  buildWires,
  scooter,
  taxi,
  tram,
  van,
  walker,
} from "./props";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

/** The street is built with y up. The story's own space has z up. */
export function toStory([x, y, z]: readonly [number, number, number], out: THREE.Vector3) {
  return out.set(x, -z, y);
}

type Mover = {
  mesh: THREE.Mesh;
  /** Its place along the street or the crossing, through the scene. */
  x: Track;
  z: Track;
  turn: number;
  shadow: readonly [wide: number, long: number];
};

const golden = {
  low: new THREE.Color("#F6B876"),
  middle: new THREE.Color("#F6D6A6"),
  high: new THREE.Color("#B7C9CB"),
  sky: new THREE.Color("#B9C3CF").multiplyScalar(0.62),
  bounce: new THREE.Color("#E8B27C").multiplyScalar(0.36),
  haze: new THREE.Color("#F4C893"),
  sun: new THREE.Color("#FFC98A"),
};
const dusk = {
  low: new THREE.Color("#B4604F"),
  middle: new THREE.Color("#3E3D5E"),
  high: new THREE.Color("#141C34"),
  sky: new THREE.Color("#5D6D9E").multiplyScalar(0.36),
  bounce: new THREE.Color("#5B4A55").multiplyScalar(0.2),
  haze: new THREE.Color("#5A4A62"),
  sun: new THREE.Color("#8FA3D8"),
};
/** Between the two the sky burns for a moment. */
const ember = {
  low: new THREE.Color("#F08A4B"),
  middle: new THREE.Color("#9A5F68"),
  high: new THREE.Color("#3A4468"),
};

/** Soft round marks: shade under things, and the shine around lamps. */
class Spots {
  readonly mesh: THREE.InstancedMesh;
  private readonly matrix = new THREE.Matrix4();
  private readonly colour = new THREE.Color();

  constructor(count: number, glow: boolean) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: /* glsl */ `
        varying vec2 vOn;
        varying vec3 vTint;
        void main() {
          vOn = position.xy * 2.0;
          vTint = instanceColor;
          ${
            glow
              ? `vec4 at = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          at.xy += position.xy * length(instanceMatrix[0].xyz);
          at.z += 0.5;`
              : "vec4 at = modelViewMatrix * instanceMatrix * vec4(position, 1.0);"
          }
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: glow
        ? /* glsl */ `
        varying vec2 vOn;
        varying vec3 vTint;
        void main() {
          float d = length(vOn);
          float shine = pow(max(0.0, 1.0 - d), 3.0) * 0.55 + 0.9 * exp(-d * d * 60.0);
          gl_FragColor = vec4(vTint * shine, 1.0);
          #include <colorspace_fragment>
        }`
        : /* glsl */ `
        varying vec2 vOn;
        varying vec3 vTint;
        void main() {
          vec2 box = max(abs(vOn) - 0.45, 0.0) / 0.55;
          float shade = pow(max(0.0, 1.0 - length(box)), 1.7);
          gl_FragColor = vec4(0.035, 0.03, 0.04, shade * vTint.r);
        }`,
    });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, count);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) this.mesh.setColorAt(i, this.colour.set(0, 0, 0));
    if (!glow) this.mesh.renderOrder = 1;
  }

  /** Flat on the ground. */
  lay(i: number, x: number, z: number, wide: number, long: number, turn: number, strength: number) {
    this.matrix.makeRotationFromEuler(new THREE.Euler(-Math.PI / 2, turn, 0, "YXZ"));
    this.matrix.scale(new THREE.Vector3(wide, long, 1)).setPosition(x, 0.03, z);
    this.mesh.setMatrixAt(i, this.matrix);
    this.mesh.setColorAt(i, this.colour.setRGB(strength, 0, 0, THREE.LinearSRGBColorSpace));
  }

  hang(i: number, x: number, y: number, z: number, size: number, colour: THREE.Color, power: number) {
    this.matrix.makeScale(size, size, size).setPosition(x, y, z);
    this.mesh.setMatrixAt(i, this.matrix);
    this.mesh.setColorAt(i, this.colour.copy(colour).multiplyScalar(power));
  }

  ready() {
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}

export type StreetMoment = {
  /** How far through the scene, from 0 to 1. */
  share: number;
  time: number;
  /** Seconds since the balloon was last touched. */
  touched: number;
  /** The device can afford the reflections. */
  rich: boolean;
};

/** Scene 4: a pop-up book of a Kolkata street, and the hoarding above it. */
export class Street {
  readonly group = new THREE.Group();
  readonly uniforms = streetUniforms();
  readonly plan: StreetPlan;
  readonly mural: Mural;
  /** The pencil's shadow on the board. */
  readonly cast = new CastShadow();

  private readonly board: Board;
  private readonly card: THREE.Material;
  private readonly cardShadow = paperShadow(this.uniforms);
  /** The wet road, which gives the street back on the High tier. */
  private readonly mirror: Reflector | null = null;
  private readonly sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private readonly movers: Mover[] = [];
  private readonly people: { body: THREE.Mesh; head: THREE.Mesh; neck: number }[] = [];
  private readonly balloon: THREE.Mesh;
  private readonly rope: THREE.Mesh;
  private readonly shades: Spots;
  private readonly shine: Spots;
  private readonly bin: { dispose(): void }[] = [];
  private mirrors: THREE.Object3D["onBeforeRender"] | null = null;
  private readonly lampColour = new THREE.Color("#FFD79A");
  private readonly tramColour = new THREE.Color("#FFE9BE");
  private readonly lit = new Array<number>(lampCount).fill(0);
  private readonly ropeTop = new THREE.Vector3();
  private readonly ropeFoot = new THREE.Vector3();

  constructor(fibre: THREE.Texture, tall: boolean, settings: TierSettings) {
    const plan = tall ? tallPlan : widePlan;
    this.plan = plan;
    const { detail } = settings;
    const best = detail >= 1;
    this.card = printedPaper(this.uniforms, best);
    this.group.rotation.x = Math.PI / 2;
    this.uniforms.uFibre.value = fibre;
    this.uniforms.uBoard.value.set(plan.hoarding.at[0], plan.hoarding.at[1], plan.hoarding.at[2]);

    // The whole street, cut and glued into one piece.
    const kit = new PaperKit();
    plan.houses.forEach((house, i) => buildHouse(kit, house, detail, i + 1));
    const many = detail > 0.5;
    plan.trees.forEach(([x, z, high], i) => {
      if (many || i < 2) buildTree(kit, x, z, high, 0.42 + i * 0.05, i + 1);
    });
    buildShelter(kit, ...plan.shelter, 0.3);
    plan.lamps.forEach(([x, z, arm], i) => buildLamp(kit, x, z, arm, 0.36 + i * 0.05));
    if (many) plan.clouds.forEach(([x, y, z, size], i) => buildCloud(kit, x, y, z, size, 0.34 + i * 0.08));
    buildWires(kit, plan.rails, 14, plan.cross[0] + 0.5, plan.pavement - 1.6, 0.4);
    buildBridge(kit, plan.bridge[0], plan.bridge[1], plan.bridge[2], "#8F8A86", 0.5);
    buildSkyline(kit, -30, -46, 42, 4.6, 6.6, "#B9A48C", 0.46, 77);
    buildSkyline(kit, -24, -36, plan.name === "tall" ? 34 : 38, 3.4, 5.2, "#A58F7C", 0.4, 91);
    this.kerbs(kit, plan);
    kit.fold = { lean: [0, -1], start: 0.44 };
    buildFrame(kit, plan.hoarding, detail);
    const block = this.add(kit.build(), this.card, true);
    block.customDepthMaterial = this.cardShadow;

    const sheet = new THREE.PlaneGeometry(260, 200);
    const tar = groundPaper(this.uniforms, { road: plan.road, pavement: plan.pavement, cross: plan.cross, rails: plan.rails }, best);
    let ground: THREE.Mesh<THREE.PlaneGeometry, THREE.Material>;
    if (best) {
      // Borrowed for the way it looks from under the road. The road's own
      // surface decides how much of that is seen.
      const mirror = new Reflector(sheet, { textureWidth: 1024, textureHeight: 1024, clipBias: 0.002 });
      const own = mirror.material as THREE.ShaderMaterial;
      this.uniforms.uMirror.value = mirror.getRenderTarget().texture;
      this.uniforms.uMirrorAt.value = own.uniforms.textureMatrix?.value as THREE.Matrix4;
      own.dispose();
      mirror.material = tar;
      this.mirror = mirror;
      this.mirrors = mirror.onBeforeRender;
      this.bin.push({ dispose: () => mirror.getRenderTarget().dispose() });
      ground = mirror as unknown as typeof ground;
    } else {
      ground = new THREE.Mesh(sheet, tar);
    }
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.bin.push(ground.geometry, ground.material);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 24), skyPaper(this.uniforms));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    this.bin.push(this.sky.geometry, this.sky.material);
    this.group.add(ground, this.sky);

    this.mural = new Mural(plan.hoarding.width, plan.hoarding.height, settings.strokeMap);
    this.board = new Board(plan.hoarding, this.mural, this.uniforms, this.cast);
    this.group.add(this.board.mesh);
    // It stands up with its frame, so it is only shown once the frame is there.
    this.cast.uniforms.uShade.value = 0.34;
    this.cast.uniforms.uSoft.value = 0.16;

    // Traffic. Every place is a point on a track, so it runs backwards as well.
    const { road, cross, rails } = plan;
    const middle = (cross[0] + cross[1]) / 2;
    const drive = (
      geometry: THREE.BufferGeometry,
      x: Track,
      z: Track,
      turn: number,
      shadow: readonly [number, number],
    ) => {
      const mesh = this.add(geometry, this.card, true);
      mesh.rotation.y = turn;
      this.movers.push({ mesh, x, z, turn, shadow });
    };
    drive(tram(detail), [[0, rails], [1, rails]], [[0, -40], [0.16, -13], [0.4, -4.5], [0.62, 1.6], [1, 4]], 0, [2.7, 9.8]);
    const keep = road - 1.15;
    drive(taxi(), [[0, keep], [0.24, keep], [1, keep - 0.1]], [[0, 11], [0.12, 8.6], [0.42, -3.4], [0.62, plan.name === "tall" ? -5.4 : -5.8], [1, plan.name === "tall" ? -5.4 : -5.8]], Math.PI, [2.2, 4.8]);
    drive(van(), [[0, -44], [0.2, -24], [0.46, plan.name === "tall" ? 26 : 1.5], [0.78, plan.name === "tall" ? 34 : 13], [1, plan.name === "tall" ? 40 : 15]], [[0, middle - 1.3], [1, middle - 1.3]], Math.PI / 2, [2.3, 5.8]);
    drive(scooter(), [[0, 30], [0.18, 10], [0.4, -5.5], [0.62, -17], [1, -21]], [[0, middle + 1.4], [1, middle + 1.4]], -Math.PI / 2, [0.9, 2.1]);
    if (many) {
      drive(taxi(), [[0, 44], [0.3, 30], [0.62, plan.name === "tall" ? -20 : -8.5], [1, plan.name === "tall" ? -26 : -11.2]], [[0, middle + 1.5], [1, middle + 1.5]], -Math.PI / 2, [2.2, 4.8]);
    }

    for (const kind of [0, 1, 2] as const) {
      const { body, head, neck } = walker(kind);
      this.people.push({
        body: this.add(body, this.card, true),
        head: this.add(head, this.card, true),
        neck,
      });
    }

    this.balloon = this.add(balloon(detail), this.card, false);
    const rope = new PaperKit();
    rope.box(0, 0, 0, 1, 1, 1, "#4A3B2C");
    this.rope = this.add(rope.build(), this.card, false);

    this.shades = new Spots(this.movers.length + this.people.length, false);
    this.shine = new Spots(lampCount + plan.lamps.length + 1, true);
    this.bin.push(this.shades, this.shine);
    this.group.add(this.shades.mesh, this.shine.mesh);
  }

  /** Painted black and white, as Kolkata's kerbs are. */
  private kerbs(kit: PaperKit, { road, cross }: StreetPlan) {
    kit.place(0, 0, 0);
    const piece = 0.85;
    const lay = (x: number, z: number, along: boolean, i: number, start: number) => {
      kit.fold = { lean: [0, -1], start };
      kit.box(x, 0, z, along ? 0.2 : piece, 0.15, along ? piece : 0.2, i % 2 ? "#EFE9DB" : "#3A3C40");
    };
    for (const s of [-1, 1]) {
      for (let i = 0, z = 13; z > cross[0] + 0.3; z -= piece, i++) lay(s * (road + 0.1), z, true, i, 0.05 + i * 0.008);
      for (let i = 0, x = road + 0.5; x < 30; x += piece, i++) lay(s * x, cross[0] + 0.1, false, i, 0.28 + i * 0.005);
    }
    for (let i = 0, x = -30; x < 30; x += piece, i++) lay(x, cross[1] - 0.1, false, i, 0.3);
  }

  private add(geometry: THREE.BufferGeometry, material: THREE.Material, casts: boolean) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.bin.push(geometry);
    this.group.add(mesh);
    return mesh;
  }

  update(values: StoryValues, { share, time, touched, rich }: StreetMoment, eye: THREE.Vector3) {
    const { uniforms: u, plan } = this;
    // After a drop from High, the second look at the street is no longer made.
    const mirrored = rich && this.mirror !== null && values.page < 0.98;
    if (this.mirror) this.mirror.onBeforeRender = mirrored && this.mirrors ? this.mirrors : () => {};
    u.uMirrored.value = mirrored ? 1 : 0;
    u.uWet.value = lerp(0.75, 1, values.dusk) * (1 - values.page);
    u.uSun.value.copy(golden.sun).multiplyScalar((1 - values.dusk) * (1 - values.page));
    const evening = values.dusk;
    u.uStand.value = values.stand;
    u.uPage.value = values.page;
    u.uLit.value = values.windows;
    const shared = (key: "sky" | "bounce" | "haze", to: THREE.Color) =>
      to.copy(golden[key]).lerp(dusk[key], evening);
    shared("sky", u.uSky.value);
    shared("bounce", u.uBounce.value);
    shared("haze", u.uHaze.value);
    u.uHazeAmount.value = lerp(0.6, 0.5, evening) * (1 - values.page);
    const paint = this.sky.material.uniforms as Record<string, { value: number }>;
    for (const [name, key] of [["uLow", "low"], ["uMiddle", "middle"], ["uHigh", "high"]] as const) {
      u[name].value
        .copy(golden[key])
        .lerp(ember[key], smoothstep(evening, 0, 0.5))
        .lerp(dusk[key], smoothstep(evening, 0.4, 1));
    }
    if (paint.uStars) paint.uStars.value = smoothstep(evening, 0.72, 1);
    this.sky.position.copy(eye);

    // The board arrives with its frame.
    const there = values.stand > 0.78;
    this.board.mesh.visible = there;
    let total = 0;
    for (let i = 0; i < lampCount; i++) {
      // One after another, from the left. Each clicks, dips, and holds.
      const t = clamp((values.lamps * (lampCount + 0.6) - i) / 0.6, 0, 1);
      const on = t <= 0 ? 0 : t < 0.35 ? 0.75 : t < 0.55 ? 0.35 : 1;
      this.lit[i] = on;
      total += on / lampCount;
      this.board.uniforms.uLamps.value[i] = on;
      const [x, y, z] = lampPlace(plan.hoarding, i);
      const [hx, hy, hz] = plan.hoarding.at;
      this.shine.hang(i, hx + x, hy + y - 0.12, hz + z + 0.1, 2.6, this.lampColour, on * 1.25);
    }
    u.uSpill.value = total * 1.5;
    this.board.uniforms.uDone.value = values.paint;
    this.board.uniforms.uIsLogo.value = this.mural.isLogo ? 1 : 0;

    let spot = 0;
    for (const { mesh, x, z, turn, shadow } of this.movers) {
      mesh.position.set(follow(x, share), 0, follow(z, share));
      mesh.visible = values.stand > 0.02;
      this.shades.lay(spot++, mesh.position.x, mesh.position.z, shadow[0], shadow[1], turn, 0.62 * (1 - values.page));
    }
    const nose = this.movers[0]?.mesh.position;
    plan.lamps.forEach(([x, z, arm], i) => {
      const on = smoothstep(values.windows, 0.0, 0.03) * (values.stand > 0.9 ? 1 : 0);
      this.shine.hang(lampCount + i, x + arm, 5.15, z, 1.9, this.lampColour, on * 0.6);
    });
    if (nose) {
      this.shine.hang(lampCount + plan.lamps.length, nose.x, 1.06, nose.z + 5, 2.2, this.tramColour, smoothstep(values.windows, 0.02, 0.06) * 0.7);
    }

    // The people walk, slow down, stop, and lift their heads to look.
    this.people.forEach(({ body, head, neck }, i) => {
      const [x, z, from] = plan.people[i] as readonly [number, number, number];
      const walked = smoothstep(share, 0.3, 0.74 + i * 0.02);
      const steps = walked * Math.abs(from) * 2.6;
      const moving = Math.sin(Math.PI * walked);
      const bob = Math.abs(Math.sin(steps * Math.PI)) * 0.05 * moving;
      const lean = Math.sin(steps * Math.PI) * 0.05 * moving;
      const px = x + from * (1 - walked);
      body.visible = head.visible = values.stand > 0.5;
      // While walking they are half turned the way they go.
      const turned = -Math.sign(from) * 0.75 * (1 - smoothstep(share, 0.66 + i * 0.02, 0.8 + i * 0.015));
      body.position.set(px, bob, z);
      body.rotation.set(0, turned, lean);
      const look = smoothstep(values.look, i * 0.2, 0.55 + i * 0.2);
      head.position.set(px - Math.sin(lean) * neck, bob + neck, z);
      head.rotation.set(0.62 * look, turned * (1 - look), lean);
      this.shades.lay(spot++, px, z, 0.9, 0.62, 0, 0.55 * (1 - values.page));
    });
    this.shades.ready();
    this.shine.ready();

    // The balloon rides on its rope, and rocks when someone brushes it.
    const [bx, by, bz, size] = plan.balloon;
    const rise = smoothstep(values.stand, 0.62, 1);
    const rock = Math.exp(-touched * 1.1) * Math.sin(touched * 4.4);
    const drift = Math.sin(time * 0.42) * 0.22;
    this.balloon.visible = this.rope.visible = values.stand > 0.62;
    this.balloon.position.set(
      bx + drift + rock * 0.8,
      lerp(plan.anchor[1], by, rise) + Math.sin(time * 0.31 + 1) * 0.16,
      bz,
    );
    this.balloon.scale.setScalar(size * lerp(0.35, 1, rise));
    this.balloon.rotation.set(0, time * 0.05, -drift * 0.12 - rock * 0.22);
    this.ropeTop.copy(this.balloon.position);
    this.ropeFoot.set(...plan.anchor);
    const { rope } = this;
    rope.position.copy(this.ropeFoot);
    this.ropeTop.sub(this.ropeFoot);
    rope.scale.set(0.035, Math.max(0.01, this.ropeTop.length()), 0.035);
    rope.quaternion.setFromUnitVectors(up, this.ropeTop.normalize());
  }

  /** The middle of the balloon, in the story's space. */
  balloonAt(out: THREE.Vector3) {
    return out.set(this.balloon.position.x, -this.balloon.position.z, this.balloon.position.y + 3 * this.balloon.scale.y);
  }

  /** The sun, which goes down as the drawing goes up. */
  light(values: StoryValues, key: THREE.SpotLight, colour: THREE.Color) {
    key.color.copy(golden.sun).lerp(dusk.sun, smoothstep(values.dusk, 0.3, 1));
    void colour;
    return lerp(4.3, 0.3, values.dusk) * (1 - values.page * 0.4);
  }

  /** Children that a warm-up drawing has to include. */
  get pieces() {
    return this.group.children;
  }

  dispose() {
    this.mural.dispose();
    this.board.dispose();
    this.card.dispose();
    this.cardShadow.dispose();
    this.bin.forEach((item) => item.dispose());
  }
}
const up = new THREE.Vector3(0, 1, 0);
