import * as THREE from "three";
import { logo } from "@/content/logo";
import {
  Booth,
  between,
  canvasTexture,
  displayFont,
  bodyFont,
  drawMark,
  during,
  holdPencil,
  seeded,
  storyWay,
  whitened,
  type Shot,
} from "./booth";
import { Ribbon } from "./ribbon";
import type { Scenery, Shoot, Tone } from "./scenery";
import { toStory } from "./street/street";

const { clamp, lerp } = THREE.MathUtils;

/** The brochure's list, in the order the cards land. */
const kinds = [
  "Logo",
  "Visiting card",
  "Leaflet",
  "Poster",
  "Brochure",
  "Packaging",
  "Press ads",
  "Magazine ads",
  "Illustrations",
] as const;

/** Where each card comes to rest: x, z, turn, width, height. */
const resting: readonly (readonly [number, number, number, number, number])[] = [
  [-3.6, -2.4, 0.22, 2.2, 2.2],
  [-0.6, -3.3, -0.12, 2.4, 1.45],
  [-4.4, 0.9, -0.3, 1.9, 2.7],
  [-1.5, 0.2, 0.08, 2.1, 3.0],
  [1.2, -1.2, 0.35, 2.6, 1.9],
  [-2.2, 3.4, 0.5, 2.0, 2.0],
  [1.0, 2.6, -0.2, 2.3, 1.7],
  [4.9, -2.9, -0.4, 2.0, 2.7],
  [5.6, 2.9, 0.15, 2.2, 2.2],
];

const pagePaper = new THREE.Color("#F6F3EC");

/** The carton's measurements: across, deep, high. */
const box = { w: 2.1, d: 1.5, h: 1.35, at: [3.25, 0.5] as const };

const shot: Shot = {
  x: [[0, 1], [0.16, 1.2], [0.42, 1.6], [0.68, 3.1], [0.86, 2.6], [1, 1]],
  y: [[0, 31], [0.16, 19], [0.42, 15.5], [0.68, 10.5], [0.86, 15], [1, 30]],
  z: [[0, 5], [0.16, 12], [0.42, 12.5], [0.68, 9.5], [0.86, 10], [1, 5]],
  lookX: [[0, 1], [0.2, 1.1], [0.42, 1.4], [0.68, box.at[0] - 0.2], [0.86, 2], [1, 1]],
  lookY: [[0, 0], [0.42, 0], [0.68, 0.6], [0.86, 0.2], [1, 0]],
  lookZ: [[0, 0], [0.42, 0.2], [0.68, box.at[1]], [0.86, 0.4], [1, 0]],
  lens: [[0, 30], [0.3, 32], [0.68, 30], [1, 30]],
};

/** A small overshoot as card snaps into place. */
function snap(t: number) {
  const c = 1.9;
  const x = clamp(t, 0, 1) - 1;
  return 1 + (c + 1) * x * x * x + c * x * x;
}

