import * as THREE from "three";
import { logo } from "@/content/logo";
import { site } from "@/content/site";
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
  type Shot,
} from "./booth";
import { Ribbon } from "./ribbon";
import type { Scenery, Shoot, Tone } from "./scenery";
import { toStory } from "./street/street";
import { follow } from "./track";

const { clamp, lerp, degToRad } = THREE.MathUtils;

/** Where the things ride on the cart, and the height of each one's middle. */
const deck = 1.22;
const centre = new THREE.Vector3(0, 3.7, 0);
const ringRadius = 2.7;

/** The camera goes a quarter of the way round the cart, slowly. */
const orbit = {
  angle: [[0, -42], [0.5, 4], [1, 46]] as const,
  distance: [[0, 12.5], [0.3, 11.5], [0.55, 12.8], [0.86, 11], [1, 6.2]] as const,
  height: [[0, 5.2], [0.3, 4.4], [0.55, 6.2], [0.86, 4.2], [1, 2.4]] as const,
  look: [[0, 1.6], [0.36, 2], [0.5, 3.4], [0.78, 3.4], [0.9, 2], [1, 1.9]] as const,
};

/** Seasoned teak, with grain running along the boards. */
function woodGrain(): THREE.CanvasTexture {
  const texture = canvasTexture(512, 512, (ctx, w, h) => {
    const rnd = seeded(13);
    ctx.fillStyle = "#8A5A36";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const wave = Math.sin(y * 0.05) * 6 + Math.sin(y * 0.013) * 14;
      const tone = 110 + Math.floor(40 * Math.abs(Math.sin(y * 0.09 + wave * 0.1)) + rnd() * 10);
      ctx.fillStyle = `rgba(${tone + 30},${Math.floor(tone * 0.62)},${Math.floor(tone * 0.36)},0.5)`;
      ctx.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = "rgba(50,28,14,0.35)";
      ctx.fillRect(0, Math.floor(rnd() * h), w, 1);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** The television's test card: colour bars, which later become stage lights. */
export function colourBars(): THREE.CanvasTexture {
  return canvasTexture(256, 192, (ctx, w, h) => {
    const bars = ["#C0C0C0", "#C0C000", "#00C0C0", "#00C000", "#C000C0", "#C00000", "#0000C0"];
    bars.forEach((bar, i) => {
      ctx.fillStyle = bar;
      ctx.fillRect((i * w) / bars.length, 0, w / bars.length + 1, h * 0.72);
    });
    ctx.fillStyle = "#101010";
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = "#EFC82A";
    ctx.font = displayFont(26);
    ctx.fillText("HB", 18, h - 18);
  });
}

function grille(): THREE.CanvasTexture {
  return canvasTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = "#C9A57A";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#4A3424";
    for (let y = 14; y < h - 10; y += 12) {
      for (let x = 14; x < w * 0.6; x += 12) {
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#F5E9D2";
    ctx.fillRect(w * 0.66, 20, w * 0.28, 40);
    ctx.fillStyle = "#E12129";
    ctx.fillRect(w * 0.78, 20, 3, 40);
  });
}

function newsprint(): THREE.CanvasTexture {
  const texture = canvasTexture(512, 256, (ctx, w, h) => {
    const rnd = seeded(5);
    ctx.fillStyle = "#E9E4D8";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2B2B2B";
    ctx.font = displayFont(40);
    ctx.fillText("KOLKATA TIMES", 20, 48);
    for (let c = 0; c < 5; c++) {
      for (let r = 0; r < 12; r++) {
        ctx.fillStyle = "rgba(40,40,40,0.55)";
        ctx.fillRect(20 + c * 98, 74 + r * 14, 80 * (0.6 + rnd() * 0.4), 5);
      }
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function clapper(): THREE.CanvasTexture {
  return canvasTexture(256, 192, (ctx, w, h) => {
    ctx.fillStyle = "#1D1F22";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#EDEBE6";
    ctx.lineWidth = 3;
    for (const y of [60, 110, 150]) {
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(w - 10, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#EDEBE6";
    ctx.font = bodyFont(22, 600);
    ctx.fillText("SCENE 5", 16, 92);
    ctx.fillText("TAKE 1", 140, 92);
    ctx.fillText(site.name.toUpperCase(), 16, 138);
  });
}

function stripes(): THREE.CanvasTexture {
  const texture = canvasTexture(256, 32, (ctx, w, h) => {
    ctx.fillStyle = "#EDEBE6";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1D1F22";
    for (let x = -h; x < w; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 22, h);
      ctx.lineTo(x + 22 + h, 0);
      ctx.lineTo(x + h, 0);
      ctx.fill();
    }
  });
  return texture;
}

/** The side of the van that started this, with its advert. */
function advert(): THREE.CanvasTexture {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#F2EEE4";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#B5006E";
    ctx.fillRect(0, 0, w * 0.36, h);
    drawMark(ctx, logo.mark, logo.markViewBox.width, 24, 70, 130, "#FFFFFF");
    ctx.fillStyle = "#23272C";
    ctx.font = displayFont(40);
    ctx.fillText("Your ad here", w * 0.42, h * 0.46);
    ctx.font = bodyFont(26);
    ctx.fillText(site.phone.display, w * 0.42, h * 0.66);
  });
}

type Thing = {
  group: THREE.Group;
  /** Its place on the cart. */
  home: THREE.Vector3;
  /** Its stop on the route, round the pencil. */
  angle: number;
  /** It bounces when tapped. */
  hit: number;
};

/** Scene 5: the van becomes a wooden cart, loaded with every kind of media. */
export class MediaSet implements Scenery {
  readonly scene = "media";
  readonly group = new THREE.Group();
  private booth: Booth | null = null;
  private readonly things: Thing[] = [];
  private readonly ring = new THREE.Group();
  private readonly shell: { pivot: THREE.Group; axis: "x" | "z"; sign: number; from: number }[] = [];
  private route!: Ribbon;
  private screen!: THREE.MeshBasicMaterial;
  private screenMesh!: THREE.Mesh;
  private flap!: THREE.Group;
  private readonly wheels: THREE.Object3D[] = [];
  private readonly cart = new THREE.Group();
  private readonly spot = new THREE.Vector3();
  private readonly tip = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly lean = storyWay(0.2, 1, 0.25);
  private readonly warm = new THREE.Color("#FFC383");
  private readonly night = new THREE.Color("#1C1817");
  private readonly shot: Shot = {
    x: [[0, 0]], y: [[0, 0]], z: [[0, 0]], lookX: [[0, 0]], lookY: [[0, 0]], lookZ: [[0, 0]],
    lens: [[0, 34], [0.86, 32], [1, 30]],
  };

  private build(shoot: Shoot): Booth {
    if (this.booth) return this.booth;
    const booth = new Booth(shoot.fibre);
    this.booth = booth;
    this.group.add(booth.group);
    const keep = <T extends { dispose(): void }>(thing: T) => booth.keep(thing);
    const grain = keep(woodGrain());
    const wood = keep(new THREE.MeshStandardMaterial({ map: grain, roughness: 0.62, color: "#E3C3A0" }));
    const darkWood = keep(new THREE.MeshStandardMaterial({ map: grain, roughness: 0.5, color: "#7B5236" }));
    const black = keep(new THREE.MeshStandardMaterial({ color: "#1F2124", roughness: 0.42 }));
    const metal = keep(new THREE.MeshStandardMaterial({ color: "#B9BCC0", roughness: 0.28, metalness: 0.9 }));
    const glass = keep(new THREE.MeshStandardMaterial({ color: "#101418", roughness: 0.08, metalness: 0.2 }));
    const shape = <G extends THREE.BufferGeometry>(geometry: G) => keep(geometry);

    // The floor of a warm, late room.
    const floor = new THREE.Mesh(
      shape(new THREE.PlaneGeometry(80, 80)),
      keep(new THREE.MeshStandardMaterial({ color: "#3A2F29", roughness: 0.92 })),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    floor.userData.noShadow = true;
    booth.add(floor);

    // The cart: a deck of boards, two big spoked wheels, and the handles.
    booth.add(this.cart);
    const boards = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const board = new THREE.Mesh(shape(new THREE.BoxGeometry(4.4, 0.16, 0.36)), wood);
      board.position.set(0.2, deck - 0.08, -1.0 + i * 0.4);
      boards.add(board);
    }
    for (const z of [-1.18, 1.18]) {
      const rail = new THREE.Mesh(shape(new THREE.BoxGeometry(4.6, 0.32, 0.12)), darkWood);
      rail.position.set(0.1, deck - 0.02, z);
      boards.add(rail);
      const handle = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 10)), darkWood);
      handle.rotation.z = Math.PI / 2 - 0.12;
      handle.position.set(-3.1, deck + 0.12, z * 0.92);
      boards.add(handle);
    }
    const leg = new THREE.Mesh(shape(new THREE.BoxGeometry(0.12, deck, 0.12)), darkWood);
    leg.position.set(2.1, deck / 2, 0);
    boards.add(leg);
    this.cart.add(boards);
    for (const z of [-1.36, 1.36]) {
      const wheel = new THREE.Group();
      const rim = new THREE.Mesh(shape(new THREE.TorusGeometry(0.95, 0.07, 8, 32)), darkWood);
      wheel.add(rim);
      const hub = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12)), metal);
      hub.rotation.x = Math.PI / 2;
      wheel.add(hub);
      for (let s = 0; s < 8; s++) {
        const spoke = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6)), darkWood);
        spoke.rotation.z = (s / 8) * Math.PI;
        wheel.add(spoke);
      }
      wheel.position.set(-0.4, 0.95, z);
      this.wheels.push(wheel);
      this.cart.add(wheel);
    }

    // Everything a campaign speaks through.
    const thing = (build: (group: THREE.Group) => void, x: number, z: number, lift: number) => {
      const group = new THREE.Group();
      build(group);
      const home = new THREE.Vector3(x, deck + lift, z);
      group.position.copy(home);
      this.cart.add(group);
      this.things.push({ group, home, angle: (this.things.length / 6) * Math.PI * 2, hit: -10 });
    };
    // The television, with its test card lit.
    thing((g) => {
      const body = new THREE.Mesh(shape(new THREE.BoxGeometry(1.34, 1.0, 0.92)), darkWood);
      g.add(body);
      this.screen = keep(new THREE.MeshBasicMaterial({ map: keep(colourBars()), toneMapped: false }));
      this.screenMesh = new THREE.Mesh(shape(new THREE.PlaneGeometry(0.96, 0.7)), this.screen);
      this.screenMesh.position.set(-0.08, 0.02, 0.465);
      this.screenMesh.userData.noShadow = true;
      g.add(this.screenMesh);
      for (const s of [-1, 1]) {
        const rod = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6)), metal);
        rod.position.set(s * 0.22, 0.86, 0);
        rod.rotation.z = -s * 0.45;
        g.add(rod);
      }
      const knob = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12)), metal);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0.52, 0.1, 0.47);
      g.add(knob);
    }, -1.1, -0.35, 0.5);
    // The radio.
    thing((g) => {
      const body = new THREE.Mesh(shape(new THREE.BoxGeometry(1.0, 0.6, 0.42)), [
        wood, wood, wood, wood,
        keep(new THREE.MeshStandardMaterial({ map: keep(grille()), roughness: 0.7 })), wood,
      ]);
      g.add(body);
      const handle = new THREE.Mesh(shape(new THREE.TorusGeometry(0.22, 0.025, 6, 16, Math.PI)), black);
      handle.position.y = 0.3;
      g.add(handle);
    }, 0.5, -0.55, 0.3);
    // The film camera, with its two reels.
    thing((g) => {
      g.add(new THREE.Mesh(shape(new THREE.BoxGeometry(0.86, 0.56, 0.42)), black));
      for (const [x, y] of [[-0.2, 0.5], [0.28, 0.46]] as const) {
        const reel = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20)), metal);
        reel.rotation.x = Math.PI / 2;
        reel.position.set(x, y, 0);
        g.add(reel);
      }
      const lens = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.12, 0.15, 0.4, 16)), glass);
      lens.rotation.z = Math.PI / 2;
      lens.position.set(0.62, 0, 0);
      g.add(lens);
    }, 1.6, 0.25, 0.28);
    // The clapperboard, its striped arm a little open.
    thing((g) => {
      const slate = new THREE.Mesh(shape(new THREE.BoxGeometry(0.76, 0.54, 0.04)), [
        black, black, black, black, keep(new THREE.MeshStandardMaterial({ map: keep(clapper()), roughness: 0.6 })), black,
      ]);
      g.add(slate);
      const stripeLook = keep(new THREE.MeshStandardMaterial({ map: keep(stripes()), roughness: 0.6 }));
      const fixed = new THREE.Mesh(shape(new THREE.BoxGeometry(0.76, 0.1, 0.05)), stripeLook);
      fixed.position.y = 0.32;
      g.add(fixed);
      this.flap = new THREE.Group();
      this.flap.position.set(-0.38, 0.38, 0);
      const arm = new THREE.Mesh(shape(new THREE.BoxGeometry(0.76, 0.1, 0.05)), stripeLook);
      arm.position.x = 0.38;
      this.flap.add(arm);
      g.add(this.flap);
      g.rotation.x = -0.25;
    }, -0.2, 0.75, 0.32);
    // The microphone on its short stand.
    thing((g) => {
      const foot = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 20)), black);
      foot.position.y = -0.4;
      g.add(foot);
      const pole = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8)), metal);
      pole.position.y = -0.1;
      g.add(pole);
      const head = new THREE.Mesh(shape(new THREE.SphereGeometry(0.16, 20, 14)), metal);
      head.position.y = 0.3;
      g.add(head);
      const band = new THREE.Mesh(shape(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 16)), black);
      band.position.y = 0.12;
      g.add(band);
    }, 1.1, 0.82, 0.42);
    // A rolled newspaper.
    thing((g) => {
      const roll = new THREE.Mesh(
        shape(new THREE.CylinderGeometry(0.17, 0.17, 0.95, 20)),
        keep(new THREE.MeshStandardMaterial({ map: keep(newsprint()), roughness: 0.9 })),
      );
      roll.rotation.z = Math.PI / 2;
      roll.rotation.y = 0.5;
      g.add(roll);
    }, -1.9, 0.75, 0.17);

    // The van's body: four printed sides that fold away from the cart.
    const panel = keep(new THREE.MeshStandardMaterial({ map: keep(advert()), roughness: 0.7, side: THREE.DoubleSide }));
    const roof = keep(new THREE.MeshStandardMaterial({ color: "#F2EEE4", roughness: 0.7, side: THREE.DoubleSide }));
    const side = (w: number, h: number, material: THREE.Material) => new THREE.Mesh(shape(new THREE.BoxGeometry(w, h, 0.04)), material);
    const hinge = (x: number, z: number, axis: "x" | "z", sign: number, from: number, part: THREE.Mesh, offset: THREE.Vector3) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.04, z);
      part.position.copy(offset);
      pivot.add(part);
      booth.add(pivot);
      this.shell.push({ pivot, axis, sign, from });
    };
    const H = 3.1;
    hinge(0.1, 1.55, "x", 1, 0.04, side(4.8, H, panel), new THREE.Vector3(0, H / 2, 0));
    hinge(0.1, -1.55, "x", -1, 0.06, side(4.8, H, panel), new THREE.Vector3(0, H / 2, 0));
    const end = side(3.1, H, roof);
    end.rotation.y = Math.PI / 2;
    hinge(2.5, 0, "z", -1, 0.08, end, new THREE.Vector3(0, H / 2, 0));
    const back = side(3.1, H, roof);
    back.rotation.y = Math.PI / 2;
    hinge(-2.3, 0, "z", 1, 0.09, back, new THREE.Vector3(0, H / 2, 0));

    // The route that joins the stops, turning with them round the pencil.
    const stops: THREE.Vector3[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      stops.push(new THREE.Vector3(Math.cos(a) * ringRadius, Math.sin(a * 2) * 0.25, Math.sin(a) * ringRadius));
    }
    this.route = keep(new Ribbon(stops, 0.06, new THREE.Vector3(0, 1, 0), shoot.fibre, true));
    this.route.uniforms.uColour.value.set("#F4E7CF");
    this.route.uniforms.uGlow.value = 1;
    this.ring.position.copy(centre);
    this.ring.add(this.route.mesh);
    booth.add(this.ring);
    return booth;
  }

  update(shoot: Shoot, share: number): Tone {
    const booth = this.build(shoot);
    const { input } = shoot;

    // A slow quarter orbit; at the end it leans in to the television's glow.
    const angle = degToRad(follow(orbit.angle, share));
    const distance = follow(orbit.distance, share);
    const height = follow(orbit.height, share);
    const lookHigh = follow(orbit.look, share);
    const tv = this.things[0];
    const close = between(share, 0.88, 1);
    this.look.set(0.1, lookHigh, 0);
    if (tv) {
      tv.group.getWorldPosition(this.way);
      // Back from the booth's turn into its own space.
      this.way.set(this.way.x, this.way.z, -this.way.y);
      this.look.lerp(this.way, close);
    }
    const ex = this.look.x + Math.sin(angle) * distance * (1 - close) + close * (this.way.x - 0.2);
    const ez = Math.cos(angle) * distance * (1 - close) + close * (this.way.z + 3.6);
    const shot = this.shot;
    shot.x = [[0, ex]];
    shot.y = [[0, height]];
    shot.z = [[0, ez]];
    shot.lookX = [[0, this.look.x]];
    shot.lookY = [[0, this.look.y]];
    shot.lookZ = [[0, this.look.z]];
    booth.film(shoot, shot, share, "left", 0.16 * (1 - close), 0.22 * (1 - close));

    // The van's sides drop and fold down flat, one after another.
    for (const { pivot, axis, sign, from } of this.shell) {
      const t = clamp((share - from) / 0.14, 0, 1);
      const fall = t * t * (3 - 2 * t);
      const turn = fall * (Math.PI / 2) * sign;
      if (axis === "x") pivot.rotation.x = turn;
      else pivot.rotation.z = turn;
      pivot.visible = share < 0.4;
    }
    // As the sides fall away the cart rocks on its wheels, then settles.
    const rock = during(share, 0.08, 0.14, 0.2, 0.3);
    this.cart.rotation.z = Math.sin(share * 70) * 0.014 * rock;
    for (const wheel of this.wheels) wheel.rotation.z = Math.sin(share * 70) * 0.05 * rock;

    // The things lift out, take their stops round the pencil, and come home.
    const up = between(share, 0.38, 0.52);
    const home = between(share, 0.8, 0.9);
    const out = up * (1 - home);
    this.ring.rotation.y = share * 2.6;
    this.ring.updateMatrix();
    this.things.forEach((thing, i) => {
      const lag = i * 0.012;
      const t = clamp((out - lag) / (1 - lag), 0, 1);
      // The same turn as the ring's, so each thing sits on its stop.
      const a = thing.angle - this.ring.rotation.y;
      const sx = Math.cos(a) * ringRadius;
      const sz = Math.sin(a) * ringRadius;
      const sy = centre.y + Math.sin(thing.angle * 2) * 0.25;
      // The cart's own place is taken away, since the stops are in the room.
      const hx = thing.home.x + this.cart.position.x;
      thing.group.position.set(lerp(hx, sx, t) - this.cart.position.x, lerp(thing.home.y, sy, t) + Math.sin(t * Math.PI) * 0.5, lerp(thing.home.z, sz, t));
      // A tap makes it bounce.
      const since = input.time - thing.hit;
      thing.group.position.y += Math.max(0, Math.sin(since * 9)) * Math.exp(-since * 4) * 0.25;
      thing.group.rotation.y = t * (a + Math.PI / 2) * 0.3;
    });
    this.tap(shoot);
    if (this.flap) this.flap.rotation.z = 0.32 + Math.max(0, Math.sin(share * 30)) * 0.1;

    // The line runs from stop to stop, drawn by the pencil at the middle.
    const drawn = between(share, 0.5, 0.74);
    this.route.drawn = drawn;
    this.route.uniforms.uOpacity.value = 1 - between(share, 0.78, 0.84);
    const here = during(share, 0.44, 0.5, 0.78, 0.86);
    if (here > 0) {
      this.route.pointAt(drawn, this.tip).applyMatrix4(this.ring.matrix);
      this.tip.y += 0.05 + (1 - here) * 6;
      holdPencil(shoot, this.tip, this.lean, 0.36, 0.3, this.spot);
    } else {
      holdPencil(shoot, null, this.lean, 0.36, 0.3);
    }

    // The test card brightens until its bars are all there is.
    const bars = between(share, 0.9, 1);
    this.screen.color.setScalar(1 + bars * 1.6);
    this.screenMesh.scale.set(1 + bars * 0.35, 1, 1);

    // A warm pool of light round the cart, late in the evening.
    toStory([0, 1.5, 0], this.spot);
    booth.ambient("#4A4B66", "#6B4A35", 0.35);
    this.way.set(0.25, -0.2, 1).normalize();
    shoot.light.sun(this.spot, this.way, 7.5, lerp(3.6, 2.6, close), this.warm, 0.72);
    shoot.light.room(0, 0.32);
    shoot.light.backdrop(this.night);
    toStory([this.look.x, this.look.y, this.look.z], this.tip);
    shoot.light.finish(lerp(0.9, 1.6, out), 7, this.tip, 0.38, 1);
    return "dark";
  }

  private readonly ray = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private lastPress = false;

  /** Things on the cart bounce when someone taps them. */
  private tap({ input, camera }: Shoot) {
    const pressed = input.pointer.pressed;
    const fresh = pressed && !this.lastPress;
    this.lastPress = pressed;
    if (!fresh) return;
    this.pointer.set(input.pointer.x, input.pointer.y);
    this.ray.setFromCamera(this.pointer, camera);
    for (const thing of this.things) {
      if (this.ray.intersectObject(thing.group, true).length > 0) {
        thing.hit = input.time;
        break;
      }
    }
  }

  dispose() {
    this.booth?.dispose();
  }
}

