import type { Building } from "./buildings";
import type { HoardingPlan } from "./hoarding";
import type { Track } from "../track";

/** A camera path in the street's own directions: x right, y up, z towards us. */
export type Shot = Record<"x" | "y" | "z" | "lookX" | "lookY" | "lookZ" | "lens", Track>;

export type StreetPlan = {
  name: "wide" | "tall";
  hoarding: HoardingPlan;
  road: number;
  pavement: number;
  rails: number;
  cross: readonly [number, number];
  houses: readonly Building[];
  trees: readonly (readonly [x: number, z: number, high: number])[];
  shelter: readonly [x: number, z: number, turn: number];
  lamps: readonly (readonly [x: number, z: number, arm: number])[];
  clouds: readonly (readonly [x: number, y: number, z: number, size: number])[];
  balloon: readonly [x: number, y: number, z: number, scale: number];
  /** The roof hook its rope is tied to. */
  anchor: readonly [number, number, number];
  bridge: readonly [x: number, z: number, scale: number];
  /** Where the three people stop, and how far each has walked to get there. */
  people: readonly (readonly [x: number, z: number, from: number])[];
  shot: Shot;
  /** The saved picture, 4 by 5. */
  postcard: { eye: readonly [number, number, number]; look: readonly [number, number, number]; lens: number };
};

const left = Math.PI / 2;
const right = -Math.PI / 2;

const ochre = "#E2A94C";
const brick = "#B9553F";
const rose = "#E2AF9C";
const mint = "#A3C2A8";
const cream = "#EFDDB6";
const sky = "#93B7C4";
const clay = "#CF7A55";
const stone = "#D6CBB3";
const bottle = "#2F5D50";
const blue = "#3E6C8C";
const maroon = "#7A2B25";
const teal = "#3F7F7B";
const pale = "#F3EAD6";

/**
 * Wide screens. The hoarding stands to the right, and the roofs on the left stay
 * low, so there is open evening sky for the words.
 */
