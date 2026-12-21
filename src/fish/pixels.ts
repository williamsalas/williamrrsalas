/** A color as 0xRRGGBB. */
export type Color = number;
export type Point = [x: number, y: number];

const EMPTY = -1;

/** Reads "8f1f1a c5301f" as a list of colors, usually from dark to light. */
export function ramp(colors: string): Color[] {
  return colors.split(" ").map((color) => parseInt(color, 16));
}

export function mix(a: Color, b: Color, t: number): Color {
  let mixed = 0;
  for (const shift of [16, 8, 0]) {
    const from = (a >> shift) & 255;
    const to = (b >> shift) & 255;
    mixed |= Math.round(from + (to - from) * t) << shift;
  }
  return mixed;
}

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/** Picks from a list of tones with a light level from 0 to 1. */
export function tone(colors: Color[], light: number): Color {
  return colors[clamp(Math.floor(light * colors.length), 0, colors.length - 1)];
}

/** A grid of pixels, where each is one color or empty. Needs no canvas. */
export class Pixels {
  readonly width: number;
  readonly height: number;
  readonly data: Int32Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Int32Array(width * height).fill(EMPTY);
  }

  private inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x: number, y: number): Color {
    return this.inside(x, y) ? this.data[y * this.width + x] : EMPTY;
  }

  has(x: number, y: number): boolean {
    return this.get(x, y) !== EMPTY;
  }

  set(x: number, y: number, color: Color) {
    x = Math.round(x);
    y = Math.round(y);
    if (this.inside(x, y)) this.data[y * this.width + x] = color;
  }

  /** Mixes a color into what is already there. */
  blend(x: number, y: number, color: Color, amount: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.has(x, y)) return;
    const i = y * this.width + x;
    this.data[i] = mix(this.data[i], color, clamp(amount));
  }

  rect(x: number, y: number, w: number, h: number, color: Color) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
    }
  }

  /** Copies another grid on top of this one. */
  stamp(other: Pixels, x: number, y: number) {
    for (let j = 0; j < other.height; j++) {
      for (let i = 0; i < other.width; i++) {
        const color = other.get(i, j);
        if (color !== EMPTY) this.set(x + i, y + j, color);
      }
    }
  }

  toCanvas(): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext("2d")!;
    const image = ctx.createImageData(this.width, this.height);
    this.data.forEach((color, i) => {
      if (color === EMPTY) return;
      image.data[i * 4] = color >> 16;
      image.data[i * 4 + 1] = (color >> 8) & 255;
      image.data[i * 4 + 2] = color & 255;
      image.data[i * 4 + 3] = 255;
    });
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
}

/** Reads a grid from rows of letters. Letters not in the palette are empty. */
export function fromRows(
  rows: string[],
  palette: Record<string, Color>,
): Pixels {
  const grid = new Pixels(
    Math.max(...rows.map((row) => row.length)),
    rows.length,
  );
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (letter in palette) grid.set(x, y, palette[letter]);
    });
  });
  return grid;
}

/** The same scenery every time, whatever the screen size. */
export function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** A random number from 0 to 1 that belongs to a place. */
export function hash(x: number, y = 0, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h + Math.imul(seed | 0, 2147483629), 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth random hills, from 0 to 1, about one unit wide. */
export function noise(x: number, y = 0, seed = 0): number {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - x0, y - y0].map((f) => f * f * (3 - 2 * f));
  const top = hash(x0, y0, seed) * (1 - fx) + hash(x0 + 1, y0, seed) * fx;
  const low =
    hash(x0, y0 + 1, seed) * (1 - fx) + hash(x0 + 1, y0 + 1, seed) * fx;
  return top * (1 - fy) + low * fy;
}

/** The height of a line through the points, which run from left to right. */
export function heightAt(points: Point[], x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
  }
  return points[points.length - 1][1];
}
