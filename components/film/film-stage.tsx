"use client";

import gsap from "gsap";
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import type { DrawingControls } from "@/components/landing/landing-opening";
import { stampLogo } from "@/components/landing/stamp-logo";
import { followStory, type WordsBox } from "@/components/landing/story-scroll";
import { setHoardingSaver, setLoaded, type StoryView } from "@/components/landing/story-store";
import { followHand, type Hand as VisitorsHand } from "@/components/landing/visitors-hand";
import { drawing, type StrokePoint } from "@/components/three/drawing";
import { debugLink, frameStats } from "@/components/three/frame-stats";
import { enlarge, handAt, inTime, type Hand, type Stroke } from "@/components/three/street/replay";
import { builtScenes, builtTo, sceneRanges } from "@/lib/story";
import { FilmFile, Unpacked, type FilmHeader, type Plane, type Sprite } from "./film-file";

type Props = {
  section: RefObject<HTMLElement | null>;
  controls: RefObject<DrawingControls>;
  onReady: () => void;
  onFail: () => void;
  onDrawn: (drawn: boolean) => void;
  onView: (view: StoryView | null) => void;
};

type Point = [x: number, y: number];

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** An eased step between two moments. */
const between = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** The story recorded once, played by the scroll. The drawing on it is live. */
export default function FilmStage({ section, controls, onReady, onFail, onDrawn, onView }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // A turned phone gets the other recording.
  const tall = useSyncExternalStore(onResize, isTall, () => false);

  useEffect(() => {
    const element = section.current;
    const view = canvas.current;
    if (!element || !view) return;
    const player = new Player(element, view, tall, controls, { onReady, onFail, onDrawn, onView });
    Object.assign(controls.current, { clear: () => player.clear() });
    setHoardingSaver(() => player.saveHoarding());
    const page = controls.current;
    return () => {
      setHoardingSaver(null);
      Object.assign(page, { clear: () => {} });
      player.stop();
    };
  }, [section, controls, tall, onReady, onFail, onDrawn, onView]);

  return <canvas ref={canvas} className="film" />;
}

/** The same turning point as .film in the CSS. */
const isTall = () => window.innerWidth / window.innerHeight <= 0.9;
const onResize = (tell: () => void) => {
  window.addEventListener("resize", tell);
  return () => window.removeEventListener("resize", tell);
};

const box = () => ({
  x: 2, y: 2, z: 3, w: 3,
  set(x: number, y: number, z: number, w: number) {
    Object.assign(this, { x, y, z, w });
  },
});

class Player {
  private readonly file: FilmFile;
  private readonly boardFile: FilmFile;
  private readonly pictures: Unpacked;
  private readonly boards: Unpacked;
  private readonly sprites = new Map<string, ImageBitmap>();
  private readonly ctx: CanvasRenderingContext2D;
  private header: FilmHeader | null = null;
  private board: NonNullable<FilmHeader["board"]> | null = null;
  private boardAsked = false;

  private readonly words: WordsBox[] = builtScenes.map(() => ({ quiet: box(), top: 0, rect: box() }));
  private readonly input: VisitorsHand & { progress: number } = {
    progress: 0,
    time: 0,
    pointer: { x: 0, y: 0, movedAt: -10, inside: false, pressed: false },
    touch: window.matchMedia("(hover: none), (pointer: coarse)").matches,
    trail: [],
    words: this.words,
  };
  private readonly story: ReturnType<typeof followStory>;
  private readonly letGo: () => void;

  private shown = "";
  private tone: StoryView["tone"] = "dark";
  private ready = false;
  private stopped = false;
  private hadDrawn = false;
  private last = 0;
  private heading = 1;
  private before = 0;
  /** 1 while the page is being scrolled, 0 at rest. */
  private moving = 0;
  /** Frames that came late while scrolling. */
  private late = 0;

  // The pencil in the visitor's hand, as a shift from where it rests.
  private readonly shift = { x: 0, y: 0 };
  private mark: Point = [0, 0];
  private lastAt = 0;
  private pace = 0;
  private drewAt = -10;
  private strokes: Stroke[] = [];
  private strokesFor = "";