/** The printed faces of all nine cards, three by three. */
function cardFaces(): THREE.CanvasTexture {
  const cell = 512;
  return canvasTexture(cell * 3, cell * 3, (ctx) => {
    const rnd = seeded(7);
    const maroon = logo.colours.mark;
    kinds.forEach((kind, i) => {
      const x0 = (i % 3) * cell;
      const y0 = Math.floor(i / 3) * cell;
      ctx.save();
      ctx.translate(x0, y0);
      ctx.fillStyle = "#F7F4EC";
      ctx.fillRect(0, 0, cell, cell);
      const lines = (x: number, y: number, w: number, n: number, gap = 22, tone = "#6E7176") => {
        ctx.fillStyle = tone;
        for (let k = 0; k < n; k++) ctx.fillRect(x, y + k * gap, w * (0.6 + rnd() * 0.4), 7);
      };
      switch (kind) {
        case "Logo":
          drawMark(ctx, logo.mark, logo.markViewBox.width, 106, 90, 300, maroon);
          break;
        case "Visiting card":
          drawMark(ctx, logo.mark, logo.markViewBox.width, 60, 70, 120, maroon);
          lines(60, 250, 300, 3, 30, "#2B2E33");
          ctx.fillStyle = "#EFC82A";
          ctx.fillRect(0, 390, cell, 24);
          break;
        case "Leaflet":
          ctx.fillStyle = "#00763A";
          ctx.fillRect(0, 0, cell, 150);
          ctx.fillStyle = "#fff";
          ctx.font = displayFont(56);
          ctx.fillText("SALE", 40, 100);
          lines(40, 190, 420, 8);
          break;
        case "Poster":
          ctx.fillStyle = "#E12129";
          ctx.fillRect(30, 30, cell - 60, 320);
          ctx.fillStyle = "#EFC82A";
          ctx.beginPath();
          ctx.arc(330, 170, 90, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.font = displayFont(64);
          ctx.fillText("MELA", 60, 300);
          break;
        case "Brochure":
          for (let k = 0; k < 3; k++) {
            ctx.fillStyle = k === 1 ? "#0B4E9F" : "#E7E2D6";
            ctx.fillRect(20 + k * 160, 30, 150, 330);
            lines(36 + k * 160, 200, 110, 5, 24, k === 1 ? "#cfe0f5" : "#7a7d82");
          }
          break;
        case "Packaging":
          ctx.strokeStyle = "#2B2E33";
          ctx.lineWidth = 5;
          ctx.setLineDash([16, 10]);
          ctx.strokeRect(150, 60, 210, 140);
          ctx.strokeRect(150, 200, 210, 150);
          ctx.strokeRect(40, 200, 110, 150);
          ctx.strokeRect(360, 200, 110, 150);
          ctx.setLineDash([]);
          ctx.fillStyle = "#EFC82A";
          ctx.fillRect(156, 206, 198, 138);
          drawMark(ctx, logo.mark, logo.markViewBox.width, 205, 225, 100, maroon);
          break;
        case "Press ads":
          ctx.fillStyle = "#2B2E33";
          ctx.font = displayFont(44);
          ctx.fillText("THE DAILY", 40, 70);
          for (let k = 0; k < 4; k++) lines(40 + k * 112, 110, 92, 10, 24, "#8b8d90");
          ctx.strokeStyle = "#2B2E33";
          ctx.lineWidth = 4;
          ctx.strokeRect(264, 120, 200, 200);
          drawMark(ctx, logo.mark, logo.markViewBox.width, 310, 160, 110, maroon);
          break;
        case "Magazine ads": {
          const sky = ctx.createLinearGradient(0, 0, 0, 330);
          sky.addColorStop(0, "#F4A56B");
          sky.addColorStop(1, "#B5006E");
          ctx.fillStyle = sky;
          ctx.fillRect(30, 30, cell - 60, 330);
          ctx.fillStyle = "#fff";
          ctx.font = displayFont(48);
          ctx.fillText("Glow.", 60, 320);
          break;
        }
        case "Illustrations":
          ctx.strokeStyle = "#3B3E43";
          ctx.lineWidth = 6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(200, 90);
          ctx.bezierCurveTo(120, 140, 120, 300, 200, 340);
          ctx.lineTo(312, 340);
          ctx.bezierCurveTo(392, 300, 392, 140, 312, 90);
          ctx.moveTo(186, 90);
          ctx.lineTo(326, 90);
          ctx.stroke();
          ctx.lineWidth = 2;
          for (let k = 0; k < 14; k++) {
            ctx.beginPath();
            ctx.moveTo(170 + k * 12, 150 + (k % 3) * 8);
            ctx.lineTo(160 + k * 12, 320);
            ctx.stroke();
          }
          break;
      }
      // The name of the thing, as on the brochure's cards.
      ctx.fillStyle = "#23272C";
      ctx.font = bodyFont(38, 600);
      ctx.fillText(kind, 34, cell - 40);
      ctx.restore();
    });
  });
}

/** Grey stone slabs with fine speckle, as on the brochure's print page. */
function stoneFloor(): THREE.CanvasTexture {
  const texture = canvasTexture(1024, 1024, (ctx, w, h) => {
    const rnd = seeded(29);
    ctx.fillStyle = "#B7B3AC";
    ctx.fillRect(0, 0, w, h);
    const slab = 256;
    for (let y = 0; y < h; y += slab) {
      for (let x = 0; x < w; x += slab) {
        const tone = 168 + Math.floor(rnd() * 24);
        ctx.fillStyle = `rgb(${tone},${tone - 3},${tone - 8})`;
        ctx.fillRect(x + 3, y + 3, slab - 6, slab - 6);
      }
    }
    for (let i = 0; i < 26000; i++) {
      const v = Math.floor(rnd() * 255);
      ctx.fillStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.08})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 9);
  return texture;
}

/** The carton's printed outside: yellow, with the mark and a red band. */
function cartonPrint(): THREE.CanvasTexture {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#EFC82A";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#E12129";
    ctx.fillRect(0, h * 0.78, w, h * 0.09);
    drawMark(ctx, logo.mark, logo.markViewBox.width, w * 0.3, h * 0.2, w * 0.4, logo.colours.mark);
  });
}