export const widePlan: StreetPlan = {
  name: "wide",
  hoarding: { at: [6.2, 10.3, -17.4], width: 14.4, height: 7.7, roof: 4.95 },
  road: 3.7,
  pavement: 6.1,
  rails: -1.6,
  cross: [-9, -14.6],
  houses: [
    // Under the hoarding, facing us across the junction.
    { at: [6.2, -16.4], turn: 0, wide: 12.6, deep: 6, floors: 2, bays: 7, wall: cream, trim: pale, shutter: bottle, top: "rail", ground: "shops", awning: ["#E12129", "#F7F3E9"], start: 0.16 },
    { at: [16.6, -16.2], turn: 0, wide: 7.4, deep: 6, floors: 4, bays: 4, wall: clay, trim: pale, shutter: blue, top: "curve", ground: "arches", balcony: [2], tank: true, start: 0.3 },
    // The far side of the junction, to the left.
    { at: [-4.6, -16.2], turn: 0, wide: 6.6, deep: 5, floors: 2, bays: 4, wall: rose, trim: pale, shutter: bottle, top: "gable", ground: "shops", awning: ["#EFC82A", "#F7F3E9"], sign: "cup", start: 0.22 },
    { at: [-11.8, -16.3], turn: 0, wide: 7, deep: 5, floors: 2, bays: 4, wall: mint, trim: pale, shutter: maroon, top: "steps", ground: "arches", balcony: [1], start: 0.32 },
    { at: [-19.4, -16.1], turn: 0, wide: 7.4, deep: 5, floors: 2, bays: 4, wall: ochre, trim: pale, shutter: teal, top: "rail", ground: "shops", awning: ["#3F7F7B", "#F7F3E9"], tank: true, start: 0.4 },
    { at: [-27.4, -16.4], turn: 0, wide: 7.6, deep: 5, floors: 3, bays: 4, wall: stone, trim: pale, shutter: blue, top: "curve", ground: "shops", start: 0.46 },
    // Down the left side of the street.
    { at: [-6.3, -5.2], turn: left, wide: 6.4, deep: 5, floors: 2, bays: 4, wall: sky, trim: pale, shutter: maroon, top: "rail", ground: "shops", awning: ["#E12129", "#F7F3E9"], sign: "umbrella", tank: true, start: 0.08 },
    { at: [-6.3, 1.7], turn: left, wide: 6.6, deep: 5, floors: 2, bays: 4, wall: brick, trim: pale, shutter: bottle, top: "gable", ground: "arches", balcony: [1], start: 0.02 },
    { at: [-6.3, 8.9], turn: left, wide: 7, deep: 5, floors: 2, bays: 4, wall: cream, trim: pale, shutter: teal, top: "steps", ground: "shops", awning: ["#EFC82A", "#F7F3E9"], sign: "pot", start: 0 },
    // Down the right side.
    { at: [6.3, -5], turn: right, wide: 6.6, deep: 5, floors: 2, bays: 4, wall: ochre, trim: pale, shutter: maroon, top: "curve", ground: "shops", awning: ["#3F7F7B", "#F7F3E9"], sign: "fish", start: 0.1 },
    { at: [6.3, 2], turn: right, wide: 6.8, deep: 5, floors: 3, bays: 4, wall: mint, trim: pale, shutter: bottle, top: "rail", ground: "shops", awning: ["#E12129", "#F7F3E9"], balcony: [1, 2], tank: true, start: 0.04 },
    { at: [6.3, 9.2], turn: right, wide: 7, deep: 5, floors: 3, bays: 4, wall: rose, trim: pale, shutter: blue, top: "gable", ground: "arches", balcony: [2], sign: "pencil", start: 0 },
  ],
  trees: [[-5.3, -8.0, 3.4], [5.2, -8.1, 3.1], [-15.6, -15.2, 3.6], [11.9, -15.1, 3]],
  shelter: [4.7, -1.5, right],
  lamps: [[-4.2, 4.6, 1.4], [4.2, -4.6, -1.4], [-4.2, -8.4, 1.4], [13.2, -14.9, -1.2]],
  clouds: [[17, 20, -34, 1.9], [26, 14.5, -30, 1.5], [-1.5, 22.5, -38, 1.7]],
  balloon: [-5.2, 11.2, -21.5, 0.72],
  anchor: [-4.6, 5.9, -18.6],
  bridge: [-23, -52, 1.12],
  people: [[2.1, -8.4, 3.2], [3.6, -8.9, -2.6], [0.5, -8.7, -3.8]],
  shot: {
    x: [[0, 1.3], [0.3, 1.1], [0.62, -1.7], [1, -2]],
    y: [[0, 1.5], [0.28, 1.75], [0.62, 8.5], [1, 8.7]],
    z: [[0, 14.6], [0.3, 11.6], [0.62, 9.4], [1, 8.9]],
    lookX: [[0, 0.1], [0.3, 0.5], [0.62, -0.7], [1, -0.7]],
    lookY: [[0, 3.1], [0.28, 3.7], [0.62, 7.7], [1, 7.8]],
    lookZ: [[0, -17], [1, -17]],
    lens: [[0, 47], [0.3, 45], [0.62, 37.5], [1, 36.5]],
  },
  postcard: { eye: [6.0, 7.2, 12.4], look: [6.1, 8.3, -17], lens: 39 },
};

/**
 * Phones. A narrow, tall street made for a tall screen: the hoarding is nearly
 * square and straight ahead, and the empty road below it carries the words.
 */
