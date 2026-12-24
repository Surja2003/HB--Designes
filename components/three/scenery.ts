import type * as THREE from "three";
import type { StoryScene, TierSettings } from "@/lib/story";
import type { StudioLight } from "./light-rig";
import type { Pencil } from "./pencil";
import type { Drawing } from "./drawing";
import type { StoryValues } from "./timeline";
import type { Input } from "./world";

/** What is behind the page's header, so it can choose its own colours. */
export type Tone = "dark" | "mixed" | "light" | "busy";

/** Everything a set may use, the same for each of them. */
export type Shoot = {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly light: StudioLight;
  readonly pencil: Pencil;
  readonly drawing: Drawing;
  readonly fibre: THREE.Texture;
  readonly values: StoryValues;
  readonly input: Input;
  readonly settings: TierSettings;
  /** Running on High right now. */
  readonly rich: boolean;
  readonly size: { width: number; height: number };
  /** The visitor's pointer, smoothed, as an angle. */
  readonly gaze: THREE.Vector3;
};

/**
 * One scene's set. It says everything about its own moment: camera, light,
 * pencil and things. It relies on nothing the scene before it left behind.
 */
export interface Scenery {
  readonly scene: StoryScene;
  readonly group: THREE.Group;
  /** Work that must be done before a frame, such as fitting to the screen. */
  update(shoot: Shoot, share: number): Tone;
  dispose(): void;
}