/** The inside of the carton, plain board with its fold lines printed. */
function cartonInside(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#EEE8DC";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(60,62,66,0.55)";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });
}

/** Scene 3: cards flutter down onto stone, and a carton folds itself up. */
export class PrintSet implements Scenery {
  readonly scene = "print";
  readonly group = new THREE.Group();
  private booth: Booth | null = null;
  private cards!: THREE.InstancedMesh;
  private readonly white = { value: 1 };
  private readonly curl: THREE.InstancedBufferAttribute = new THREE.InstancedBufferAttribute(new Float32Array(kinds.length), 1);
  private readonly panels: { pivot: THREE.Group; axis: "x" | "z"; sign: number; from: number; to: number; end: number }[] = [];
  private ribbon!: Ribbon;
  private dieLine!: Ribbon;
  private readonly matrix = new THREE.Matrix4();
  private readonly quaternion = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly scale = new THREE.Vector3();
  private readonly place = new THREE.Vector3();
  private readonly tip = new THREE.Vector3();
  private readonly spot = new THREE.Vector3();
  private readonly lean = storyWay(0.55, 0.78, 0.35);
  private readonly colour = new THREE.Color("#FFF4E6");

  private build(shoot: Shoot): Booth {
    if (this.booth) return this.booth;
    const booth = new Booth(shoot.fibre);
    this.booth = booth;
    this.group.add(booth.group);

    // The stone floor, which starts as the bare page.
    const floorMaterial = booth.keep(
      whitened(new THREE.MeshStandardMaterial({ map: booth.keep(stoneFloor()), roughness: 0.86, metalness: 0 }), this.white),
    );
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.userData.noShadow = true;
    floor.castShadow = false;
    booth.add(floor);

    // Nine cards, one draw. Each curls along its width by its own amount.
    const faces = booth.keep(cardFaces());
    const plane = new THREE.PlaneGeometry(1, 1, 18, 1);
    const cardMaterial = booth.keep(
      whitened(new THREE.MeshStandardMaterial({ map: faces, roughness: 0.78, side: THREE.DoubleSide }), this.white),
    );
    const bend = /* glsl */ `
      float k_ = abs(aCurl) < 0.001 ? 0.001 : aCurl;
      float a_ = position.x * k_;
      vec3 transformed = vec3(sin(a_) / k_, position.y, (1.0 - cos(a_)) / k_);`;
    const before = cardMaterial.onBeforeCompile;
    cardMaterial.onBeforeCompile = (shader, renderer) => {
      before.call(cardMaterial, shader, renderer);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aCurl;\nattribute vec2 aCell;")
        .replace(
          "#include <beginnormal_vertex>",
          /* glsl */ `float kn_ = abs(aCurl) < 0.001 ? 0.001 : aCurl;
          vec3 objectNormal = vec3(-sin(position.x * kn_), 0.0, cos(position.x * kn_));`,
        )
        .replace("#include <begin_vertex>", bend)
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = vMapUv / 3.0 + aCell;");
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        /* glsl */ `#include <map_fragment>
        if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.93, 0.92, 0.88);`,
      );
    };
    cardMaterial.customProgramCacheKey = () => "print-cards";
    const depth = booth.keep(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }));
    depth.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aCurl;")
        .replace("#include <begin_vertex>", bend);
    };
    const cells = new Float32Array(kinds.length * 2);
    kinds.forEach((_, i) => {
      cells[i * 2] = (i % 3) / 3;
      // Canvas rows run down, texture rows run up.
      cells[i * 2 + 1] = (2 - Math.floor(i / 3)) / 3;
    });
    plane.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
    plane.setAttribute("aCurl", this.curl);
    this.cards = new THREE.InstancedMesh(plane, cardMaterial, kinds.length);
    this.cards.customDepthMaterial = depth;
    booth.add(this.cards);

    // The strip of paper the cards are cut from, spiralling down from above.
    const spiral: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const a = t * Math.PI * 3.2;
      spiral.push(new THREE.Vector3(Math.cos(a) * (2.4 - t), 12 - t * 5.5, Math.sin(a) * (2.4 - t)));
    }
    this.ribbon = booth.keep(new Ribbon(spiral, 0.85, new THREE.Vector3(0, 1, 0.35).normalize(), shoot.fibre));
    this.ribbon.uniforms.uColour.value.set("#F2EEE5");
    booth.add(this.ribbon.mesh);

    // The carton, as a flat net on hinges.
    const outside = booth.keep(whitened(new THREE.MeshStandardMaterial({ map: booth.keep(cartonPrint()), roughness: 0.55 }), this.white));
    const inside = booth.keep(whitened(new THREE.MeshStandardMaterial({ map: booth.keep(cartonInside()), roughness: 0.82 }), this.white));
    const edge = booth.keep(whitened(new THREE.MeshStandardMaterial({ color: "#F4EFE4", roughness: 0.8 }), this.white));
    const thick = 0.035;
    // Faces of a box: +x, -x, +y (inside, as it lies flat), -y (printed), +z, -z.
    const panel = (w: number, d: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thick, d), [edge, edge, inside, outside, edge, edge]);
      return mesh;
    };
    const carton = new THREE.Group();
    carton.position.set(box.at[0], thick / 2 + 0.002, box.at[1]);
    booth.add(carton);
    const { w, d, h } = box;
    carton.add(panel(w, d));
    const hinge = (x: number, z: number, axis: "x" | "z", sign: number, from: number, to: number, parent: THREE.Object3D = carton) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0, z);
      parent.add(pivot);
      this.panels.push({ pivot, axis, sign, from, to, end: 1 });
      return pivot;
    };
    const front = hinge(0, d / 2, "x", -1, 0.56, 0.66);
    front.add(panel(w, h).translateZ(h / 2));
    const back = hinge(0, -d / 2, "x", 1, 0.58, 0.68);
    back.add(panel(w, h).translateZ(-h / 2));
    const right = hinge(w / 2, 0, "z", 1, 0.6, 0.7);
    right.add(panel(h, d).translateX(h / 2));
    const left = hinge(-w / 2, 0, "z", -1, 0.61, 0.71);
    left.add(panel(h, d).translateX(-h / 2));
    const lid = hinge(0, -h, "x", 1, 0.71, 0.8, back);
    lid.add(panel(w, d).translateZ(-d / 2));
    const tuck = hinge(0, -d, "x", 1, 0.79, 0.85, lid);
    tuck.add(panel(w, 0.32).translateZ(-0.16));
    carton.traverse((each) => {
      if (each instanceof THREE.Mesh) this.keepGeometry(each.geometry);
    });

    // The die-line the pencil draws round the flat net before it folds.
    const net: THREE.Vector3[] = [
      [-w / 2, d / 2 + h], [w / 2, d / 2 + h], [w / 2, d / 2], [w / 2 + h, d / 2], [w / 2 + h, -d / 2],
      [w / 2, -d / 2], [w / 2, -d / 2 - h - d - 0.32], [-w / 2, -d / 2 - h - d - 0.32], [-w / 2, -d / 2],
      [-w / 2 - h, -d / 2], [-w / 2 - h, d / 2], [-w / 2, d / 2], [-w / 2, d / 2 + h],
    ].map(([x, z]) => new THREE.Vector3(box.at[0] + (x as number), 0.06, box.at[1] + (z as number)));
    this.dieLine = booth.keep(new Ribbon(net, 0.05, new THREE.Vector3(0, 1, 0), shoot.fibre));
    booth.add(this.dieLine.mesh);
    return booth;
  }

  private keepGeometry(geometry: THREE.BufferGeometry) {
    this.booth?.keep(geometry);
  }

  update(shoot: Shoot, share: number): Tone {
    const booth = this.build(shoot);
    booth.film(shoot, shot, share, "left", 0.16, 0.22);

    // Stone shows as the first card lands. At the end it all goes back to page.
    this.white.value = 1 - between(share, 0.06, 0.24) + between(share, 0.9, 0.99);

    // The strip comes down, then is used up as the cards are cut from it.
    this.ribbon.uniforms.uFrom.value = between(share, 0.1, 0.5);
    this.ribbon.drawn = between(share, 0, 0.14);

    // Each card flutters down on its own timing, and lands with a small bounce.
    kinds.forEach((_, i) => {
      const [x, z, turn, cw, ch] = resting[i] as (typeof resting)[number];
      const lands = 0.16 + i * 0.038;
      const fall = clamp((share - (lands - 0.15)) / 0.15, 0, 1);
      const shown = share > lands - 0.15;
      const eased = 1 - (1 - fall) ** 2.2;
      const air = 1 - eased;
      const swing = Math.sin(fall * Math.PI * 2.4 + i) * air;
      // From the strip above the middle to its resting place.
      const startX = Math.cos(i * 1.7) * 1.6;
      const startZ = Math.sin(i * 1.7) * 1.6;
      this.place.set(
        lerp(startX, x, eased) + swing * 1.1,
        lerp(9.5, 0.012 + i * 0.004, eased) + Math.sin(fall * Math.PI) * 0.4,
        lerp(startZ, z, eased) + swing * 0.5,
      );
      const flatten = snap(clamp((share - lands) / 0.05, 0, 1));
      const tumble = air * (1.1 + 0.3 * Math.sin(i * 2.3));
      this.euler.set(-Math.PI / 2 + Math.sin(fall * 9 + i) * tumble * 0.7, turn + air * (i % 2 ? 1.6 : -1.4), Math.cos(fall * 7 + i) * tumble * 0.5, "YXZ");
      this.quaternion.setFromEuler(this.euler);
      const size = shown ? 1 : 0.0001;
      this.scale.set(cw * size, ch * size, size);
      this.matrix.compose(this.place, this.quaternion, this.scale);
      this.cards.setMatrixAt(i, this.matrix);
      // Curled while it flies, nearly flat on the stone, flat into the page.
      const curl = lerp(1.7, 0.16, share > lands ? flatten : eased * 0.6);
      this.curl.setX(i, curl * (1 - between(share, 0.9, 0.98)) / cw);
    });
    this.cards.instanceMatrix.needsUpdate = true;
    this.curl.needsUpdate = true;

    // The pencil draws the die-line, the net folds up, and at the end unfolds.
    const draws = between(share, 0.4, 0.55);
    this.dieLine.drawn = draws;
    this.dieLine.uniforms.uOpacity.value = 1 - between(share, 0.62, 0.7);
    const unfold = between(share, 0.88, 0.96);
    for (const { pivot, axis, sign, from, to } of this.panels) {
      const angle = snap(clamp((share - from) / (to - from), 0, 1)) * (1 - unfold) * (Math.PI / 2) * sign;
      if (axis === "x") pivot.rotation.x = angle;
      else pivot.rotation.z = angle;
    }

    const near = during(share, 0.33, 0.4, 0.56, 0.64);
    if (near > 0) {
      this.dieLine.pointAt(draws, this.tip);
      // In from above and to the right, out the same way.
      const away = 1 - near;
      this.tip.x += away * 4;
      this.tip.y += away * 7 + (draws > 0 && draws < 1 ? 0 : 0.25);
      this.tip.z -= away * 2;
      holdPencil(shoot, this.tip, this.lean, 0.42, 0.25, this.spot);
    } else {
      holdPencil(shoot, null, this.lean, 0.42, 0.25);
    }

    // Morning in the studio: bright, even, with soft shadows under each card.
    toStory([1.5, 0, 0], this.spot);
    booth.ambient("#DCE3EC", "#EEE4D6", 0.5);
    shoot.light.sun(this.spot, this.tip.set(-0.5, -0.45, 0.95).normalize(), 13, 3.1, this.colour, 0.55, 3.4);
    shoot.light.room(1, lerp(0.85, 1.05, between(share, 0, 0.3)));
    shoot.light.backdrop(this.colour.set("#E9E5DD").lerp(pagePaper, this.white.value));
    this.colour.set("#FFF4E6");
    shoot.light.finish(0, 30, this.spot, 0.18, 1);
    return "light";
  }

  dispose() {
    this.booth?.dispose();
  }
}
