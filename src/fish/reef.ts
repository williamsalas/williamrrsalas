import {
  clamp,
  hash,
  mix,
  noise,
  Pixels,
  ramp,
  seededRandom,
} from "./pixels.ts";
import type { Color } from "./pixels.ts";
import { dither } from "./underwater.ts";

/** From the surface down. */
const WATER = ramp("b9f1ff 86dfff 58caff 35b4fb 229df3 1a88e6 1777d6");
const SHAFT = "#eafcff";

/** Steps of rock that stand behind each other. */
interface Ledge {
  /** Where the rock starts in the middle, as a share of the height. */
  middle: number;
  /** How much higher it is at the sides of the screen. */
  rise: number;
  /** Thickness of the bright edge that catches the light. */
  lip: number;
  top: Color;
  face: Color;
  /** What the face fades into further down. */
  foot: Color;
  plants: number;
}

/** From the back to the front, and the last one is in front of some fish. */
const LEDGES: Ledge[] = [
  {
    middle: 0.8,
    rise: 0.42,
    lip: 3,
    top: 0x55bdfb,
    face: 0x37a7f3,
    foot: 0x2b9aec,
    plants: 0,
  },
  {
    middle: 0.86,
    rise: 0.33,
    lip: 4,
    top: 0x7bd0fd,
    face: 0x4ab0f4,
    foot: 0x3aa2ec,
    plants: 0,
  },
  {
    middle: 0.91,
    rise: 0.24,
    lip: 5,
    top: 0xa6e3ff,
    face: 0x66bff6,
    foot: 0x4aaaec,
    plants: 0.45,
  },
  {
    middle: 0.97,
    rise: 0.15,
    lip: 5,
    top: 0x8fd6fb,
    face: 0x3f96dc,
    foot: 0x2b78c2,
    plants: 0.7,
  },
];

const KELP = [
  ramp("1f7fa8 2a9fb4 46c1bd 86e0cb"),
  ramp("5a6fc4 7f86dc b09cec dcc0f6"),
];
/** How many positions the plants have while they sway. */
const SWAY_FRAMES = 6;

export interface Reef {
  back: Pixels;
  front: Pixels;
  /** The plants in each position, for the back and for the front. */
  sway: { back: Pixels; front: Pixels }[];
  /** Where each ledge starts per column, from the back to the front. */
  ledges: number[][];
}

function smooth(t: number): number {
  const at = clamp(t);
  return at * at * (3 - 2 * at);
}

/** Paints one row of blocks, and returns where the rock starts per column. */
function paintLedge(p: Pixels, ledge: Ledge, seed: number): number[] {
  const { width, height } = p;
  const center = width / 2;
  const random = seededRandom(seed * 97 + 5);
  const tops = new Array<number>(width).fill(height);
  const { lip } = ledge;
  let offset = -Math.ceil(center) - Math.round(random() * 12);
  while (offset < center) {
    const wide = 13 + Math.round(random() * 24);
    const share = Math.abs(offset + wide / 2) / center;
    const high = ledge.middle - ledge.rise * smooth(share * 1.15 - 0.15);
    const step = (hash(offset, seed, 5) - 0.5) * height * 0.13;
    const top = Math.round(height * high + step);
    const left = Math.round(center + offset);
    for (let x = left; x < left + wide; x++) {
      if (x >= 0 && x < width) tops[x] = Math.min(tops[x], top);
      for (let y = top; y < height; y++) {
        const down = y - top;
        if (down < lip) {
          // Seen a little from above, so the far edge is further to the right
          const shift = Math.round((lip - down) * 0.8);
          const back = down === 0 ? mix(ledge.top, 0xffffff, 0.25) : ledge.top;
          p.set(x + shift, y, back);
          continue;
        }
        const fade = clamp(down / (height * 0.3) + dither(x, y) * 0.35);
        let color = mix(ledge.face, ledge.foot, Math.round(fade * 4) / 4);
        if (x - left < 2) color = mix(color, ledge.top, 0.35);
        if (left + wide - x < 4) color = mix(color, ledge.foot, 0.6);
        // Cracks between layers of stone
        const crack = noise(x / 9, y / 2.2, seed + 40);
        if (crack > 0.9) color = mix(color, ledge.foot, 0.8);
        p.set(x, y, color);
      }
      // The lip hides the start of the face on its right
    }
    offset += wide;
  }
  return tops;
}

