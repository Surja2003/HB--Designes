import * as THREE from "three";
import { logo } from "@/content/logo";
import { home } from "@/content/pages";
import { site } from "@/content/site";
import {
  Booth,
  Eased,
  between,
  bodyFont,
  canvasTexture,
  displayFont,
  drawMark,
  holdPencil,
  storyWay,
  type Shot,
} from "./booth";
import type { Scenery, Shoot, Tone } from "./scenery";
import { toStory } from "./street/street";

const { lerp } = THREE.MathUtils;

/** Where the monitor floats, and where it comes to rest in the studio. */
const screenAt = new THREE.Vector3(0, 3.6, 0);
// Its foot on the plinth, which is 1.2 high.
const restAt = new THREE.Vector3(0, 3.48, 0);

const shot: Shot = {
  // Pulls back from the screen until the studio is all round it.
  x: [[0, 0.1], [0.4, 0.6], [0.7, 2.4], [1, 3.2]],
  y: [[0, 3.6], [0.4, 3.8], [0.7, 4.6], [1, 5.2]],
  z: [[0, 4.1], [0.4, 7.5], [0.7, 12], [1, 15.5]],
  lookX: [[0, 0], [1, 0.4]],
  lookY: [[0, 3.6], [0.6, 3.2], [1, 2.4]],
  lookZ: [[0, 0], [1, -0.6]],
  lens: [[0, 34], [1, 34]],
};

/** The site itself, on the monitor. */
function websiteFace(): THREE.CanvasTexture {
  return canvasTexture(1024, 640, (ctx, w, h) => {
    ctx.fillStyle = "#FAFAF7";
    ctx.fillRect(0, 0, w, h);
    // Header.
    drawMark(ctx, logo.mark, logo.markViewBox.width, 40, 26, 64, logo.colours.mark);
    ctx.fillStyle = "#23272C";
    ctx.font = bodyFont(22, 600);
    ["Services", "Work", "The Floor", "Contact"].forEach((item, i) => ctx.fillText(item, 520 + i * 120, 62));
    ctx.fillStyle = "#D9D7D8";
    ctx.fillRect(0, 104, w, 2);
    // The headline, wrapped.
    ctx.fillStyle = "#23272C";
    ctx.font = displayFont(52);
    const words = home.headline.split(" ");
    let line = "";
    let y = 196;
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > 560) {
        ctx.fillText(line, 40, y);
        line = word;
        y += 62;
      } else line = next;
    }
    ctx.fillText(line, 40, y);
    // A button.
    ctx.fillStyle = "#EFC82A";
    ctx.fillRect(40, y + 40, 220, 58);
    ctx.fillStyle = "#23272C";
    ctx.font = bodyFont(24, 700);
    ctx.fillText(`Call ${site.phone.display}`, 58, y + 78);
    // Work tiles.
    const tiles = ["#00763A", "#B5006E", "#0B4E9F"];
    tiles.forEach((tile, i) => {
      ctx.fillStyle = tile;
      ctx.fillRect(650, 150 + i * 150, 330, 132);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillRect(670, 252 + i * 150, 120, 10);
    });
  });
}