export const tallPlan: StreetPlan = {
  name: "tall",
  hoarding: { at: [0, 11.4, -17.4], width: 8.7, height: 8.5, roof: 4.95 },
  road: 3.4,
  pavement: 5.0,
  rails: -1.5,
  cross: [-8.6, -13.6],
  houses: [
    { at: [0, -15.2], turn: 0, wide: 8.6, deep: 6, floors: 2, bays: 5, wall: cream, trim: pale, shutter: bottle, top: "rail", ground: "shops", awning: ["#E12129", "#F7F3E9"], start: 0.16 },
    { at: [8, -15.4], turn: 0, wide: 6.4, deep: 6, floors: 4, bays: 3, wall: clay, trim: pale, shutter: blue, top: "curve", ground: "arches", balcony: [2], tank: true, start: 0.3 },
    { at: [-8, -15.4], turn: 0, wide: 6.6, deep: 6, floors: 3, bays: 3, wall: rose, trim: pale, shutter: bottle, top: "gable", ground: "shops", awning: ["#EFC82A", "#F7F3E9"], start: 0.24 },
    { at: [-5.2, -5], turn: left, wide: 6, deep: 5, floors: 2, bays: 3, wall: sky, trim: pale, shutter: maroon, top: "rail", ground: "shops", awning: ["#E12129", "#F7F3E9"], sign: "umbrella", tank: true, start: 0.08 },
    { at: [-5.2, 1.6], turn: left, wide: 6.4, deep: 5, floors: 3, bays: 3, wall: brick, trim: pale, shutter: bottle, top: "gable", ground: "arches", balcony: [1], start: 0.02 },
    { at: [-5.2, 8.6], turn: left, wide: 6.8, deep: 5, floors: 3, bays: 3, wall: cream, trim: pale, shutter: teal, top: "steps", ground: "shops", awning: ["#EFC82A", "#F7F3E9"], sign: "pot", start: 0 },
    { at: [5.2, -4.8], turn: right, wide: 6.2, deep: 5, floors: 2, bays: 3, wall: ochre, trim: pale, shutter: maroon, top: "curve", ground: "shops", awning: ["#3F7F7B", "#F7F3E9"], sign: "fish", start: 0.1 },
    { at: [5.2, 1.9], turn: right, wide: 6.4, deep: 5, floors: 3, bays: 3, wall: mint, trim: pale, shutter: bottle, top: "rail", ground: "shops", awning: ["#E12129", "#F7F3E9"], balcony: [1, 2], start: 0.04 },
    { at: [5.2, 8.8], turn: right, wide: 6.6, deep: 5, floors: 3, bays: 3, wall: rose, trim: pale, shutter: blue, top: "gable", ground: "arches", balcony: [2], sign: "pencil", start: 0 },
  ],
  trees: [[-4.4, -8.0, 3], [4.4, -7.9, 2.8]],
  shelter: [4.0, -1.6, right],
  lamps: [[-3.8, 3.8, 1.2], [3.8, -8.1, -1.2]],
  clouds: [[-7, 24, -34, 1.2], [8.5, 21.5, -32, 1]],
  balloon: [-6.4, 13.2, -21, 0.5],
  anchor: [-7.4, 8.4, -18.4],
  bridge: [0, -56, 0.8],
  people: [[0.7, -7.6, 2.6], [1.9, -8.0, -2.2], [-0.5, -7.9, -3]],
  shot: {
    x: [[0, 0.9], [0.3, 0.7], [0.62, 0], [1, 0]],
    y: [[0, 1.5], [0.28, 1.8], [0.62, 8.6], [1, 8.8]],
    z: [[0, 13.4], [0.3, 10.8], [0.62, 10.8], [1, 10.4]],
    lookX: [[0, -0.1], [0.3, 0.1], [0.62, 0], [1, 0]],
    lookY: [[0, 4.6], [0.28, 5.4], [0.62, 6.2], [1, 6.3]],
    lookZ: [[0, -17], [1, -17]],
    lens: [[0, 58], [0.3, 56], [0.62, 45], [1, 44]],
  },
  postcard: { eye: [0, 7.4, 9.4], look: [0, 8.4, -17], lens: 41 },
};