function paintPlants(
  p: Pixels,
  tops: number[],
  amount: number,
  seed: number,
  phase: number,
) {
  const { width, height } = p;
  const random = seededRandom(seed * 131 + 7);
  for (let x = 3; x < width; x += 3 + random() * 6) {
    const tall = 8 + random() ** 1.6 * Math.min(34, height * 0.14);
    const kind = random();
    const lean = random() * 2 - 1;
    // In clumps
    if (noise((x - width / 2) / 20, seed, 82) > amount) continue;
    const colors = KELP[kind > 0.8 ? 1 : 0];
    const ground = tops[clamp(Math.round(x), 0, width - 1)] + 2;
    for (let i = 0; i < tall; i++) {
      const loose = Math.min(1, i / 7) * 1.5;
      const sway = Math.sin(i * 0.3 + x + phase) * loose + lean * i * 0.12;
      const tone = Math.min(3, Math.floor((i / tall) * 4));
      p.set(x + sway, ground - i, colors[tone]);
      p.set(x + sway + 1, ground - i, colors[Math.max(0, tone - 1)]);
      if (i > 2 && i % 4 === 0) {
        const side = i % 8 ? 1 : -1;
        const at = side > 0 ? 2 : -1;
        p.set(x + sway + at, ground - i, colors[tone]);
        p.set(
          x + sway + at + side,
          ground - i - 1,
          colors[Math.min(3, tone + 1)],
        );
      }
    }
  }
}

/** Paints everything in the aquarium that isn't a fish. */
export function reef(width: number, height: number): Reef {
  const back = new Pixels(width, height);
  const front = new Pixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const wave = (noise((x - width / 2) / 30, y / 12, 71) - 0.5) * 9;
      // The bright part near the surface is just as deep on every screen
      const near = Math.min(1, (y + wave) / 70) * 3;
      const deep = clamp((y - 50) / (height - 50)) * 3.4;
      const at = Math.round(near + deep + dither(x, y) * 0.55);
      back.set(x, y, WATER[clamp(at, 0, WATER.length - 1)]);
    }
  }
  const last = LEDGES.length - 1;
  const tops = LEDGES.map((ledge, i) =>
    paintLedge(i === last ? front : back, ledge, i + 1),
  );
  const sway = Array.from({ length: SWAY_FRAMES }, (_, frame) => {
    const phase = (frame / SWAY_FRAMES) * Math.PI * 2;
    const layers = {
      back: new Pixels(width, height),
      front: new Pixels(width, height),
    };
    LEDGES.forEach(({ plants }, i) => {
      if (plants === 0) return;
      const layer = i === last ? layers.front : layers.back;
      paintPlants(layer, tops[i], plants, i + 1, phase);
    });
    return layers;
  });
  return { back, front, sway, ledges: tops };
}

/** Sunlight that slants down from the surface, and slowly comes and goes. */
export function drawShafts(ctx: CanvasRenderingContext2D, time: number) {
  const { width, height } = ctx.canvas;
  const long = Math.min(height * 0.75, 190);
  const count = Math.ceil(width / 34);
  ctx.fillStyle = SHAFT;
  for (let i = 0; i < count; i++) {
    const wide = 5 + hash(i, 1, 9) * 15;
    const start = (i + hash(i, 2, 9)) * 38;
    const glow = 0.55 + 0.45 * Math.sin(time * 0.5 + i * 2.1);
    // In a few steps, because 8-bit light doesn't fade smoothly
    const steps = 7;
    for (let step = 0; step < steps; step++) {
      ctx.globalAlpha = 0.17 * glow * (1 - step / steps);
      const from = Math.round((step / steps) * long);
      const to = Math.round(((step + 1) / steps) * long);
      for (let y = from; y < to; y++) {
        ctx.fillRect(
          Math.round(start - y * 0.42),
          y,
          Math.round(wide + y * 0.06),
          1,
        );
      }
    }
  }
  ctx.globalAlpha = 1;
}