  constructor(
    element: HTMLElement,
    private readonly view: HTMLCanvasElement,
    private readonly tall: boolean,
    private readonly controls: RefObject<DrawingControls>,
    private readonly on: Pick<Props, "onReady" | "onFail" | "onDrawn" | "onView">,
  ) {
    const name = tall ? "tall" : "wide";
    this.file = new FilmFile(`/story/${name}.film`);
    this.boardFile = new FilmFile(`/story/${name}-board.film`);
    this.pictures = new Unpacked(this.file, this.tall ? 34 : 26);
    this.boards = new Unpacked(this.boardFile, 12);
    const ctx = view.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("No 2D canvas");
    this.ctx = ctx;
    this.story = followStory({
      element,
      picture: view,
      words: this.words,
      tone: () => this.tone,
      onView: on.onView,
      onProgress: (progress) => (this.input.progress = progress),
    });
    this.letGo = followHand(element, view, this.input, controls);
    this.file
      .load((header) => {
        this.header = header;
        [view.width, view.height] = header.size;
        setLoaded(0.6);
        this.unpackSprite(this.file, "s", header.pencil !== undefined).catch(() => {});
      })
      .catch((error) => {
        // Pictures that did arrive are still a story. None at all is not.
        if (!this.ready && !this.stopped) {
          console.error("HB Designs: the recorded story did not load.", error);
          on.onFail();
        }
      });
    gsap.ticker.add(this.frame);
    if (process.env.NODE_ENV !== "production") {
      Object.assign(window, { __film: this });
      debugLink.input = null;
    }
  }

  private async unpackSprite(file: FilmFile, kind: string, there: boolean) {
    if (!there) return;
    const picture = await createImageBitmap(await file.when(kind, 0));
    if (this.stopped) picture.close();
    else this.sprites.set(kind, picture);
  }

  /** The empty hoarding, only for someone who has drawn something to put on it. */
  private askForBoard() {
    if (this.boardAsked) return;
    this.boardAsked = true;
    this.boardFile
      .load((header) => {
        this.board = header.board ?? null;
        this.unpackSprite(this.boardFile, "h", true).catch(() => {});
      })
      // Without it the hoarding shows the logo, which is a finished picture too.
      .catch(() => {});
  }

  private readonly frame = (time: number) => {
    // It rests off screen, but not before it has taken over the page: someone
    // may have refreshed far below it.
    if (document.hidden || (this.ready && !this.story.state.onScreen)) {
      this.last = 0;
      return;
    }
    const { header, input } = this;
    const passed = this.last === 0 ? 0 : time - this.last;
    this.last = time;
    frameStats.ms += (passed * 1000 - frameStats.ms) * 0.1;
    input.time += Math.min(passed, 0.1);
    if (!header) return;

    // While the page moves, two neighbouring pictures are blended, so there is
    // something new on every frame. At rest it settles on a single sharp one.
    const exact = (input.progress / builtTo) * (header.count - 1);
    const wanted = Math.round(exact);
    const speed = Math.abs(exact - this.before);
    if (speed > 0) this.heading = exact > this.before ? 1 : -1;
    this.before = exact;
    // Blending draws twice. A computer that feels that does without it.
    if (this.ready && speed > 0 && passed > 0.021) this.late++;
    this.moving += (Math.min(1, speed * 12) - this.moving) * (1 - Math.exp(-passed * 14));
    if (this.moving < 0.01) this.moving = 0;
    this.unpack(wanted);

    const found = this.pictures.nearest("f", wanted);
    if (!found) return;
    /** From -0.5 to 0.5: how far the moment is from the nearest picture. */
    const off = found.index === wanted && this.late < 3 ? (exact - wanted) * this.moving : 0;
    const beside = off === 0 ? null : this.pictures.get("f", wanted + Math.sign(off));
    this.record(found.index);
    const layer = this.header && found.index < header.sheet.length ? this.pictures.get("p", found.index) : null;
    if (found.index < header.sheet.length && !layer) return;
    this.moveHand(found.index, Math.min(passed, 0.1));

    // Paint only when something is different from the last time.
    const share = this.endShare();
    const painted = this.boardPicture(found.index);
    const mix = beside ? off : 0;
    const { rect } = this.words[builtScenes.length - 1] as WordsBox;
    const key = [
      found.index, mix.toFixed(3), drawing.version, painted?.index, this.shift.x.toFixed(4), this.shift.y.toFixed(4),
      share.toFixed(4), share > 0 ? `${rect.x} ${rect.y}` : "",
    ].join(" ");
    if (key === this.shown) return;
    this.shown = key;
    this.paint(found.picture, found.index, layer, painted, share, beside, mix);

    const tone = header.tones[found.index] ?? "dark";
    if (tone !== this.tone) {
      this.tone = tone;
      this.story.publish();
    }
    if (!this.ready) {
      this.ready = true;
      this.on.onReady();
    }
  };

