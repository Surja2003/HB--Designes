/**
 * Stands in for a 66 KB noise picture inside n8ao (see next.config.ts). The
 * ambient occlusion only needs neighbouring pixels to differ evenly, and this
 * well-known gradient noise does that in one line: 128 by 128, four channels.
 */
const size = 128;
const noise = new Uint8Array(size * size * 4);
const fract = (value: number) => value - Math.floor(value);

for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    for (let channel = 0; channel < 4; channel++) {
      const u = x + channel * 37.3;
      const v = y + channel * 17.9;
      noise[(y * size + x) * 4 + channel] = Math.floor(
        fract(52.9829189 * fract(0.06711056 * u + 0.00583715 * v)) * 256,
      );
    }
  }
}

export default noise;
