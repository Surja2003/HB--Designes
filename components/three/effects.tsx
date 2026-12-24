"use client";

import { useThree } from "@react-three/fiber";
import { N8AOPostPass } from "n8ao/src/N8AOPostPass.js";
import {
  DepthOfFieldEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
} from "postprocessing";
import { useEffect, useState } from "react";
import { HalfFloatType, Uniform, Vector3 } from "three";
import { finish, focus } from "./focus";
import { toneCurve } from "./tone";

/**
 * Tone curve, a very light vignette and 2% film grain, in a single pass. The
 * grain changes a few times a second, like film, and also hides banding.
 */
class FinishEffect extends Effect {
  constructor() {
    super(
      "Finish",
      /* glsl */ `
      ${toneCurve}
      uniform float corners;
      uniform float speck;
      float grainAt(vec2 p) {
        return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
      }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 colour = softShoulder(inputColor.rgb);
        vec2 away = uv - 0.5;
        colour *= 1.0 - corners * smoothstep(0.18, 0.75, dot(away, away) * 1.6);
        float grain = grainAt(floor(uv * resolution) + floor(time * 14.0) * 17.0) - 0.5;
        vec3 seen = max(sqrt(max(colour, 0.0)) + grain * 0.02 * speck, 0.0);
        outputColor = vec4(seen * seen, inputColor.a);
      }`,
      { uniforms: new Map([
        ["corners", new Uniform(0.3)],
        ["speck", new Uniform(1)],
      ]) },
    );
  }

  update() {
    const corners = this.uniforms.get("corners");
    if (corners) corners.value = focus.corners;
    const speck = this.uniforms.get("speck");
    if (speck) speck.value = focus.speck;
  }
}

/**
 * The last few percent, on the High tier only. This uses the postprocessing
 * library directly. Its React wrapper loads every effect it knows, which alone
 * would put the 3D download over its limit.
 */
export default function Effects() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const ratio = useThree((state) => state.viewport.dpr);
  const [composer, setComposer] = useState<EffectComposer | null>(null);
  const [lens, setLens] = useState<{ pass: EffectPass; effect: DepthOfFieldEffect } | null>(null);

  useEffect(() => {
    const made = new EffectComposer(gl, {
      multisampling: 4,
      frameBufferType: HalfFloatType,
    });
    const shade = new N8AOPostPass(scene, camera, 4, 4);
    shade.configuration.aoRadius = 0.8;
    shade.configuration.distanceFalloff = 0.6;
    shade.configuration.intensity = 1.8;
    shade.configuration.halfRes = true;
    shade.setQualityMode("Medium");
    made.addPass(new RenderPass(scene, camera));
    made.addPass(shade);
    // A shallow lens for the close scenes. It rests, and costs nothing, in the
    // others. It needs a pass of its own because it reads its neighbours.
    const effect = new DepthOfFieldEffect(camera, {
      worldFocusDistance: 10,
      worldFocusRange: 10,
      bokehScale: 0,
      resolutionScale: 0.5,
    });
    effect.target = new Vector3();
    const pass = new EffectPass(camera, effect);
    pass.enabled = false;
    made.addPass(pass);
    made.addPass(new EffectPass(camera, new FinishEffect()));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- made here because it needs the live renderer
    setComposer(made);
    setLens({ pass, effect });
    return () => {
      setComposer(null);
      setLens(null);
      made.dispose();
    };
  }, [gl, scene, camera]);

  useEffect(() => {
    composer?.setSize(size.width, size.height);
  }, [composer, size, ratio]);

  useEffect(() => {
    if (!composer || !lens) return;
    finish.draw = (seconds) => {
      lens.pass.enabled = focus.blur > 0.02;
      lens.effect.bokehScale = focus.blur;
      lens.effect.target?.copy(focus.point);
      lens.effect.cocMaterial.worldFocusRange = focus.depth;
      composer.render(seconds);
    };
    return () => {
      finish.draw = null;
    };
  }, [composer, lens]);

  return null;
}