  private unpack(wanted: number) {
    const { header } = this;
    if (!header) return;
    const list: [string, number][] = [];
    const boards: [string, number][] = [];
    // The wanted one, then the way the visitor is going, then the way back.
    for (const step of [0, 1, 2, 3, -1, 4, 5, 6, -2, 7, 8, 9, 10, -3, -4]) {
      const index = wanted + step * this.heading;
      if (index < 0 || index >= header.count) continue;
      if (index < header.sheet.length) list.push(["p", index]);
      list.push(["f", index]);
      if (this.board && index >= this.board.first) boards.push(["b", index]);
    }
    if (!this.file.has("f", wanted) || !this.pictures.get("f", wanted)) {
      // Not here yet: the nearest that has arrived will do for a moment.
      for (let away = 1; away < header.count; away++) {
        const near = [wanted - away, wanted + away].find((index) => this.file.has("f", index));
        if (near === undefined) continue;
        if (near < header.sheet.length) list.unshift(["p", near]);
        list.unshift(["f", near]);
        break;
      }
      list.unshift(["f", wanted], ["p", wanted]);
    }
    this.pictures.want(list, wanted);
    if (drawing.isWorthShowing) {
      this.askForBoard();
      this.boards.want(boards, wanted);
    }
  }

  private boardPicture(index: number) {
    if (!this.board || !drawing.isWorthShowing || index < this.board.first) return null;
    const last = this.board.first + this.board.planes.length - 1;
    if (index > last || !this.sprites.has("h")) return null;
    return this.boards.nearest("b", index, 3);
  }

  // ---- The visitor's drawing

  /** The same sums as the live 3D, so both make the same line. */
  private record(index: number) {
    const { header, input } = this;
    const sheet = header?.sheet[index];
    const mayDraw = input.progress < sceneRanges.mark[1] * 0.66;
    if (header && sheet && mayDraw) {
      const back = invert(sheet.plane);
      for (const point of input.trail) {
        if (point.starts) {
          drawing.lift();
          this.pace = 0;
          this.lastAt = point.at;
        }
        const [x, y] = project(back, ...this.toPicture(point.x, point.y));
        const passed = Math.max(1, point.at - this.lastAt) / 1000;
        const moved = Math.hypot(x - this.mark[0], y - this.mark[1]);
        const pace = point.starts ? 0 : clamp(moved / passed / (30 * header.lineScale));
        this.pace += (pace - this.pace) * 0.18;
        const pressure = point.weight * lerp(1, 0.72, this.pace);
        drawing.add({ x, y, width: lerp(0.036, 0.07, pressure) * header.lineScale, pressure });
        this.mark = [x, y];
        this.lastAt = point.at;
        this.drewAt = input.time;
      }
    }
    input.trail.length = 0;
    if (!drawing.isEmpty !== this.hadDrawn) {
      this.hadDrawn = !drawing.isEmpty;
      this.on.onDrawn(this.hadDrawn);
    }
  }

  /** From -1 to 1 across the canvas's box, to 0 to 1 across the picture itself. */
  private toPicture(x: number, y: number): Point {
    const { width, height, left, top, scale } = this.fit();
    return [((x + 1) / 2 - left / width) * (width / scale), ((1 - y) / 2 - top / height) * (height / scale)].map(
      (value, axis) => value / (this.header?.size[axis] ?? 1),
    ) as Point;
  }

  /** How object-fit: cover lays the picture in its box. See .film in the CSS. */
  private fit() {
    const width = this.view.clientWidth || 1;
    const height = this.view.clientHeight || 1;
    const [w, h] = this.header?.size ?? [1, 1];
    const scale = Math.max(width / w, height / h);
    const across = this.tall ? 0.5 : 0.72;
    const down = this.tall ? 0 : 0.4;
    return { width, height, scale, left: (width - w * scale) * across, top: (height - h * scale) * down };
  }

