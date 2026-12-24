import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Booth, between, canvasTexture, holdPencil, seeded, storyWay, type Shot } from "./booth";
import { Ribbon } from "./ribbon";
import type { Scenery, Shoot, Tone } from "./scenery";
import { toStory } from "./street/street";

const { lerp } = THREE.MathUtils;

/** The beams' colours, from the brochure's event page. */
const beamColours = ["#EC008C", "#00AEEF", "#EFC82A", "#8E0052", "#E12129"];

/** Stage front edge, and the crowd's depth in front of it. */
const stageFront = -2;
const white = new THREE.Color("#FFFFFF");
const crowdDepth = 16;

const shot: Shot = {
  // From the back of the crowd, gliding forward over their heads.
  x: [[0, 1.5], [0.5, 0.6], [1, -0.4]],
  y: [[0, 3.0], [0.3, 3.6], [0.7, 3.4], [1, 3.2]],
  z: [[0, 21], [0.5, 15], [0.85, 10], [1, 8.4]],
  lookX: [[0, 0.4], [1, -0.2]],
  lookY: [[0, 3.2], [0.5, 3.6], [1, 3.8]],
  lookZ: [[0, -6], [1, -6.5]],
  lens: [[0, 38], [1, 34]],
};

/** Diagonal bands of colour, as on the brochure's event page. */
function bands(): THREE.CanvasTexture {
  const texture = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0D0B12";
    ctx.fillRect(0, 0, w, h);
    const colours = ["#EC008C", "#8E0052", "#00AEEF", "#EFC82A", "#E12129", "#0B4E9F"];
    for (let i = 0, x = -h; x < w + h; i++, x += 92) {
      ctx.fillStyle = colours[i % colours.length] as string;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 46, h);
      ctx.lineTo(x + 46 + h, 0);
      ctx.lineTo(x + h, 0);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/**
 * One figure in the crowd, never anyone in particular: shoulders, a neck, a
 * head, and two arms that hang from the shoulder so some of them can go up.
 */
function figure(detail: number): THREE.BufferGeometry {
  const sides = detail > 0.6 ? 14 : 8;
  const outline = [
    [0.16, 0], [0.175, 0.5], [0.19, 0.72], [0.175, 0.86], [0.205, 1.02], [0.225, 1.14],
    [0.2, 1.22], [0.11, 1.28], [0.055, 1.31], [0.052, 1.39],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const trunk = new THREE.LatheGeometry(outline, sides);
  trunk.scale(1.05, 1, 0.66);
  const head = new THREE.SphereGeometry(0.115, sides, Math.max(6, sides - 4));
  head.scale(0.88, 1.16, 1);
  head.translate(0, 1.5, 0.01);
  const hair = new THREE.SphereGeometry(0.124, sides, Math.max(6, sides - 4), 0, Math.PI * 2, 0, 1.75);
  hair.scale(0.92, 1.12, 1.04);
  hair.rotateX(0.42);
  hair.translate(0, 1.515, 0.018);
  const arm = (side: number) => {
    const made = new THREE.CapsuleGeometry(0.047, 0.5, 3, Math.max(5, sides - 6));
    made.translate(side * 0.25, 0.88, 0);
    return made;
  };
  const parts = [trunk, head, hair, arm(-1), arm(1)].map((part, i) => {
    const loose = part.toNonIndexed();
    part.dispose();
    const which = new Float32Array(loose.getAttribute("position").count).fill(i < 3 ? 0 : i === 3 ? -1 : 1);
    loose.setAttribute("aArm", new THREE.BufferAttribute(which, 1));
    return loose;
  });
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}

/** Scene 6: the lights go down, the beams sweep, and a crowd sways. */
export class EventSet implements Scenery {
  readonly scene = "events";
  readonly group = new THREE.Group();
  private booth: Booth | null = null;
  private crowd!: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private wall!: THREE.MeshBasicMaterial;
  private wallTexture!: THREE.CanvasTexture;
  private readonly beams: { mesh: THREE.Mesh<THREE.ConeGeometry, THREE.ShaderMaterial>; phase: number; base: THREE.Color }[] = [];
  private wave!: Ribbon;
  private readonly crowdUniforms = {
    uTime: { value: 0 },
    uBeat: { value: 0 },
    uLight: { value: 0 },
    uPointer: { value: new THREE.Vector3(0, 0, 999) },
    uTint: { value: new THREE.Color("#EC008C") },
    uTint2: { value: new THREE.Color("#00AEEF") },
  };
  private readonly spot = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly colour = new THREE.Color();
  private readonly dark = new THREE.Color("#09080D");
  private readonly lean = storyWay(-0.4, 0.8, 0.45);
  private readonly ray = new THREE.Raycaster();
  private readonly floorPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.2);
  private readonly pointer = new THREE.Vector2();

  private build(shoot: Shoot): Booth {
    if (this.booth) return this.booth;
    const booth = new Booth(shoot.fibre);
    this.booth = booth;
    this.group.add(booth.group);
    const { detail } = shoot.settings;
    const keep = <T extends { dispose(): void }>(thing: T) => booth.keep(thing);

    const floor = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(90, 90)),
      keep(new THREE.MeshStandardMaterial({ color: "#16141B", roughness: 0.55, metalness: 0.1 })),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    floor.userData.noShadow = true;
    booth.add(floor);

    // The stage, its back wall of moving bands, and a truss above.
    const deck = new THREE.Mesh(
      keep(new THREE.BoxGeometry(16, 1.1, 6)),
      keep(new THREE.MeshStandardMaterial({ color: "#1F1C24", roughness: 0.5 })),
    );
    deck.position.set(0, 0.55, stageFront - 3);
    booth.add(deck);
    this.wallTexture = keep(bands());
    this.wall = keep(new THREE.MeshBasicMaterial({ map: this.wallTexture, toneMapped: false }));
    const wall = new THREE.Mesh(keep(new THREE.PlaneGeometry(16, 7)), this.wall);
    wall.position.set(0, 4.6, stageFront - 5.9);
    wall.userData.noShadow = true;
    wall.castShadow = false;
    booth.add(wall);
    const steel = keep(new THREE.MeshStandardMaterial({ color: "#3A3C42", roughness: 0.35, metalness: 0.8 }));
    const truss = new THREE.Mesh(keep(new THREE.BoxGeometry(17, 0.35, 0.35)), steel);
    truss.position.set(0, 8.4, stageFront - 1.5);
    booth.add(truss);
    for (const x of [-8.3, 8.3]) {
      const post = new THREE.Mesh(keep(new THREE.BoxGeometry(0.3, 8.4, 0.3)), steel);
      post.position.set(x, 4.2, stageFront - 1.5);
      booth.add(post);
    }

    // Beams, with visible haze: soft cones that add their light.
    beamColours.forEach((hex, i) => {
      const length = 11;
      const cone = new THREE.ConeGeometry(1.6, length, 24, 1, true);
      // The point at the lamp, the wide end down.
      cone.translate(0, -length / 2, 0);
      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uColour: { value: new THREE.Color(hex) }, uPower: { value: 0 } },
        vertexShader: /* glsl */ `
          varying float vDown;
          varying vec3 vNormal_;
          varying vec3 vView;
          void main() {
            vDown = -position.y / ${length.toFixed(1)};
            vec4 at = modelViewMatrix * vec4(position, 1.0);
            vView = normalize(-at.xyz);
            vNormal_ = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * at;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColour;
          uniform float uPower;
          varying float vDown;
          varying vec3 vNormal_;
          varying vec3 vView;
          void main() {
            // Brightest near the lamp and along the middle of the beam.
            float core = pow(abs(dot(normalize(vNormal_), normalize(vView))), 1.6);
            float fade = (1.0 - smoothstep(0.0, 1.0, vDown)) * smoothstep(0.0, 0.06, vDown);
            gl_FragColor = vec4(uColour * core * fade * uPower * 0.42, 1.0);
          }`,
      });
      const mesh = new THREE.Mesh(cone, material);
      mesh.position.set(-6 + i * 3, 8.2, stageFront - 1.5);
      mesh.userData.noShadow = true;
      mesh.castShadow = false;
      mesh.renderOrder = 3;
      keep(material);
      booth.group.add(mesh);
      this.beams.push({ mesh, phase: i * 1.37, base: new THREE.Color(hex) });
    });

    // The crowd: simple shapes, one draw, swaying in time.
    const rnd = seeded(61);
    const count = Math.round(320 * detail);
    const material = new THREE.ShaderMaterial({
      uniforms: this.crowdUniforms,
      vertexShader: /* glsl */ `
        uniform float uTime, uBeat;
        uniform vec3 uPointer;
        attribute float aSeed;
        attribute float aArm;
        varying vec3 vFace;
        varying vec3 vLook;
        varying float vHigh;
        varying float vSeed;
        varying vec3 vAt;
        void main() {
          vec3 p = position;
          vec4 root = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float near = exp(-pow(length(root.xz - uPointer.xy), 2.0) * 0.12) * step(uPointer.z, 10.0);
          vec3 face = normal;
          if (aArm != 0.0) {
            // About one in three has their arms in the air, more on the beat.
            float up = smoothstep(0.7, 0.78, fract(aSeed * 7.3 + aArm * 0.09) + 0.12 * uBeat + near * 0.6);
            float swing = up * (2.55 + 0.22 * sin(uTime * 4.8 + aSeed * 9.0)) + 0.1;
            float c = cos(swing * aArm), s = sin(swing * aArm);
            vec2 from = vec2(aArm * 0.215, 1.15);
            p.xy = from + mat2(c, s, -s, c) * (p.xy - from);
            face.xy = mat2(c, s, -s, c) * face.xy;
          }
          float sway = sin(uTime * 2.4 + aSeed * 6.28) * (0.08 + 0.1 * uBeat);
          p.x += sway * p.y * 0.4;
          // A little hop on the beat, and higher where the pointer is.
          p.y += max(0.0, sin(uTime * 4.8 + aSeed * 3.1)) * 0.12 * uBeat + near * 0.25 * smoothstep(0.9, 1.4, p.y);
          vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
          vFace = normalize(mat3(instanceMatrix) * face);
          vLook = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - (instanceMatrix * vec4(p, 1.0)).xyz;
          vHigh = p.y;
          vSeed = aSeed;
          vAt = (instanceMatrix * vec4(p, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uLight;
        uniform vec3 uTint, uTint2;
        varying vec3 vFace;
        varying vec3 vLook;
        varying float vHigh;
        varying float vSeed;
        varying vec3 vAt;
        void main() {
          // Dark shapes, rimmed on top by the stage, and swept by the beams.
          vec3 base = vec3(0.006, 0.006, 0.01);
          float sweep = 0.5 + 0.5 * sin(vAt.x * 0.45 + uTime * 1.3 + vAt.z * 0.12);
          vec3 tint = mix(uTint, uTint2, sweep);
          float top = smoothstep(0.7, 1.45, vHigh);
          float pass = smoothstep(0.75, 1.0, sin(vAt.x * 0.3 - uTime * 0.9 + vSeed));
          // The stage is in front of them, so its light wraps round their edges.
          vec3 n = normalize(vFace);
          float edge = pow(1.0 - abs(dot(n, normalize(vLook))), 2.2);
          float towards = clamp(-n.z * 0.7 + 0.35 + n.y * 0.35, 0.0, 1.0);
          vec3 cloth = mix(vec3(0.05), vec3(0.11, 0.09, 0.12), fract(vSeed * 13.7));
          vec3 colour = base + (cloth * (0.05 + 0.12 * max(n.y, 0.0)) + tint * (edge * towards * 1.25 + top * 0.035 * max(0.0, 0.4 + n.y) + pass * 0.1 * towards)) * uLight;
          gl_FragColor = vec4(colour, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const shape = keep(figure(detail));
    const seeds = new Float32Array(count);
    this.crowd = new THREE.InstancedMesh(shape, keep(material), count);
    const matrix = new THREE.Matrix4();
    const at = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    const size = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const row = rnd();
      at.set((rnd() - 0.5) * 15, 0, stageFront + 1.2 + row * crowdDepth);
      turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (rnd() - 0.5) * 0.6);
      const tall = 0.88 + rnd() * 0.24;
      size.set(tall, tall, tall);
      matrix.compose(at, turn, size);
      this.crowd.setMatrixAt(i, matrix);
      seeds[i] = rnd();
    }
    shape.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
    this.crowd.castShadow = false;
    this.crowd.userData.noShadow = true;
    booth.add(this.crowd);
    this.crowd.castShadow = false;

    // The line, now a sound wave above the crowd, glowing.
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      points.push(new THREE.Vector3(-7 + t * 14, 5.4 + Math.sin(t * Math.PI * 6) * 0.25, stageFront + 1.5));
    }
    this.wave = keep(new Ribbon(points, 0.09, new THREE.Vector3(0, 0, 1), shoot.fibre));
    this.wave.uniforms.uColour.value.set("#F7E9C6");
    this.wave.uniforms.uGlow.value = 1;
    booth.add(this.wave.mesh);
    return booth;
  }

  update(shoot: Shoot, share: number): Tone {
    const booth = this.build(shoot);
    const { input } = shoot;
    booth.film(shoot, shot, share, "right", 0.15, 0.22);

    // The lights go down, then the show starts.
    const show = between(share, 0.06, 0.26);
    const time = input.time;
    this.crowdUniforms.uTime.value = time;
    this.crowdUniforms.uBeat.value = between(share, 0.3, 0.5);
    this.crowdUniforms.uLight.value = show;
    this.wallTexture.offset.x = share * 1.6 + time * 0.02;
    this.wall.color.setScalar(lerp(0.15, 1, show));

    // The beams start together, as the test card's bars did, then fan out.
    this.beams.forEach(({ mesh, phase }, i) => {
      const fan = between(share, 0.14, 0.4);
      const swing = Math.sin(time * 0.6 + phase + share * 6) * 0.42 * fan;
      const spread = (i - (beamColours.length - 1) / 2) * 0.18 * fan;
      mesh.rotation.set(-0.32 + Math.sin(time * 0.4 + phase) * 0.12 * fan, 0, swing + spread);
      mesh.material.uniforms.uPower!.value = show * (0.75 + 0.25 * Math.sin(time * 1.7 + phase));
    });

    // The line becomes a sound wave, drawn across and then moving.
    const drawn = between(share, 0.3, 0.6);
    this.wave.drawn = drawn;
    this.wave.uniforms.uTime.value = time;
    this.wave.uniforms.uWave.value = 0.35 * between(share, 0.45, 0.7);
    this.wave.uniforms.uOpacity.value = 1 - between(share, 0.88, 0.96);
    // The coloured beams swing together at the end, into one white light.
    const gather = between(share, 0.82, 1);
    this.beams.forEach(({ mesh, base }) => {
      mesh.rotation.z *= 1 - gather;
      mesh.material.uniforms.uColour!.value.copy(base).lerp(white, gather * 0.5);
    });

    // The pencil leads the wave across, then rises out of the picture.
    const leads = between(share, 0.27, 0.32) * (1 - between(share, 0.6, 0.68));
    if (leads > 0) {
      this.wave.pointAt(drawn, this.spot);
      this.spot.y += (1 - leads) * 5;
      holdPencil(shoot, this.spot, this.lean, 0.38, 0.6, this.way);
    } else {
      holdPencil(shoot, null, this.lean, 0.38, 0.6);
    }

    // Raised hands where the pointer is, on the floor of the room.
    this.pointer.set(input.pointer.x, input.pointer.y);
    this.ray.setFromCamera(this.pointer, shoot.camera);
    const hit = input.pointer.inside && !input.touch ? this.ray.ray.intersectPlane(this.floorPlane, this.spot) : null;
    if (hit) this.crowdUniforms.uPointer.value.set(hit.x, -hit.y, 0);
    else this.crowdUniforms.uPointer.value.set(0, 0, 999);

    // Night: a dark room. The key light is a coloured wash from the stage.
    toStory([0, 1, stageFront + 4], this.spot);
    this.way.set(0, 0.6, 1).normalize();
    this.colour.set(beamColours[Math.floor(time * 0.5) % beamColours.length] as string).lerp(white, 0.35 + gather * 0.6);
    shoot.light.sun(this.spot, this.way, 14, lerp(0.15, 1.6, show), this.colour, 0.6);
    booth.ambient("#1C1A2A", "#120E14", 0.3);
    shoot.light.room(0, lerp(0.25, 0.12, show));
    shoot.light.backdrop(this.dark);
    shoot.light.finish(0, 20, this.spot, 0.42, 1);
    return "dark";
  }

  dispose() {
    this.booth?.dispose();
  }
}
