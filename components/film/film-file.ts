/**
 * The recorded story: pictures of the 3D, made by scripts/record-story.mjs, with
 * the few numbers needed to lay the visitor's own drawing into them.
 *
 * One file holds a length, a header in JSON, and then the pictures. They come in
 * an order that spreads them out: first a few from the whole story, then the
 * ones in between. So the story can be scrolled long before all of it is here.
 */

/** Takes a point on a flat surface to the picture, where 0 to 1 is all of it. */
export type Plane = readonly number[];

export type Sprite = {
  /** Size in pixels, and where the pencil's point and far end are in it. */
  size: [number, number];
  tip: [number, number];
  /** What one unit on the board measured when it was recorded, in pixels. */
  unit: number;
};

export type FilmHeader = {
  size: [width: number, height: number];
  /** Frames from the start of the story to its end, evenly spaced. */
  count: number;
  /** kind, number, start and length of each picture. */
  items: [kind: string, index: number, at: number, length: number][];
  tones: ("dark" | "mixed" | "light" | "busy")[];
  /** The sheet of scene 1, for as long as it can be seen. */
  sheet: { plane: Plane; reach: number; tip: [number, number]; end: [number, number] }[];
  from: [number, number];
  lineScale: number;
  /** The hoarding of scene 4, from frame `first`. In the second file. */
  board?: {
    first: number;
    width: number;
    height: number;
    planes: Plane[];
    paint: number[];
    here: number[];
    pencil: Sprite;
    card: { size: [number, number]; plane: Plane };
  };
  /** The pencil of scene 8. */
  pencil?: Sprite;
};

export class FilmFile {
  header: FilmHeader | null = null;
  private readonly blobs = new Map<string, Blob>();
  private readonly waiting = new Map<string, { resolve: (blob: Blob) => void; reject: (reason: Error) => void }[]>();
  private readonly stop = new AbortController();
  private failed: Error | null = null;

  constructor(private readonly url: string) {}

  has(kind: string, index: number) {
    return this.blobs.has(`${kind}${index}`);
  }

  blob(kind: string, index: number) {
    return this.blobs.get(`${kind}${index}`) ?? null;
  }

  /** Resolves when that one picture has arrived. */
  when(kind: string, index: number): Promise<Blob> {
    const key = `${kind}${index}`;
    const there = this.blobs.get(key);
    if (there) return Promise.resolve(there);
    if (this.failed) return Promise.reject(this.failed);
    return new Promise((resolve, reject) => {
      this.waiting.set(key, [...(this.waiting.get(key) ?? []), { resolve, reject }]);
    });
  }

  /** Reads the file as it arrives. Resolves once all of it is here. */
  async load(onHeader: (header: FilmHeader) => void): Promise<void> {
    try {
      await this.read(onHeader);
    } catch (error) {
      this.failed = error instanceof Error ? error : new Error(String(error));
      // Nobody may be left waiting for a picture that will never come.
      for (const each of this.waiting.values()) for (const { reject } of each) reject(this.failed);
      this.waiting.clear();
      throw this.failed;
    }
  }

  private async read(onHeader: (header: FilmHeader) => void): Promise<void> {
    const response = await fetch(this.url, { signal: this.stop.signal });
    if (!response.ok || !response.body) throw new Error(`${this.url}: ${response.status}`);
    const reader = response.body.getReader();
    // What has arrived and is not used yet.
    let parts: Uint8Array<ArrayBuffer>[] = [];
    let held = 0;
    const take = async (length: number): Promise<Uint8Array<ArrayBuffer>> => {
      while (held < length) {
        const { value, done } = await reader.read();
        if (done) throw new Error(`${this.url} ended early`);
        parts.push(value);
        held += value.length;
      }
      const all = new Uint8Array(length);
      let filled = 0;
      while (filled < length) {
        const part = parts[0] as Uint8Array<ArrayBuffer>;
        const used = part.subarray(0, length - filled);
        all.set(used, filled);
        filled += used.length;
        if (used.length === part.length) parts = parts.slice(1);
        else parts[0] = part.subarray(used.length);
      }
      held -= length;
      return all;
    };

    const length = new DataView((await take(4)).buffer).getUint32(0, true);
    const header = JSON.parse(new TextDecoder().decode(await take(length))) as FilmHeader;
    this.header = header;
    onHeader(header);
    for (const [kind, index, , size] of header.items) {
      const blob = new Blob([await take(size)], { type: "image/webp" });
      const key = `${kind}${index}`;
      this.blobs.set(key, blob);
      this.waiting.get(key)?.forEach(({ resolve }) => resolve(blob));
      this.waiting.delete(key);
    }
  }

  close() {
    this.stop.abort();
    this.blobs.clear();
    this.waiting.clear();
  }
}

/** Unpacks pictures ahead of the scroll, off the page's own thread. */
export class Unpacked {
  private readonly ready = new Map<string, ImageBitmap>();
  private readonly busy = new Set<string>();
  private closed = false;

  constructor(
    private readonly file: FilmFile,
    private readonly room: number,
  ) {}

  get(kind: string, index: number) {
    return this.ready.get(`${kind}${index}`) ?? null;
  }

  /** The unpacked frame nearest to the wanted one. */
  nearest(kind: string, index: number, within = 400): { index: number; picture: ImageBitmap } | null {
    for (let away = 0; away <= within; away++) {
      for (const each of away === 0 ? [index] : [index - away, index + away]) {
        const picture = this.get(kind, each);
        if (picture) return { index: each, picture };
      }
    }
    return null;
  }

  /** Asks for these, most wanted first, and lets go of the ones furthest away. */
  want(list: readonly [kind: string, index: number][], centre: number) {
    for (const [kind, index] of list) {
      if (this.busy.size >= 4) break;
      const key = `${kind}${index}`;
      const blob = this.file.blob(kind, index);
      if (!blob || this.ready.has(key) || this.busy.has(key)) continue;
      this.busy.add(key);
      createImageBitmap(blob)
        .then((picture) => {
          if (this.closed) picture.close();
          else this.ready.set(key, picture);
        })
        .catch(() => {
          // One damaged picture is passed over. Its neighbour stands in.
        })
        .finally(() => this.busy.delete(key));
    }
    if (this.ready.size <= this.room) return;
    const keys = [...this.ready.keys()].sort(
      (a, b) => Math.abs(Number(b.slice(1)) - centre) - Math.abs(Number(a.slice(1)) - centre),
    );
    for (const key of keys.slice(0, this.ready.size - this.room)) {
      this.ready.get(key)?.close();
      this.ready.delete(key);
    }
  }

  close() {
    this.closed = true;
    this.ready.forEach((picture) => picture.close());
    this.ready.clear();
  }
}