  /** The pencil goes to the hand while it draws, and back to its place later. */
  private moveHand(index: number, passed: number) {
    const { header, input } = this;
    const sheet = header?.sheet[index];
    if (!sheet) return;
    const idle = input.time - this.drewAt;
    const holds = input.progress < sceneRanges.mark[1] * 0.66 && idle < (this.controls.current.drawing ? 30 : 4);
    let x = 0;
    let y = 0;
    if (holds) {
      const at = project(sheet.plane, ...this.mark);
      const lifted = idle > 0.6 ? 0.012 : 0;
      x = at[0] - sheet.tip[0] + lifted;
      y = at[1] - sheet.tip[1] - lifted;
    }
    const pull = 1 - Math.exp(-passed * (holds ? 22 : 5));
    this.shift.x += (x - this.shift.x) * pull;
    this.shift.y += (y - this.shift.y) * pull;
    if (!holds && Math.hypot(this.shift.x, this.shift.y) < 0.0006) this.shift.x = this.shift.y = 0;
  }

  clear() {
    drawing.clear();
  }

  // ---- Painting

  private paint(
    picture: ImageBitmap,
    index: number,
    layer: ImageBitmap | null,
    painted: { index: number; picture: ImageBitmap } | null,
    share: number,
    beside: ImageBitmap | null,
    mix: number,
  ) {
    const { ctx, header } = this;
    if (!header) return;
    const [w, h] = header.size;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (painted && this.board) {
      ctx.drawImage(painted.picture, 0, 0, w, h);
      const next = painted.index === index ? this.boards.get("b", index + Math.sign(mix)) : null;
      this.lay(next, mix);
      this.paintBoard(painted.index, next ? mix : 0);
    } else {
      ctx.drawImage(picture, 0, 0, w, h);
      this.lay(beside, mix);
    }
    if (layer) {
      const sheet = header.sheet[index];
      if (sheet) {
        // The pencil and the drawing are not blended. They are moved along.
        const next = header.sheet[index + Math.sign(mix)] ?? sheet;
        const part = Math.abs(mix);
        this.paintStrokes(toward(sheet.plane, next.plane, part), lerp(sheet.reach, next.reach, part));
        this.placePencil(sheet, layer, toward(sheet.tip, next.tip, part) as Point);
      }
    }
    if (share > 0) this.paintEnd(share);
  }

  /** The neighbouring picture, as far as the moment leans towards it. */
  private lay(next: ImageBitmap | null, mix: number) {
    if (!next || mix === 0 || !this.header) return;
    this.ctx.globalAlpha = Math.abs(mix);
    this.ctx.drawImage(next, 0, 0, ...this.header.size);
    this.ctx.globalAlpha = 1;
  }

