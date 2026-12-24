import * as THREE from "three";

/**
 * The dark sheet behind the pencil. It is slate-coloured paper with ripples
 * pressed into it, spreading slowly from the centre as on the brochure cover,
 * and the four print colours glowing faintly in its quarters. Whatever the
 * visitor draws is graphite lying on its fibres.
 */
export class SlateSheet {
  readonly mesh: THREE.Mesh;
  readonly uniforms = {
    uPaper: { value: null as THREE.Texture | null },
    uStrokes: { value: null as THREE.Texture | null },
    uArea: { value: new THREE.Vector4(-1, -1, 2, 2) },
    uTime: { value: 0 },
    uRipple: { value: 1 },
    uGlow: { value: 1 },
    uInk: { value: 1 },
    uQuiet: { value: new THREE.Vector4(2, 2, 3, 3) },
    uTip: { value: new THREE.Vector3() },
    uMiddle: { value: new THREE.Vector3() },
    uEnd: { value: new THREE.Vector3() },
    uContact: { value: 1 },
  };

  constructor(paper: THREE.Texture) {
    this.uniforms.uPaper.value = paper;
    const material = new THREE.MeshStandardMaterial({
      color: "#373C42",
      roughness: 0.86,
      metalness: 0,
      dithering: true,
      envMapIntensity: 0.5,
    });

    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vSheet;\nvarying vec4 vClip;")
        .replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvSheet = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvClip = gl_Position;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
          varying vec3 vSheet;
          varying vec4 vClip;
          uniform sampler2D uPaper;
          uniform sampler2D uStrokes;
          uniform vec4 uArea;
          uniform vec4 uQuiet;
          uniform float uTime, uRipple, uGlow, uInk, uContact;
          uniform vec3 uTip, uMiddle, uEnd;

          float graphite;
          float ringLight;
          float ringSlope;
          vec2 ringAway;
          vec4 fibre;

          // Darkness under a stretch of the pencil, softer the higher it is.
          float under(vec3 a, vec3 b) {
            vec3 ab = b - a;
            float t = clamp(dot(vSheet - a, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
            vec3 p = a + ab * t;
            float high = max(p.z - 0.4, 0.0);
            float wide = 0.5 + high * 0.75;
            float d = distance(vSheet.xy, p.xy);
            return exp(-d * d / (wide * wide)) / (1.0 + high * 1.15);
          }`,
        )
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
          fibre = texture2D(uPaper, vSheet.xy * 0.21);
          float out_ = length(vSheet.xy);
          ringAway = vSheet.xy / max(out_, 0.001);
          float reach = smoothstep(0.1, 1.6, out_) * exp(-out_ * out_ / 95.0) * uRipple;
          float phase = out_ * 9.2 - uTime * 0.85;
          float wave = sin(phase);
          ringSlope = cos(phase) * reach;
          ringLight = (0.5 + 0.5 * wave) * reach;

          diffuseColor.rgb *= 1.02 + 0.44 * (fibre.a - 0.5) + 0.1 * (fibre.b - 0.5);
          diffuseColor.rgb *= 1.0 + ringLight * 0.34;

          // The four print colours, as thin ink soaked into the sheet.
          float right = smoothstep(-2.6, 2.6, vSheet.x);
          float top = smoothstep(-2.6, 2.6, vSheet.y);
          vec3 print = vec3(0.0, 0.42, 0.86) * (1.0 - right) * top
                     + vec3(0.86, 0.58, 0.02) * right * top
                     + vec3(0.84, 0.0, 0.26) * right * (1.0 - top);
          diffuseColor.rgb += print * exp(-out_ * out_ / 19.0)
            * (0.045 + 0.105 * ringLight) * uGlow;

          // Graphite: the high fibres catch it first, the dips stay bare.
          vec2 page = (vSheet.xy - uArea.xy) / uArea.zw;
          float laid = 0.0;
          if (page.x > 0.0 && page.x < 1.0 && page.y > 0.0 && page.y < 1.0) {
            laid = texture2D(uStrokes, page).r;
          }
          // Nothing drawn may run behind the headline.
          vec2 screen = vClip.xy / vClip.w;
          vec2 near = max(uQuiet.xy - screen, screen - uQuiet.zw);
          float open = smoothstep(0.0, 0.07, max(near.x, near.y));
          // Two sizes of tooth: the weave of the sheet, and its finest hairs.
          float tooth = texture2D(uPaper, vSheet.xy * 1.05 + 0.37).a * 0.62
                      + texture2D(uPaper, vSheet.yx * 2.3 + 0.11).a * 0.38;
          graphite = smoothstep(-0.05, 0.34, laid * 1.02 - (1.0 - tooth) * 1.22) * open * uInk;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.45, 0.49), graphite * (0.62 + 0.3 * laid));
          float shade = max(under(uTip, uMiddle), under(uMiddle, uEnd));
          diffuseColor.rgb *= 1.0 - 0.62 * uContact * shade;`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor - ringLight * 0.1, 0.52, graphite);",
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "#include <metalnessmap_fragment>\nmetalnessFactor = graphite * 0.3;",
        )
        .replace(
          "#include <normal_fragment_maps>",
          /* glsl */ `#include <normal_fragment_maps>
          vec2 lean = (fibre.xy - 0.502) * mix(1.5, 0.6, graphite);
          lean -= ringAway * ringSlope * 0.2;
          normal = normalize((viewMatrix * vec4(normalize(vec3(-lean, 1.0)), 0.0)).xyz);`,
        );
    };

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), material);
    this.mesh.receiveShadow = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
