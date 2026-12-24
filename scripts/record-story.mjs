/**
 * Records the landing story for devices that cannot draw it live.
 *
 *   npm run dev                                   (in another terminal)
 *   node scripts/record-story.mjs wide            draws the frames
 *   node scripts/record-story.mjs tall
 *   node scripts/record-story.mjs wide pack       puts them in public/story
 *   node scripts/record-story.mjs tall pack
 *
 * Run it again whenever a scene changes. It needs Playwright with Chromium.
 * Add "0.38-0.54" to draw one part of the story again. Frames wait in
 * .story-frames, which is not part of the repository.
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const [, , shape = "wide", what = "0-1", address = "http://localhost:3000"] = process.argv;
const plan = {
  wide: { view: [1440, 810], size: [1440, 810], ratio: 1.34, count: 361, touch: false },
  tall: { view: [390, 844], size: [585, 1266], ratio: 1.5, count: 301, touch: true },
}[shape];
if (!plan) throw new Error('Say "wide" or "tall".');
const quality = { f: 0.74, p: 0.8, b: 0.74, s: 0.9, h: 0.9, k: 0.92, l: 0.92 };

const folder = join(root, ".story-frames", shape);
mkdirSync(folder, { recursive: true });
/** Scene 4's board is empty from here, for a visitor's own drawing. */
const boardFrom = 0.445;
const boardTo = 0.54;
const at = (index) => index / (plan.count - 1);

if (what === "pack") pack();
else await record(...what.split("-").map(Number));

async function record(from, to) {
  let playwright;
  try {
    playwright = await import("playwright");
  } catch {
    playwright = createRequire(`${process.execPath}/../../lib/node_modules/`)("playwright");
  }
  const browser = await playwright.chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  const page = await browser.newPage({
    viewport: { width: plan.view[0], height: plan.view[1] },
    deviceScaleFactor: plan.ratio,
    hasTouch: plan.touch,
    isMobile: plan.touch,
  });
  page.on("pageerror", (error) => console.error(error.message));
  await page.addInitScript(() => {
    sessionStorage.setItem("hb-registered", "1");
    const real = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (call) => real((time) => window.__rest || call(time));
  });
  await page.goto(`${address}/?tier=high`);
  await page.waitForFunction(() => window.__story?.link.world && window.__story.frameStats.calls > 0, null, { timeout: 90000 });
  // The finishing touches, such as contact shading, come in a file of their own.
  await page.waitForFunction(() => window.__story.finish.draw, null, { timeout: 90000 });
  await page.evaluate(async () => {
    // The words must be where the story has them, before anything is framed.
    document.querySelector(".story").dataset.story = "on";
    await new Promise((resolve) => setTimeout(resolve, 900));
    window.__rest = true;
  });
  await page.evaluate(prepare, { ...plan, quality });
  const save = (name, address64) => writeFileSync(join(folder, name), Buffer.from(address64.split(",")[1], "base64"));

  for (let index = 0; index < plan.count; index++) {
    const progress = at(index);
    if (progress < from || progress > to) continue;
    const inBoard = progress >= boardFrom && progress <= boardTo;
    const { pictures, facts } = await page.evaluate(
      ([p, board]) => window.__shoot(p, board),
      [progress, inBoard],
    );
    for (const [kind, picture] of Object.entries(pictures)) save(`${kind}${index}.webp`, picture);
    writeFileSync(join(folder, `${index}.json`), JSON.stringify(facts));
    if (index % 20 === 0) console.log(shape, index, `of ${plan.count}`);
  }
  if (to >= 0.54) {
    const { pictures, facts } = await page.evaluate(() => window.__extras());
    for (const [kind, picture] of Object.entries(pictures)) save(`${kind}0.webp`, picture);
    writeFileSync(join(folder, "extras.json"), JSON.stringify(facts));
  }
  await browser.close();
}