/** The stage seen on the screen at first, before it becomes the site. */
function stageFace(): THREE.CanvasTexture {
  return canvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = "#0D0B12";
    ctx.fillRect(0, 0, w, h);
    const colours = ["#EC008C", "#00AEEF", "#EFC82A", "#E12129"];
    for (let i = 0, x = -h; x < w + h; i++, x += 60) {
      ctx.fillStyle = colours[i % colours.length] as string;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.7);
      ctx.lineTo(x + 30, h * 0.7);
      ctx.lineTo(x + 30 + h * 0.7, 0);
      ctx.lineTo(x + h * 0.7, 0);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#050407";
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc((i * 37) % w, h - 10 - (i % 3) * 14, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Scene 7: the stage becomes a website, then one soft flash, and The Floor. */
export class ScreenSet implements Scenery {
  readonly scene = "screen";
  readonly group = new THREE.Group();
  private booth: Booth | null = null;
  private monitor = new THREE.Group();
  private stageCover!: THREE.MeshBasicMaterial;
  private studio = new THREE.Group();
  private darkRoom = new THREE.Group();
  private softArm = new THREE.Group();
  private flashPlane!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly flash = new Eased(0);
  private readonly spot = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly colour = new THREE.Color();
  private readonly night = new THREE.Color("#0B0A10");
  private readonly whiteRoom = new THREE.Color("#F2F2EF");
  private readonly lean = storyWay(1, 0.03, 0.3);

  private build(shoot: Shoot): Booth {
    if (this.booth) return this.booth;
    const booth = new Booth(shoot.fibre);
    this.booth = booth;
    this.group.add(booth.group);
    const keep = <T extends { dispose(): void }>(thing: T) => booth.keep(thing);
    const black = keep(new THREE.MeshStandardMaterial({ color: "#1A1C1F", roughness: 0.35, metalness: 0.4 }));
    const metal = keep(new THREE.MeshStandardMaterial({ color: "#C4C7CB", roughness: 0.25, metalness: 0.9 }));
    const white = keep(new THREE.MeshStandardMaterial({ color: "#F4F4F1", roughness: 0.92 }));
    const glow = keep(new THREE.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }));

    // The dark room the stage leaves behind.
    const darkFloor = new THREE.Mesh(keep(new THREE.PlaneGeometry(80, 80)), keep(new THREE.MeshStandardMaterial({ color: "#121117", roughness: 0.6 })));
    darkFloor.rotation.x = -Math.PI / 2;
    darkFloor.userData.noShadow = true;
    darkFloor.castShadow = false;
    this.darkRoom.add(darkFloor);
    booth.add(this.darkRoom);

    // The monitor, with the site on it, and the stage over it at first.
    const bezel = new THREE.Mesh(keep(new THREE.BoxGeometry(4.3, 2.75, 0.14)), black);
    this.monitor.add(bezel);
    const face = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.08, 2.55)), keep(new THREE.MeshBasicMaterial({ map: keep(websiteFace()), toneMapped: false })));
    face.position.z = 0.075;
    face.userData.noShadow = true;
    this.monitor.add(face);
    this.stageCover = keep(new THREE.MeshBasicMaterial({ map: keep(stageFace()), toneMapped: false, transparent: true }));
    const cover = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.08, 2.55)), this.stageCover);
    cover.position.z = 0.08;
    cover.userData.noShadow = true;
    this.monitor.add(cover);
    const neck = new THREE.Mesh(keep(new THREE.BoxGeometry(0.22, 1.0, 0.1)), metal);
    neck.position.set(0, -1.75, -0.12);
    this.monitor.add(neck);
    const foot = new THREE.Mesh(keep(new THREE.BoxGeometry(1.4, 0.06, 0.8)), metal);
    foot.position.set(0, -2.25, 0);
    this.monitor.add(foot);
    booth.add(this.monitor);

    // A softbox on an arm, which swings in before the flash.
    const box = new THREE.Mesh(keep(new THREE.BoxGeometry(2.2, 1.6, 0.9)), black);
    const front = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.0, 1.4)), glow);
    front.position.z = 0.46;
    front.userData.noShadow = true;
    const head = new THREE.Group();
    head.add(box, front);
    head.position.set(0, -4.2, 0);
    head.rotation.x = 0.2;
    this.softArm.add(head);
    const rod = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 8)), metal);
    rod.position.y = -2.1;
    this.softArm.add(rod);
    this.softArm.position.set(4.2, 9, 1.2);
    booth.add(this.softArm);

    // The Floor: a white cove with soft light, a camera on its legs, a stool.
    const studioFloor = new THREE.Mesh(keep(new THREE.PlaneGeometry(30, 22)), white);
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.z = 3;
    studioFloor.castShadow = false;
    this.studio.add(studioFloor);
    const cove = new THREE.Mesh(keep(new THREE.CylinderGeometry(4, 4, 30, 24, 1, true, Math.PI, Math.PI / 2)), white);
    cove.rotation.z = Math.PI / 2;
    cove.position.set(0, 4, -8);
    cove.castShadow = false;
    this.studio.add(cove);
    const wall = new THREE.Mesh(keep(new THREE.PlaneGeometry(30, 16)), white);
    wall.position.set(0, 12, -12);
    wall.castShadow = false;
    this.studio.add(wall);
    const plinth = new THREE.Mesh(keep(new THREE.BoxGeometry(2.4, 1.2, 1.6)), white);
    plinth.position.set(0, 0.6, 0);
    this.studio.add(plinth);
    const stand = (x: number, z: number, turn: number) => {
      const group = new THREE.Group();
      const pole = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.05, 0.05, 5, 8)), black);
      pole.position.y = 2.5;
      group.add(pole);
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6)), black);
        const a = (i / 3) * Math.PI * 2;
        leg.position.set(Math.cos(a) * 0.5, 0.35, Math.sin(a) * 0.5);
        leg.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
        group.add(leg);
      }
      const light = new THREE.Group();
      const shell = new THREE.Mesh(keep(new THREE.BoxGeometry(2.0, 2.0, 1.0)), black);
      const lit = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.84, 1.84)), glow);
      lit.position.z = 0.51;
      lit.userData.noShadow = true;
      light.add(shell, lit);
      light.position.y = 5.2;
      light.rotation.x = 0.35;
      group.add(light);
      group.position.set(x, 0, z);
      group.rotation.y = turn;
      return group;
    };
    this.studio.add(stand(-5.5, 2.5, 0.75), stand(5.8, 3.2, -0.8));
    // The camera that shoots it, on a tripod.
    const tripod = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const leg = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 6)), black);
      const a = (i / 3) * Math.PI * 2 + 0.3;
      leg.position.set(Math.cos(a) * 0.45, 1.5, Math.sin(a) * 0.45);
      leg.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
      tripod.add(leg);
    }
    const body = new THREE.Mesh(keep(new THREE.BoxGeometry(0.7, 0.5, 0.45)), black);
    body.position.y = 3.25;
    tripod.add(body);
    const lens = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 16)), metal);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 3.25, -0.45);
    tripod.add(lens);
    tripod.position.set(-2.6, 0, 6.5);
    tripod.rotation.y = -0.35;
    this.studio.add(tripod);
    const stool = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.45, 0.4, 1.4, 20)), keep(new THREE.MeshStandardMaterial({ color: "#EFC82A", roughness: 0.6 })));
    stool.position.set(3.4, 0.7, 1.4);
    this.studio.add(stool);
    booth.add(this.studio);

    // One white fade, in front of everything.
    this.flashPlane = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(1, 1)),
      keep(new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, depthTest: false, depthWrite: false, toneMapped: false })),
    );
    this.flashPlane.renderOrder = 20;
    this.flashPlane.frustumCulled = false;
    this.group.add(this.flashPlane);
    return booth;
  }

  update(shoot: Shoot, share: number): Tone {
    const booth = this.build(shoot);
    const { input, camera } = shoot;
    booth.film(shoot, shot, share, "left", 0.15, 0.24);

    // The stage on the screen gives way to the site.
    this.stageCover.opacity = 1 - between(share, 0.06, 0.22);

    // A single soft fade to white and back. However fast the scroll, it takes
    // its time: never under 400 ms, and never more than one.
    const target = between(share, 0.46, 0.53) * (1 - between(share, 0.58, 0.68));
    const white = this.flash.step(target, input.time, 0.16, input.settled);
    const lit = share > 0.555;
    this.studio.visible = lit;
    this.darkRoom.visible = !lit;

    // The monitor floats, then comes to rest on the plinth in the studio.
    const rest = between(share, 0.6, 0.82);
    this.monitor.position.lerpVectors(screenAt, restAt, rest);
    this.monitor.position.y += Math.sin(input.time * 0.8) * 0.04 * (1 - rest);
    this.monitor.rotation.y = lerp(0, -0.28, between(share, 0.6, 1));

    // The softbox swings in from above, right, before the flash.
    const swing = between(share, 0.28, 0.46);
    this.softArm.rotation.z = lerp(-1.3, 0, swing) * (lit ? 0 : 1);
    this.softArm.visible = !lit;

    // The pencil lies on the plinth beside the monitor, at rest.
    if (lit && rest > 0.2) {
      holdPencil(shoot, [1.4, 1.36, 0.45], this.lean, 0.3, 0.2, this.spot);
    } else {
      holdPencil(shoot, null, this.lean, 0.3, 0.2);
    }

    // The flash plane sits just in front of the lens, and covers it.
    camera.getWorldDirection(this.ahead);
    this.flashPlane.position.copy(camera.position).addScaledVector(this.ahead, 1.5);
    this.flashPlane.quaternion.copy(camera.quaternion);
    this.flashPlane.scale.setScalar(6);
    this.flashPlane.material.opacity = white;
    this.flashPlane.visible = white > 0.002;

    if (lit) {
      // Pure white studio, large soft shadows.
      toStory([0, 0, 1], this.spot);
      this.way.set(-0.35, 0.25, 1).normalize();
      booth.ambient("#F3F4F6", "#F0EEEA", 1);
      shoot.light.sun(this.spot, this.way, 12, 2.4, this.colour.set("#FFFFFF"), 0.32, 3.4);
      shoot.light.room(1, 1.3);
      shoot.light.backdrop(this.whiteRoom);
      shoot.light.finish(0, 20, this.spot, 0.12, 0.6);
      return "light";
    }
    toStory([0, 2, 0], this.spot);
    this.way.set(0.2, 0.4, 1).normalize();
    shoot.light.sun(this.spot, this.way, 9, lerp(0.6, 2.2, swing), this.colour.set("#DCE6FF"), 0.5);
    shoot.light.room(0, lerp(0.2, 0.55, swing));
    shoot.light.backdrop(this.night);
    shoot.light.finish(0, 20, this.spot, 0.36, 1);
    return white > 0.5 ? "light" : "dark";
  }

  dispose() {
    this.booth?.dispose();
  }
}
