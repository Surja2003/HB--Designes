import * as THREE from "three";
import type { Scenery, Shoot, Tone } from "../scenery";
import { aim, sway } from "../light-rig";
import { pencilHalfWidth, pencilLength, spinePoint } from "../pencil";
import { castPoints } from "../cast-shadow";
import { follow } from "../track";
import type { Hand } from "./mural";
import { Street, toStory } from "./street";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

/** Scene 4, seen through the camera. */
export class StreetSet implements Scenery {
  readonly scene = "outdoor";
  readonly group = new THREE.Group();
  private street: Street | null = null;
  private isTall: boolean | null = null;

  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly tip = new THREE.Vector3();
  private readonly lean = new THREE.Vector3();
  private readonly spot = new THREE.Vector3();
  private readonly centre = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly colour = new THREE.Color();
  private readonly hand: Hand = { x: 0, y: 0, lift: 0 };
  private touchedAt = -100;

  /** Phones get their own street. Turning the phone builds the other one. */
  private fit({ size, fibre, settings }: Shoot): Street {
    const tall = size.width / size.height < 0.95;
    if (this.street && this.isTall === tall) return this.street;
    this.street?.dispose();
    this.group.clear();
    this.isTall = tall;
    this.street = new Street(fibre, tall, settings);
    this.group.add(this.street.group);
    return this.street;
  }

  update(shoot: Shoot, share: number): Tone {
    const { camera, input, size, gaze } = shoot;
    const street = this.fit(shoot);
    const { shot } = street.plan;
    toStory([follow(shot.x, share), follow(shot.y, share), follow(shot.z, share)], this.eye);
    toStory([follow(shot.lookX, share), follow(shot.lookY, share), follow(shot.lookZ, share)], this.look);
    sway(this.eye, this.look, gaze);
    // In between the two shapes of screen, open the lens until all of it fits.
    const aspect = size.width / size.height;
    const least = street.plan.name === "tall" ? 0.462 : 1.6;
    const lens = follow(shot.lens, share);
    const angle = aspect >= least ? lens : widen(lens, least / aspect);
    aim(camera, size, this.eye, this.look, angle);

    this.dress(shoot, share, street);
    // Behind the words the ground goes plain. Only a phone puts them there.
    const words = input.words[3];
    const { uQuiet, uCalm, uScreen } = street.uniforms;
    if (words) uQuiet.value.copy(words.quiet);
    uCalm.value = smoothstep(share, 0.5, 0.64);
    const ratio = shoot.renderer.getPixelRatio();
    uScreen.value.set(size.width * ratio, size.height * ratio);
    return share < 0.6 || share > 1.03 ? "busy" : "dark";
  }

  /** Everything but the camera, so the saved picture can use its own. */
  dress(shoot: Shoot, share: number, street: Street) {
    const { renderer, drawing, values, light, input, camera } = shoot;
    street.mural.update(renderer, drawing);
    this.brush(shoot, street);
    toStory([camera.position.x, camera.position.z, -camera.position.y], this.spot);
    this.spot.set(camera.position.x, camera.position.z, -camera.position.y);
    street.update(values, { share, time: input.time, touched: Math.max(0, input.time - this.touchedAt) }, this.spot);
    this.pencil(shoot, share, street);

    // Low and warm, from the front left, along the street.
    const [bx, , bz] = street.plan.hoarding.at;
    this.centre.set(bx * 0.35, -bz * 0.32, 3);
    this.way.set(-0.62, -0.66, lerp(0.56, 0.42, values.dusk)).normalize();
    const power = street.light(values, light.key, this.colour);
    this.colour.copy(light.key.color);
    light.sun(this.centre, this.way, 25, power, this.colour, 1 - 0.65 * values.dusk);
    light.room(lerp(1, 0.25, values.dusk), lerp(1, 0.62, values.dusk));
    light.backdrop(street.uniforms.uHaze.value);
    light.finish(0, 40, this.look, 0.22 * (1 - values.page), 1 - values.page);
  }

  /** Someone's pointer passing over the balloon sets it rocking. */
  private brush({ input, camera }: Shoot, street: Street) {
    const { pointer } = input;
    if (!pointer.inside && !pointer.pressed) return;
    if (pointer.movedAt !== input.time && !pointer.pressed) return;
    street.balloonAt(this.spot).project(camera);
    const near = Math.hypot((this.spot.x - pointer.x) * camera.aspect, this.spot.y - pointer.y);
    if (near < 0.17 && input.time - this.touchedAt > 1.2) this.touchedAt = input.time;
  }

  /** The pencil comes in from the right, paints, and leaves the way it came. */
  private pencil({ pencil, values }: Shoot, share: number, street: Street) {
    const { at, width, height } = street.plan.hoarding;
    const scale = width * 0.074;
    const here = smoothstep(share, 0.42, 0.5) * (1 - smoothstep(share, 0.792, 0.86));
    pencil.group.visible = here > 0;
    const { cast } = street;
    if (here <= 0) {
      for (let i = 0; i < castPoints; i++) cast.set(0, i, this.spot.set(0, 0, 50), 0);
      return;
    }
    street.mural.hand(clamp(values.paint, 0, 1), this.hand);
    const away = 1 - here;
    const x = lerp(this.hand.x, width * 0.95, away);
    const y = lerp(this.hand.y, -height * 0.1, away);
    const out = 0.05 + this.hand.lift + away * 7;
    toStory([at[0] + x, at[1] + y, at[2] + 0.05 + out], this.tip);
    // Held low and to the right, so it hides what is still to be painted.
    const reach = this.hand.x / width;
    this.lean.set(0.62 - reach * 0.18, -0.62, -0.42 + (this.hand.y / height) * 0.12).normalize();
    pencil.aim(this.tip, this.lean, scale);
    pencil.fill = lerp(0.12, 0.3, values.dusk);
    for (let i = 0; i < castPoints; i++) {
      const s = (i / (castPoints - 1)) ** 1.5 * pencilLength * 0.985;
      spinePoint(s, this.spot).applyMatrix4(pencil.group.matrixWorld);
      this.spot.set(this.spot.x - at[0], this.spot.z - at[1], -this.spot.y - at[2]);
      cast.set(0, i, this.spot, pencilHalfWidth(s) * scale);
    }
    cast.uniforms.uSlant.value.set(-0.7, 0.55);
  }

  /**
   * Sets up the finished street for a portrait picture, whatever the screen is:
   * the tall street, with everything in place. Returns the way back.
   */
  pose(shoot: Shoot): () => void {
    const usual = this.street;
    const mine = usual?.plan.name === "tall" ? usual : new Street(shoot.fibre, true, shoot.settings);
    if (usual && mine !== usual) {
      this.group.remove(usual.group);
      this.group.add(mine.group);
    }
    const { eye, look, lens } = mine.plan.postcard;
    toStory(eye, this.eye);
    toStory(look, this.look);
    aim(shoot.camera, shoot.size, this.eye, this.look, lens);
    mine.uniforms.uCalm.value = 0;
    this.dress(shoot, 1, mine);
    this.group.updateMatrixWorld(true);
    return () => {
      if (!usual || mine === usual) return;
      this.group.remove(mine.group);
      this.group.add(usual.group);
      mine.dispose();
    };
  }

  dispose() {
    this.street?.dispose();
  }
}

/** A lens angle that takes in `more` times the height. */
function widen(angle: number, more: number) {
  const half = (angle * Math.PI) / 360;
  return (Math.atan(Math.tan(half) * more) * 360) / Math.PI;
}
