import type { StartingTier } from "@/lib/story";

const software = /swiftshader|llvmpipe|software|basic render/i;
const strongGraphics =
  /nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|apple m\d|apple gpu|arc\(tm\)|intel arc/i;

export type Choice = { tier: StartingTier; reason: string };

/**
 * Chooses where to start from the kind of device, its memory and a short hidden
 * test drawing. The frame rate has the last word later on. Every device gets
 * the story, as the client asked: one that cannot draw it live at 50 frames a
 * second gets the recorded one. The reason is for the debug panel and console.
 */
export function pickTier(): Choice {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const gl = canvas.getContext("webgl2", { powerPreference: "high-performance" });
  if (!gl) return { tier: "film", reason: "WebGL 2 is not available" };

  try {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(
      gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
    );
    if (software.test(name) || drawsInSoftware()) {
      return {
        tier: "film",
        reason: `the browser is not using a graphics chip (${name})`,
      };
    }

    const memory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    const cores = navigator.hardwareConcurrency || 4;
    const touch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    const small = Math.min(window.screen.width, window.screen.height) < 700;
    const cost = testDrawing(gl);
    const test = `test drawing ${cost.toFixed(0)} ms`;

    const chip = `, ${name}`;
    if (cost > 40) return { tier: "film", reason: `${test}${chip}` };
    if (memory !== undefined && memory <= 2) return { tier: "low", reason: `2 GB of memory or less${chip}` };
    if (cores <= 2) return { tier: "low", reason: `two processor cores or fewer${chip}` };
    if (touch || small) return { tier: "medium", reason: `a phone or tablet, ${test}${chip}` };
    if (cost > 14) return { tier: "medium", reason: `${test}${chip}` };
    if (!strongGraphics.test(name)) {
      return { tier: "medium", reason: `built-in graphics, ${test}${chip}` };
    }
    return { tier: "high", reason: `strong graphics, ${test}${chip}` };
  } finally {
    // One context at a time: let this go before the real one is made.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

/** Milliseconds for a heavy little shader. Slow chips take far longer. */
function testDrawing(gl: WebGL2RenderingContext): number {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("No shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(
    program,
    compile(
      gl.VERTEX_SHADER,
      `#version 300 es
      void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`,
    ),
  );
  gl.attachShader(
    program,
    compile(
      gl.FRAGMENT_SHADER,
      `#version 300 es
      precision highp float;out vec4 o;
      void main(){vec3 v=vec3(gl_FragCoord.xy*.01,1.);
      for(int i=0;i<60;i++)v=fract(sin(v.yzx*12.9+v.zxy*7.1)*43.7);o=vec4(v,1.);}`,
    ),
  );
  gl.linkProgram(program);
  gl.useProgram(program);

  const pixel = new Uint8Array(4);
  const draw = () => {
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Reading a pixel back waits for the drawing to finish.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  };
  draw();
  const start = performance.now();
  for (let i = 0; i < 6; i++) draw();
  return performance.now() - start;
}

/** Some browsers hide the chip's name, but refuse this when there is none. */
function drawsInSoftware() {
  const gl = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl === null;
}