/** Runs in the page. Everything is read from the running world itself. */
function prepare({ size, view, quality }) {
  const { link, input, finish, lens } = window.__story;
  const { world } = link;
  const { renderer, scene, pencil, desk } = world;
  const [w, h] = size;

  const canvas = (cw = w, ch = h) => {
    const made = document.createElement("canvas");
    made.width = cw;
    made.height = ch;
    return made.getContext("2d", { willReadFrequently: true });
  };
  /** `plain` leaves the finishing touches out, for layers that are taken apart. */
  const draw = (plain = false) => {
    renderer.setRenderTarget(null);
    // Grain would change with every picture, and swell the file.
    lens.speck = 0;
    if (plain) renderer.render(scene, world.camera);
    else finish.draw(0);
    const ctx = canvas();
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(renderer.domElement, 0, 0, w, h);
    return ctx;
  };
  const file = (ctx, kind) => ctx.canvas.toDataURL("image/webp", quality[kind]);
  const outdoor = () => world.sets.find((set) => set.scene === "outdoor");
  const end = () => world.sets.find((set) => set.scene === "end");

  /** Where a flat surface lands in the picture, 0 to 1 each way. */
  const plane = (camera, matrix) => {
    const m = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
    if (matrix) m.multiply(matrix);
    const e = m.elements;
    const row = (r) => [e[r], e[4 + r], e[12 + r]];
    const [x, y, k] = [row(0), row(1), row(3)];
    return [
      ...x.map((v, i) => (v + k[i]) / 2),
      ...y.map((v, i) => (k[i] - v) / 2),
      ...k,
    ].map((v) => Number(v.toPrecision(7)));
  };
  const spot = (vector) => {
    const p = vector.clone().project(world.camera);
    return [(p.x + 1) / 2, (1 - p.y) / 2];
  };
  const far = () => {
    const { group } = pencil;
    const box = group.position.clone().set(0, 9.5, 0);
    return spot(box.applyMatrix4(group.matrixWorld));
  };

  /** The pencil by itself, with everything else see-through. */
  const pencilOnly = (full, plate) => {
    const kept = scene.children.map((child) => child.visible);
    const back = scene.background.clone();
    scene.children.forEach((child) => {
      if (child !== pencil.group && !child.isLight && !child.isObject3D?.isLight) child.visible = child === pencil.group;
    });
    scene.children.forEach((child) => child.isLight && (child.visible = true));
    pencil.group.visible = true;
    scene.background.setRGB(0, 0, 0);
    const black = draw(true).getImageData(0, 0, w, h);
    scene.background.setRGB(1, 1, 1);
    const white = draw(true).getImageData(0, 0, w, h);
    scene.background.copy(back);
    scene.children.forEach((child, i) => (child.visible = kept[i]));
    const a = full?.getImageData(0, 0, w, h).data;
    const b = plate?.getImageData(0, 0, w, h).data;
    const out = canvas();
    const made = out.createImageData(w, h);
    const edges = [w, h, 0, 0];
    for (let i = 0; i < made.data.length; i += 4) {
      const solid = Math.min(1, Math.max(0, 1 - (white.data[i + 1] - black.data[i + 1]) / 255));
      let shade = 0;
      if (a && b && solid < 1) {
        const lit = b[i] + b[i + 1] + b[i + 2];
        shade = lit > 0 ? Math.min(1, Math.max(0, 1 - (a[i] + a[i + 1] + a[i + 2]) / lit - 0.012)) : 0;
      }
      const alpha = solid + shade * (1 - solid);
      if (alpha <= 0.004) continue;
      for (let c = 0; c < 3; c++) made.data[i + c] = black.data[i + c] / alpha;
      made.data[i + 3] = alpha * 255;
      const x = (i / 4) % w;
      const y = Math.floor(i / 4 / w);
      edges[0] = Math.min(edges[0], x);
      edges[1] = Math.min(edges[1], y);
      edges[2] = Math.max(edges[2], x + 1);
      edges[3] = Math.max(edges[3], y + 1);
    }
    out.putImageData(made, 0, 0);
    return { ctx: out, edges };
  };
  const cut = ({ ctx, edges }) => {
    const [l, t, r, b] = edges;
    const small = canvas(r - l, b - t);
    small.drawImage(ctx.canvas, -l, -t);
    return small;
  };

  const go = (progress) => {
    input.progress = progress;
    // Time runs with the scroll, so idle things keep moving in the recording.
    input.time = progress * 60;
    input.settled = true;
    input.pointer.inside = false;
    world.resize(view[0], view[1], input.words);
    world.update(input, 0);
  };
  const emptyBoard = (street) => {
    street.board.uniforms.uDone.value = 0;
    const { uShade } = street.cast.uniforms;
    const shade = uShade.value;
    uShade.value = 0;
    return () => (uShade.value = shade);
  };

  window.__shoot = (progress, inBoard) => {
    go(progress);
    const pictures = {};
    const facts = { tone: input.behindHeader };
    const reach = world.flood.uniforms.uReach.value;
    const onSheet = desk.visible && world.sheet.mesh.visible && progress < 0.165;
    if (onSheet) {
      const full = draw(true);
      const { uShade } = world.cast.uniforms;
      const shade = uShade.value;
      uShade.value = 0;
      pencil.group.visible = false;
      const plate = draw(true);
      uShade.value = shade;
      pencil.group.visible = true;
      pictures.f = file(plate, "f");
      pictures.p = file(pencilOnly(full, plate).ctx, "p");
      facts.sheet = { plane: plane(world.camera), reach, tip: spot(pencil.group.position), end: far() };
      facts.from = world.flood.uniforms.uFrom.value.toArray();
      facts.lineScale = world.lineScale;
      return { pictures, facts };
    }
    const last = end();
    if (last?.group.visible) {
      pencil.group.visible = false;
      last.line.mesh.visible = false;
    }
    pictures.f = file(draw(), "f");
    if (last?.line) last.line.mesh.visible = true;
    if (inBoard) {
      const { street } = outdoor();
      const { board } = street;
      const restore = emptyBoard(street);
      pencil.group.visible = false;
      pictures.b = file(draw(), "b");
      restore();
      const share = (progress - 0.38) / 0.16;
      const step = (x, a, b) => {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      facts.board = {
        plane: plane(world.camera, board.mesh.matrixWorld),
        paint: world.values.paint,
        here: step(share, 0.42, 0.5) * (1 - step(share, 0.792, 0.86)),
        width: street.plan.hoarding.width,
        height: street.plan.hoarding.height,
      };
    }
    return { pictures, facts };
  };

  window.__extras = async () => {
    const pictures = {};
    const facts = {};
    const sprite = (unit) => {
      const made = pencilOnly();
      const small = cut(made);
      const tip = spot(pencil.group.position);
      return {
        small,
        facts: {
          size: [small.canvas.width, small.canvas.height],
          tip: [tip[0] * w - made.edges[0], tip[1] * h - made.edges[1]],
          unit,
        },
      };
    };
    const to = (m, x, y) => {
      const k = m[6] * x + m[7] * y + m[8];
      return [((m[0] * x + m[1] * y + m[2]) / k) * w, ((m[3] * x + m[4] * y + m[5]) / k) * h];
    };
    // The painter's pencil, half way through.
    // Taken at a moment when all of it is inside the picture.
    for (let q = 0.468; q < 0.5; q += 0.002) {
      go(q);
      const [l, t, r, b] = pencilOnly().edges;
      if (l > 1 && t > 1 && r < w - 1 && b < h - 1) break;
    }
    const { street } = outdoor();
    const m = plane(world.camera, street.board.mesh.matrixWorld);
    const a = to(m, 0, 0);
    const b = to(m, 1, 0);
    const painter = sprite(Math.hypot(b[0] - a[0], b[1] - a[1]));
    pictures.h = file(painter.small, "h");
    facts.painter = painter.facts;
    // The pencil of the last words, half way along its line.
    go(0.943);
    const { line } = end();
    const origin = line.mesh.position.clone();
    const along = origin.clone();
    along.x += line.mesh.scale.x;
    const [p, q] = [spot(origin), spot(along)];
    const writer = sprite(Math.hypot((q[0] - p[0]) * w, (q[1] - p[1]) * h));
    pictures.s = file(writer.small, "s");
    facts.writer = writer.facts;
    // The picture to save, with the logo and with an empty board.
    const render = renderer.render.bind(renderer);
    for (const kind of ["l", "k"]) {
      // Reflections are drawn from inside a drawing. Only the outer one counts.
      let inside = 0;
      renderer.render = (what, camera) => {
        const card = inside === 0 && !pictures[kind] && what === scene && Math.abs(camera.aspect - 0.8) < 0.001;
        const restore = card && kind === "k" ? emptyBoard(street) : () => {};
        inside++;
        render(what, camera);
        inside--;
        restore();
        if (!card) return;
        const ctx = canvas(1080, 1350);
        ctx.drawImage(renderer.domElement, 0, 0, 1080, 1350);
        pictures[kind] = file(ctx, kind);
        facts.card = { size: [1080, 1350], plane: plane(camera, street.board.mesh.matrixWorld) };
      };
      await world.saveHoarding();
    }
    renderer.render = render;
    return { pictures, facts };
  };
}

function pack() {
  const read = (name) => readFileSync(join(folder, name));
  const facts = Array.from({ length: plan.count }, (_, i) => JSON.parse(read(`${i}.json`)));
  const extras = JSON.parse(read("extras.json"));
  // First every 32nd frame, then the ones half way between, and so on.
  const order = [];
  for (let step = 32; step >= 1; step /= 2) {
    for (let i = 0; i < plan.count; i += step) if (!order.includes(i)) order.push(i);
  }
  const write = (name, list, header) => {
    const items = [];
    const bodies = [];
    let start = 0;
    for (const [kind, index] of list) {
      const path = `${kind}${index}.webp`;
      if (!existsSync(join(folder, path))) continue;
      const body = read(path);
      items.push([kind, index, start, body.length]);
      bodies.push(body);
      start += body.length;
    }
    const text = Buffer.from(JSON.stringify({ ...header, items }));
    const length = Buffer.alloc(4);
    length.writeUInt32LE(text.length);
    mkdirSync(join(root, "public/story"), { recursive: true });
    writeFileSync(join(root, "public/story", name), Buffer.concat([length, text, ...bodies]));
    console.log(name, `${(start / 1e6).toFixed(1)} MB in ${items.length} pictures`);
  };
  const base = { size: plan.size, count: plan.count, tones: facts.map((each) => each.tone) };
  const sheet = facts.filter((each) => each.sheet).map((each) => each.sheet);
  const { from, lineScale } = facts[0];
  write(
    `${shape}.film`,
    [...order.slice(0, 1).flatMap((i) => [["f", i], ["p", i]]), ["s", 0], ...order.slice(1).flatMap((i) => [["f", i], ["p", i]])],
    { ...base, sheet, from, lineScale, pencil: extras.writer },
  );
  const first = facts.findIndex((each) => each.board);
  const boards = facts.filter((each) => each.board).map((each) => each.board);
  write(
    `${shape}-board.film`,
    [["h", 0], ["k", 0], ["l", 0], ...order.filter((i) => facts[i].board).map((i) => ["b", i])],
    {
      ...base, tones: [], sheet: [], from, lineScale,
      board: {
        first,
        width: boards[0].width,
        height: boards[0].height,
        planes: boards.map((each) => each.plane),
        paint: boards.map((each) => each.paint),
        here: boards.map((each) => each.here),
        pencil: extras.painter,
        card: extras.card,
      },
    },
  );
}