  /** Graphite on slate paper, wherever the white has not yet covered it. */
  private paintStrokes(plane: Plane, reach: number) {
    const { ctx, header } = this;
    if (drawing.isEmpty || !header || reach > 9) return;
    const [w, h] = header.size;
    ctx.save();
    if (reach > 0) {
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      for (let i = 0; i <= 40; i++) {
        const angle = (i / 40) * Math.PI * 2;
        const [x, y] = project(plane, header.from[0] + Math.cos(angle) * reach * 1.14, header.from[1] + Math.sin(angle) * reach * 1.14);
        if (i === 0) ctx.moveTo(x * w, y * h);
        else ctx.lineTo(x * w, y * h);
      }
      ctx.clip("evenodd");
    }
    // Nothing drawn may run behind the headline.
    ctx.strokeStyle = "#8f959d";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const stroke of drawing.strokes) this.trace(stroke, plane, w, h);
    ctx.restore();
  }

  private trace(points: readonly Pick<StrokePoint, "x" | "y" | "width">[], plane: Plane, w: number, h: number) {
    const { ctx } = this;
    let from: Point | null = null;
    for (const point of points) {
      const [x, y] = project(plane, point.x, point.y);
      const [bx, by] = project(plane, point.x + point.width, point.y);
      const to: Point = [x * w, y * h];
      const wide = Math.hypot((bx - x) * w, (by - y) * h) * 1.7;
      ctx.lineWidth = Math.max(1, wide);
      ctx.beginPath();
      ctx.moveTo(...(from ?? to));
      ctx.lineTo(to[0], to[1] + 0.01);
      ctx.stroke();
      from = to;
    }
  }

  /** The recorded pencil, moved to the hand and swung clear of the header. */
  private placePencil(sheet: FilmHeader["sheet"][number], layer: ImageBitmap, rest: Point) {
    const { ctx, header } = this;
    if (!header) return;
    const [w, h] = header.size;
    if (this.shift.x === 0 && this.shift.y === 0) {
      ctx.drawImage(layer, (rest[0] - sheet.tip[0]) * w, (rest[1] - sheet.tip[1]) * h, w, h);
      return;
    }
    const tip: Point = [(rest[0] + this.shift.x) * w, (rest[1] + this.shift.y) * h];
    const body: Point = [(sheet.end[0] - sheet.tip[0]) * w, (sheet.end[1] - sheet.tip[1]) * h];
    const { top, scale } = this.fit();
    const line = (this.story.state.headerBottom + 34 - top) / scale;
    let turn = 0;
    while (turn < 2.2 && tip[1] + body[0] * Math.sin(turn) + body[1] * Math.cos(turn) < line) turn += 0.04;
    ctx.save();
    ctx.translate(...tip);
    ctx.rotate(turn);
    ctx.translate(-sheet.tip[0] * w, -sheet.tip[1] * h);
    ctx.drawImage(layer, 0, 0, w, h);
    ctx.restore();
  }

  /** The visitor's strokes going up on the hoarding, in the order they came. */
  private paintBoard(index: number, mix: number) {
    const { ctx, board, header } = this;
    const hand = this.sprites.get("h");
    if (!board || !header || !hand) return;
    const now = index - board.first;
    const next = Math.min(board.planes.length - 1, Math.max(0, now + Math.sign(mix)));
    const part = Math.abs(mix);
    const plane = toward(board.planes[now] as Plane, board.planes[next] as Plane, part);
    const paint = lerp(board.paint[now] ?? 0, board.paint[next] ?? 0, part);
    const here = lerp(board.here[now] ?? 0, board.here[next] ?? 0, part);
    this.layOut(board);
    const [w, h] = header.size;
    this.paintReplay(ctx, plane, paint, w, h);
    if (here <= 0) return;
    const at: Hand = handAt(this.strokes, clamp(paint), { x: 0, y: 0, lift: 0 });
    const x = lerp(at.x, board.width * 1.5, 1 - here);
    const y = lerp(at.y, -board.height * 0.1, 1 - here);
    const [px, py] = project(plane, x + at.lift * 0.5, y + at.lift * 0.6);
    const [qx] = project(plane, x + 1, y);
    this.placeSprite(hand, board.pencil, [px * w, py * h], (Math.abs(qx - px) * w) / board.pencil.unit, 0);
  }

  private layOut(board: NonNullable<FilmHeader["board"]>) {
    if (this.strokesFor === drawing.version) return;
    this.strokesFor = drawing.version;
    this.strokes = inTime(enlarge(drawing, board.width, board.height));
  }

  private paintReplay(ctx: CanvasRenderingContext2D, plane: Plane, moment: number, w: number, h: number) {
    ctx.save();
    // The lamps light the paint as they light the paper.
    ctx.globalCompositeOperation = "multiply";
    ctx.strokeStyle = "#2a2d32";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const { marks, from, to } of this.strokes) {
      if (moment <= from) break;
      const share = clamp((moment - from) / Math.max(1e-6, to - from)) * (marks.length - 1);
      const whole = Math.floor(share);
      const part = marks.slice(0, whole + 1);
      const a = marks[whole];
      const b = marks[whole + 1];
      if (a && b) part.push({ x: lerp(a.x, b.x, share - whole), y: lerp(a.y, b.y, share - whole), width: a.width });
      ctx.beginPath();
      part.forEach((mark, i) => {
        const [x, y] = project(plane, mark.x, mark.y);
        if (i === 0) ctx.moveTo(x * w, y * h);
        else ctx.lineTo(x * w, y * h);
      });
      const middle = part[part.length >> 1];
      if (!middle) continue;
      const [ax, ay] = project(plane, middle.x, middle.y);
      const [bx, by] = project(plane, middle.x + middle.width, middle.y);
      ctx.lineWidth = Math.hypot((bx - ax) * w, (by - ay) * h) * 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  private placeSprite(picture: ImageBitmap, sprite: Sprite, at: Point, scale: number, turn: number) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(...at);
    ctx.rotate(turn);
    ctx.scale(scale, scale);
    ctx.drawImage(picture, -sprite.tip[0], -sprite.tip[1]);
    ctx.restore();
  }

  /** How far through scene 8 we are. */
  private endShare() {
    const [from, to] = sceneRanges.end;
    return clamp((this.input.progress - from) / (to - from));
  }

  /** The pencil underlines the last words, wherever the page has put them. */
  private paintEnd(share: number) {
    const { ctx, header } = this;
    const pencil = this.sprites.get("s");
    const rect = this.words[builtScenes.length - 1]?.rect;
    if (!header?.pencil || !pencil || !rect || share < 0.12) return;
    const [w, h] = header.size;
    const place = (x: number, y: number): Point => {
      const [px, py] = this.toPicture(x, y);
      return [px * w, py * h];
    };
    const [left, line] = place(rect.x, rect.y - 0.035);
    const [right] = place(Math.min(rect.z, rect.x + 1.7), rect.y);
    const drawn = between(share, 0.25, 0.62);
    const { scale } = this.fit();
    if (drawn > 0) {
      ctx.strokeStyle = "#34383e";
      ctx.lineCap = "round";
      ctx.lineWidth = 6 / scale;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24) * drawn;
        const y = line - (Math.sin(t * Math.PI) * 0.006 + Math.sin(t * 9) * 0.002) * (right - left);
        if (i === 0) ctx.moveTo(left, y);
        else ctx.lineTo(lerp(left, right, t), y);
      }
      ctx.stroke();
    }
    const lies = between(share, 0.66, 0.86);
    const [restX, restY] = place(Math.min(this.tall ? 0.1 : 0.5, rect.z + 0.1), rect.y - (this.tall ? 0.42 : 0.3));
    const long = right - left;
    const comes = 1 - between(share, 0.12, 0.25);
    const x = lerp(lerp(left, right, drawn), restX, lies) + comes * long * 0.7;
    const y = lerp(line, restY, lies) - Math.sin(between(share, 0.62, 0.86) * Math.PI) * long * 0.16 - comes * long * 0.9;
    this.placeSprite(pencil, header.pencil, [x, y], long / header.pencil.unit, lies * 0.42);
  }

  /** The finished street with their drawing on it, or with the logo. */
  async saveHoarding(): Promise<Blob | null> {
    this.askForBoard();
    const drew = drawing.isWorthShowing;
    const picture = await createImageBitmap(await this.boardFile.when(drew ? "k" : "l", 0));
    const { board } = this;
    if (!board) return null;
    const [width, height] = board.card.size;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(picture, 0, 0, width, height);
    picture.close();
    if (drew) {
      this.layOut(board);
      this.paintReplay(ctx, board.card.plane, 1, width, height);
    }
    stampLogo(ctx, width, height);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  stop() {
    this.stopped = true;
    gsap.ticker.remove(this.frame);
    this.letGo();
    this.story.stop();
    this.file.close();
    this.boardFile.close();
    this.pictures.close();
    this.boards.close();
    this.sprites.forEach((picture) => picture.close());
  }
}

/** Part of the way from one list of numbers to another. */
function toward(a: readonly number[], b: readonly number[], part: number): number[] {
  return part === 0 ? [...a] : a.map((value, i) => lerp(value, b[i] ?? value, part));
}

function project(m: Plane, x: number, y: number): Point {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 1] = m;
  const w = g * x + h * y + i;
  return [(a * x + b * y + c) / w, (d * x + e * y + f) / w];
}

function invert(m: Plane): Plane {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 1] = m;
  return [
    e * i - f * h, c * h - b * i, b * f - c * e,
    f * g - d * i, a * i - c * g, c * d - a * f,
    d * h - e * g, b * g - a * h, a * e - b * d,
  ];
}
