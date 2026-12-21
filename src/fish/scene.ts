import { RULES, MAX_STRAIN, ZONE } from "./game.ts";
import type { Game, Point } from "./game.ts";
import {
  COLLIE_BODY,
  COLLIE_HEAD,
  COLLIE_TAIL,
  COLLIE_TAIL_LOW,
  FISHERMAN,
  FISH_SPRITES,
  SANTA_HAT,
} from "./sprites.ts";
import { LOOKS } from "./seasons.ts";
import type { Look, Season } from "./seasons.ts";

/** The screen has to fit the fishing zone and the boat above it. */
const MIN_WIDTH = ZONE.width;
const MIN_HEIGHT = 196;
/** Height of the lake surface between the far shore and the cutaway. */
const LAKE = 24;
/** Width of the strip at each end of the zone where fish fade in and out. */
const MURK = 16;
/** Height of the boat's deck above the water. */
const DECK = 13;

const FISH_IMAGES = Object.fromEntries(
  Object.entries(FISH_SPRITES).map(([id, sprite]) => [
    id,
    {
      shadow: sprite.toCanvas("#141a17"),
      width: sprite.width,
      height: sprite.height,
    },
  ]),
);
const HEAD = COLLIE_HEAD.toCanvas();
const BODY = COLLIE_BODY.toCanvas();
const TAIL = COLLIE_TAIL.toCanvas();
const TAIL_LOW = COLLIE_TAIL_LOW.toCanvas();
const MAN = FISHERMAN.toCanvas();
const HAT = SANTA_HAT.toCanvas();

type Rgb = [number, number, number];

function rgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/** The same scenery every time, whatever the screen size. */
function seededRandom(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A vertical gradient in a few flat colors, dithered where they meet. */
function gradient(
  ctx: CanvasRenderingContext2D,
  y: number,
  height: number,
  colors: string[],
  dither = 0.5,
) {
  const width = ctx.canvas.width;
  if (height <= 0) return;
  const image = ctx.createImageData(width, height);
  const stops = colors.map(rgb);
  for (let j = 0; j < height; j++) {
    for (let x = 0; x < width; x++) {
      const threshold = BAYER[(j % 4) * 4 + (x % 4)] / 16 - 0.5;
      const at = (j / height) * stops.length - 0.5 + threshold * dither;
      const i = Math.min(stops.length - 1, Math.max(0, Math.round(at)));
      image.data.set([...stops[i], 255], (j * width + x) * 4);
    }
  }
  ctx.putImageData(image, 0, y);
}

type Paint = (x: number, y: number, w: number, h: number, c: string) => void;

function painter(ctx: CanvasRenderingContext2D): Paint {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
}

function line(
  paint: Paint,
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: string,
  thickness = 1,
) {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    paint(
      from.x + (to.x - from.x) * t,
      from.y + (to.y - from.y) * t,
      thickness,
      thickness,
      color,
    );
  }
}

function mountains(
  paint: Paint,
  center: number,
  width: number,
  base: number,
  look: Look["mountain"],
) {
  // Peaks as [offset from the middle of the screen, height, half width]
  const peaks: [number, number, number][] = [
    [-150, 44, 60],
    [-92, 36, 46],
    [-46, 50, 52],
    [-8, 38, 40],
    [30, 62, 60],
    [74, 42, 46],
    [118, 52, 56],
    [176, 40, 60],
    [-210, 38, 60],
    [232, 46, 60],
  ];
  const random = seededRandom(11);
  const jag = Array.from({ length: 2048 }, () => random() * 3);
  for (let x = 0; x < width; x++) {
    let height = 0;
    let peak = peaks[0];
    for (const candidate of peaks) {
      const [px, ph, pw] = candidate;
      const h = ph * (1 - Math.abs(x - center - px) / pw);
      if (h > height) {
        height = h;
        peak = candidate;
      }
    }
    const index = Math.round(x - center + 1024) & 2047;
    height = Math.round(height + jag[index >> 1]);
    if (height <= 0) continue;
    const lit = x - center > peak[0] + ((index * 7) % 5) - 2;
    paint(x, base - height, 1, height, lit ? look.lit : look.shade);
    // Snow, further down on some columns than others
    const drift = Math.sin(index * 0.9) * 3 + Math.sin(index * 0.37) * 5;
    const snow = Math.round(height - peak[1] * look.snowLine + drift);
    if (snow > 0) {
      paint(x, base - height, 1, snow, lit ? look.litSnow : look.shadeSnow);
    }
    const crack = jag[(index * 7) & 2047];
    if (crack < 0.8) {
      const color = lit ? look.litCrack : look.shadeCrack;
      paint(x, base - height * (0.25 + crack * 0.4), 1, 5, color);
    }
  }
}

function pine(
  paint: Paint,
  x: number,
  base: number,
  height: number,
  { pine: [dark, light], snow }: Look,
) {
  for (let y = 0; y < height; y++) {
    const layer = (y % 5) / 5;
    const half = Math.round((y / height) * height * 0.22 + layer * 2);
    paint(x - half, base - height + y, half * 2 + 1, 1, dark);
    if (half > 0) paint(x + 1, base - height + y, half, 1, light);
    // Snow lies on the end of each layer of branches
    if (snow && y % 5 > 2) {
      const piled = Math.ceil(half * (y % 5 === 4 ? 0.45 : 0.7));
      paint(x - half, base - height + y, piled, 1, "#c9d6e4");
      paint(x + half - piled + 1, base - height + y, piled, 1, snow);
    }
  }
  paint(x, base - 2, 1, 3, "#2f2a20");
}

function aspen(
  paint: Paint,
  x: number,
  base: number,
  height: number,
  random: () => number,
  { leaves, bark }: Look,
) {
  const colors = leaves[Math.floor(random() * leaves.length)];
  const trunk = Math.round(height * 0.45);
  paint(x, base - trunk, 2, trunk, bark[0]);
  paint(x + 1, base - trunk, 1, trunk, bark[1]);
  const radius = height * 0.27;
  // Leaves are clumps, painted from dark at the bottom to light at the top
  colors.forEach((color, tone) => {
    for (let i = 0; i < 9 - tone; i++) {
      const angle = random() * Math.PI * 2;
      const distance = random() * radius * (1 - tone * 0.18);
      const cx = x + Math.cos(angle) * distance + tone * 0.6;
      const cy =
        base -
        height * 0.62 +
        Math.sin(angle) * distance * 1.25 -
        tone * radius * 0.2;
      const r = Math.max(1, radius * (0.55 - tone * 0.1));
      for (let dy = -r; dy <= r; dy++) {
        const half = Math.round(Math.sqrt(r * r - dy * dy) + random() - 0.5);
        if (half > 0) paint(cx - half, cy + dy, half * 2, 1, color);
      }
    }
  });
  // Single leaves break up the round clumps
  for (let i = 0; i < radius * radius * 1.5; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * radius * 1.5;
    const dy = Math.sin(angle) * distance * 1.1;
    const light = dy < 0 ? 1.6 : 0;
    paint(
      x + Math.cos(angle) * distance,
      base - height * 0.64 + dy,
      random() < 0.4 ? 2 : 1,
      1,
      colors[Math.min(3, Math.floor(random() * 2.4 + light))],
    );
  }
}

/** A tree in winter, with snow along the top of its branches. */
function bareTree(
  paint: Paint,
  x: number,
  base: number,
  height: number,
  random: () => number,
  { bark, snow }: Look,
) {
  function branch(fromX: number, fromY: number, angle: number, length: number) {
    const steps = Math.round(length);
    let toX = fromX;
    let toY = fromY;
    for (let i = 0; i < steps; i++) {
      toX += Math.cos(angle);
      toY += Math.sin(angle);
      paint(toX, toY, 1, 1, bark[1]);
      // Only the thicker branches hold snow
      if (snow && length > 4) paint(toX, toY - 1, 1, 1, snow);
    }
    if (length < 3.6) return;
    for (const side of [-1, 1]) {
      const turn = side * (0.3 + random() * 0.45);
      branch(toX, toY, angle + turn, length * (0.6 + random() * 0.18));
    }
  }
  const trunk = Math.round(height * 0.38);
  paint(x, base - trunk, 2, trunk, bark[0]);
  paint(x + 1, base - trunk, 1, trunk, bark[1]);
  branch(x, base - trunk, -Math.PI / 2 - 0.3, height * 0.22);
  branch(x + 1, base - trunk, -Math.PI / 2 + 0.3, height * 0.24);
}

/** How high the shore is at this distance from the middle of the screen. */
function shoreHeight(offset: number): number {
  const distance = Math.abs(offset);
  return 3 + Math.min(26, Math.max(0, distance - 30) * 0.22);
}

function shore(
  paint: Paint,
  center: number,
  width: number,
  base: number,
  look: Look,
) {
  // Hills in the haze
  for (let x = 0; x < width; x++) {
    const offset = x - center;
    const hill =
      10 + Math.sin(offset * 0.05) * 3 + Math.sin(offset * 0.13 + 2) * 2;
    const h = Math.round(hill + shoreHeight(offset) * 0.6);
    paint(x, base - h, 1, h, look.hills[0]);
    paint(x, base - Math.round(h * 0.55), 1, h, look.hills[1]);
  }

  // Trees get taller towards the sides, which leaves the mountains visible
  const random = seededRandom(5);
  const trees: { offset: number; back: number; seed: number }[] = [];
  for (let offset = -420; offset <= 420; offset += 5) {
    trees.push({ offset, back: random(), seed: random() });
  }
  trees.sort((a, b) => b.back - a.back);
  for (const { offset, back, seed } of trees) {
    const x = Math.round(center + offset + (seed - 0.5) * 6);
    const distance = Math.abs(offset);
    const size = Math.min(1, 0.22 + Math.max(0, distance - 26) / 95);
    if (x < -30 || x > width + 30) continue;
    const ground = base - 5 - Math.round(shoreHeight(offset) * back * 0.7);
    const treeRandom = seededRandom(Math.floor(seed * 1e6) + 1);
    if (seed < 0.3) {
      pine(paint, x, ground, Math.round(20 + 34 * size), look);
    } else {
      const tree = look.leaves.length > 0 ? aspen : bareTree;
      tree(paint, x, ground, Math.round(10 + 38 * size), treeRandom, look);
    }
  }

  meadow(paint, center, width, base, look);
}

/** The grass between the trees and the lake. */
function meadow(
  paint: Paint,
  center: number,
  width: number,
  base: number,
  { grass: [light, middle, dark], flowers }: Look,
) {
  const random = seededRandom(23);
  for (let offset = -440; offset < 440; offset++) {
    const x = Math.round(center + offset);
    const roll = random();
    const tuft = random();
    if (x < 0 || x >= width) continue;
    const swell =
      Math.sin(offset * 0.045 + 1) * 1.6 + Math.sin(offset * 0.12) * 1.1;
    const top = Math.round(8 + swell + Math.min(5, Math.abs(offset) / 36));
    // Shade under the trees, then grass that gets darker towards the water
    paint(x, base - top - 1, 1, 2, dark);
    paint(x, base - top + 1, 1, top, middle);
    paint(x, base - 2 - (roll < 0.5 ? 1 : 0), 1, 4, dark);
    // Sunny patches, wider than they are high
    if (Math.sin(offset * 0.16 + 2) + roll > 0.9) {
      paint(x, base - top + 2 + Math.round(tuft * 2), 2, 1, light);
    }
    // Single blades catch the light, or stick out over the edge
    if (tuft < 0.3)
      paint(x, base - top - 1 - (tuft < 0.1 ? 1 : 0), 1, 2, middle);
    if (roll > 0.72) paint(x, base - 2 - Math.round(tuft * 4), 1, 2, light);
    if (flowers.length > 0 && roll < 0.13) {
      const color = flowers[Math.floor(tuft * flowers.length)];
      paint(x, base - 3 - Math.round(roll * 38), 1, 1, color);
    }
  }
}

/** How far the bank reaches into the lake here. */
function bankEdge(offset: number): number {
  return Math.round(
    1.6 + Math.sin(offset * 0.06) * 1.2 + Math.sin(offset * 0.19 + 2) * 0.9,
  );
}

/**
 * Where the bank meets the lake. Painted after the reflection, because it lies
 * on top of it.
 */
function waterside(
  ctx: CanvasRenderingContext2D,
  center: number,
  width: number,
  base: number,
  look: Look,
) {
  const paint = painter(ctx);
  const random = seededRandom(61);
  for (let x = 0; x < width; x++) {
    const edge = bankEdge(x - center);
    paint(x, base - 1, 1, edge + 1, look.grass[2]);
    paint(x, base + edge, 1, 1, look.mud);
    // The bank's shadow on the water
    ctx.globalAlpha = 0.4;
    paint(x, base + edge + 1, 1, 2, look.mud);
    ctx.globalAlpha = 1;
  }

  // Stones, and reeds in clumps with open shore between them
  let offset = -440;
  while (offset < 440) {
    offset += 3 + random() * 17;
    const size = 4 + Math.floor(random() * 13);
    const isStone = random() < 0.22;
    const start = Math.round(center + offset);
    if (isStone) {
      const wide = 3 + (size % 4);
      const y = base + bankEdge(offset) - 1;
      paint(start, y, wide, 3, look.stones[0]);
      paint(start, y - 1, wide - 1, 3, look.stones[1]);
      paint(start + 1, y - 1, wide - 2, 1, look.snow ?? look.stones[2]);
      offset += wide;
      continue;
    }
    // Keep the view of the cabin and its dock clear
    if (offset + size > 60 && offset < 84) {
      offset = 84;
      continue;
    }
    const tallest = 6 + random() * 4 + Math.min(6, Math.abs(offset) / 26);
    for (let i = 0; i < size; i++) {
      const x = start + i;
      const roll = random();
      // Tallest in the middle of a clump
      const middle = 1 - Math.abs((i + 0.5) / size - 0.5) * 1.3;
      const h = Math.round(tallest * middle * (0.65 + roll * 0.5));
      if (h < 2 || random() < 0.38) continue;
      const foot = base + bankEdge(offset + i) + (roll < 0.5 ? 1 : 0);
      const lean = roll < 0.3 ? -1 : roll > 0.75 ? 1 : 0;
      const color = look.reeds[Math.floor(random() * 3)];
      const bent = Math.round(h * 0.4);
      paint(x, foot - h + bent, 1, h - bent, color);
      paint(x + lean, foot - h, 1, bent, color);
      if (look.snow) paint(x + lean, foot - h, 1, 1, look.snow);
      else if (h > 6 && i % 4 === 1) {
        paint(x + lean, foot - h - 1, 1, 3, "#5a3a24");
      }
      ctx.globalAlpha = 0.3;
      paint(x, foot, 1, Math.round(h * 0.5), color);
      ctx.globalAlpha = 1;
    }
    offset += size;
  }
}

/** A few planks that lead from the cabin into the lake. */
function dock(paint: Paint, x: number, base: number, snow: string | null) {
  paint(x + 1, base + 7, 1, 4, "#2f1f18");
  paint(x + 6, base + 7, 1, 4, "#2f1f18");
  for (let y = 0; y < 8; y++) {
    const wide = y > 3 ? 8 : 7;
    paint(x, base + y, wide, 1, y % 2 ? "#6b4a30" : "#94683f");
    if (snow && y % 4 < 2) paint(x + 1 + (y % 3), base + y, wide - 4, 1, snow);
  }
  paint(x, base + 8, 8, 1, "#40291f");
}

function cabin(
  paint: Paint,
  x: number,
  base: number,
  { snow, grass, mud }: Look,
) {
  paint(x + 15, base - 18, 3, 7, "#4a3226");
  paint(x + 2, base - 9, 18, 9, "#6b4529");
  for (let y = 0; y < 9; y += 3) paint(x + 2, base - 9 + y, 18, 1, "#563620");
  for (let i = 0; i < 6; i++) {
    paint(x + 5 - i, base - 15 + i, 12 + i * 2, 1, i ? "#40291f" : "#5a3a29");
    if (snow && i < 4) paint(x + 5 - i, base - 16 + i, 12 + i * 2, 1, snow);
  }
  if (snow) paint(x + 15, base - 19, 3, 1, snow);
  paint(x + 5, base - 7, 4, 4, "#ffd873");
  paint(x + 7, base - 7, 1, 4, "#8a5a2a");
  paint(x + 13, base - 7, 4, 7, "#3a241a");
  // Its shade, and grass that grows up against the wall
  paint(x + 1, base, 21, 1, grass[2]);
  for (let i = 0; i < 19; i++) {
    const tall = [2, 1, 0, 1, 3, 1, 0, 2, 1, 0][(i * 7) % 10];
    if (i < 10 || i > 15) {
      paint(x + 2 + i, base - tall, 1, tall + 1, grass[i % 3 ? 1 : 0]);
    }
  }
  // A path from the door to the dock
  paint(x + 13, base, 4, 1, mud);
  paint(x + 12, base + 1, 5, 2, mud);
  paint(x + 13, base + 1, 2, 1, grass[0]);
}

export interface View {
  width: number;
  height: number;
  /** The row where the water starts. */
  water: number;
  center: number;
}

/**
 * Picks how many screen pixels one art pixel takes, so the whole fishing zone
 * always fits.
 */
export function pickScale(deviceWidth: number, deviceHeight: number): number {
  return Math.max(
    1,
    Math.floor(Math.min(deviceWidth / MIN_WIDTH, deviceHeight / MIN_HEIGHT)),
  );
}

export function layout(width: number, height: number): View {
  return {
    width,
    height,
    water: Math.min(Math.round(height * 0.5), height - ZONE.depth - 4),
    center: Math.round(width / 2),
  };
}

function underwater(
  ctx: CanvasRenderingContext2D,
  { width, height, water, center }: View,
  look: Look,
) {
  const paint = painter(ctx);
  const depth = height - water;
  gradient(ctx, water, depth, look.water, 0.9);

  // Light falling in at an angle
  const shafts: [number, number][] = [
    [-120, 22],
    [-64, 14],
    [-14, 30],
    [58, 16],
    [104, 26],
  ];
  for (const [offset, size] of shafts) {
    for (let y = 0; y < Math.min(depth, 96); y++) {
      ctx.globalAlpha = 0.13 * (1 - y / 96);
      paint(center + offset + y * 0.45, water + y, size, 1, look.sunbeam);
    }
  }
  ctx.globalAlpha = 1;

  // The lake bed, below everything a line can reach
  const random = seededRandom(31);
  const floor = Math.max(water + ZONE.depth + 2, height - 26);
  const grounds: number[] = [];
  for (let x = 0; x < width; x++) {
    const offset = x - center;
    const wave =
      Math.sin(offset * 0.07) * 3 +
      Math.sin(offset * 0.19) * 1.5 +
      Math.sin(offset * 0.031 + 1) * 4;
    // The bank closes in on both sides of the fishing zone, in rough steps
    const rise = Math.max(0, Math.abs(offset) - ZONE.width / 2 + 4);
    const bank = (1 - Math.exp(-rise / 62)) * (floor - water - 12);
    const ledge = Math.round((bank + wave) / 5) * 5;
    const rough = rise > 0 ? ledge * 0.6 + (bank + wave) * 0.4 : wave;
    grounds.push(Math.max(water + 9, Math.round(floor - rough)));
  }
  grounds.forEach((top, x) => {
    if (top >= height) return;
    // Layers follow the shape of the ground and get darker
    const depths = [0, 2, 9, 24, 46];
    look.ground.forEach((color, i) => {
      const from = top + depths[i] + (i > 1 ? Math.round(random() * 2) : 0);
      if (from < height) paint(x, from, 1, height - from, color);
    });
  });
  for (let x = 0; x < width; x++) {
    const top = grounds[x];
    if (top >= height) continue;
    // Stones, in the ground and lying on it
    if (random() < 0.09) {
      const size = 2 + Math.floor(random() * 5);
      const y = top - 1 + random() ** 2 * 44;
      paint(x, y, size + 2, size, look.stones[0]);
      paint(x + 1, y - 1, size, size, look.stones[1]);
      paint(x + 1, y - 1, size, 1, look.stones[2]);
    }
    // Weeds
    if (random() < 0.2) {
      const tall = 5 + random() * 14;
      const lean = random() * 2 - 1;
      for (let i = 0; i < tall; i++) {
        const sway = Math.round(Math.sin(i * 0.5 + x) * 0.8 + lean * i * 0.12);
        if (top - i > water + 3) {
          paint(x + sway, top - i, 1, 1, look.weeds[i > tall * 0.6 ? 0 : 1]);
        }
      }
    }
  }
}

/** Paints everything that never moves. */
function backdrop(view: View, look: Look): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = view.width;
  canvas.height = view.height;
  const ctx = canvas.getContext("2d")!;
  const paint = painter(ctx);
  const { width, water, center } = view;
  const horizon = water - LAKE;

  gradient(ctx, 0, horizon, look.sky);

  // Thin clouds that catch the last light
  const random = seededRandom(42);
  for (let i = 0; i < 16; i++) {
    const x = center + (random() - 0.5) * 460;
    const y = horizon - 48 - random() * Math.max(20, horizon - 60);
    const size = 20 + random() * 44;
    for (let row = 0; row < 3; row++) {
      const inset = Math.abs(row - 1) * (4 + random() * 9);
      ctx.globalAlpha = 0.4;
      paint(x + inset, y + row, Math.round(size - inset * 2), 1, look.cloud);
    }
  }
  ctx.globalAlpha = 1;

  mountains(paint, center, width, horizon - 4, look.mountain);
  // Haze in front of the mountains
  for (let y = 0; y < 30; y++) {
    ctx.globalAlpha = (y / 30) * 0.55;
    paint(0, horizon - 34 + y, width, 1, look.haze);
  }
  ctx.globalAlpha = 1;
  shore(paint, center, width, horizon, look);
  cabin(paint, center + 62, horizon - 6, look);

  // The lake mirrors the shore
  for (let y = 0; y < LAKE; y++) {
    const from = Math.max(0, horizon - 2 - y * 2);
    const shift = Math.round(Math.sin(y * 1.7) * (1 + y * 0.12));
    ctx.drawImage(canvas, 0, from, width, 1, shift, horizon + y, width, 1);
    ctx.globalAlpha = 0.34 + y * 0.008;
    paint(0, horizon + y, width, 1, look.lake);
    ctx.globalAlpha = 1;
  }
  if (look.snow) {
    // Ice reaches out from the shore
    for (let x = 0; x < width; x++) {
      const offset = x - center;
      const reach = Math.round(
        3 + Math.sin(offset * 0.09) * 2 + Math.sin(offset * 0.23 + 1) * 1.5,
      );
      if (reach <= 0) continue;
      const edge = horizon + bankEdge(offset) + 1;
      paint(x, edge, 1, reach, "#dce8f0");
      paint(x, edge + reach, 1, 1, "#9fb8c8");
    }
  }
  waterside(ctx, center, width, horizon, look);
  dock(paint, center + 73, horizon - 3, look.snow);
  underwater(ctx, view, look);
  return canvas;
}

interface Rod {
  lean: number;
  bend: number;
  hand: { x: number; y: number };
  tip: { x: number; y: number };
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  gravity: number;
}

export class Scene {
  view: View;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private background: HTMLCanvasElement;
  private particles: Particle[] = [];
  private drifting: { x: number; y: number; seed: number }[] = [];
  private season: Season;
  private time = 0;
  private happy = 0;
  private still: boolean;

  /** With `still` set, only the fish and the line move. */
  constructor(canvas: HTMLCanvasElement, still: boolean, season: Season) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.still = still;
    this.season = season;
    this.view = layout(1, 1);
    this.background = canvas;
    this.resize();
  }

  resize() {
    const ratio = window.devicePixelRatio || 1;
    const cssWidth = this.canvas.clientWidth || window.innerWidth;
    const cssHeight = this.canvas.clientHeight || window.innerHeight;
    const scale = pickScale(cssWidth * ratio, cssHeight * ratio);
    const width = Math.max(1, Math.round((cssWidth * ratio) / scale));
    const height = Math.max(1, Math.round((cssHeight * ratio) / scale));
    this.canvas.width = width;
    this.canvas.height = height;
    this.view = layout(width, height);
    this.paintSeason();
  }

  setSeason(season: Season) {
    this.season = season;
    this.paintSeason();
  }

  private get look(): Look {
    return LOOKS[this.season];
  }

  private paintSeason() {
    this.background = backdrop(this.view, this.look);
    // Wide screens need more to look just as full
    const { amount } = this.look.weather;
    const count = Math.round((amount * Math.max(200, this.view.width)) / 200);
    this.drifting = Array.from({ length: count }, (_, seed) => ({
      x: Math.random(),
      y: Math.random(),
      seed,
    }));
  }

  /** Turns a position on the page into art pixels. */
  toArt(clientX: number, clientY: number): { x: number; y: number } {
    const box = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - box.left) / box.width) * this.view.width,
      y: ((clientY - box.top) / box.height) * this.view.height,
    };
  }

  /** The spot in the fishing zone, or null above the water. */
  toWater({ x, y }: { x: number; y: number }): Point | null {
    if (y < this.view.water) return null;
    return { x: x - this.view.center, depth: y - this.view.water };
  }

  isDog({ x, y }: { x: number; y: number }): boolean {
    const dx = x - this.view.center;
    const dy = y - this.view.water;
    return dx > -50 && dx < -14 && dy > -36 && dy < -8;
  }

  /** The collie wags for a moment. */
  cheer(seconds: number) {
    this.happy = Math.max(this.happy, seconds);
  }

  splash(x: number) {
    if (this.still) return;
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: this.view.center + x,
        y: this.view.water,
        vx: (Math.random() - 0.5) * 40,
        vy: -20 - Math.random() * 35,
        life: 0.6,
        color: this.look.surface[i % 2],
        gravity: 140,
      });
    }
  }

  draw(game: Game, dt: number, aim: Point | null) {
    if (!this.still) this.time += dt;
    this.happy = Math.max(0, this.happy - dt);
    const { ctx, view, time } = this;
    const paint = painter(ctx);
    ctx.drawImage(this.background, 0, 0);
    this.drawGlints(paint);

    const { phase } = game;
    const pulling = phase.name === "reeling" && phase.pull > 0;
    const bob = Math.round(Math.sin(time * 1.3) * 0.9);
    this.drawFish(game);
    const rod = this.rod(game, bob, pulling);
    this.drawLine(paint, game, rod.tip, pulling);
    this.drawBoat(paint, game, bob, rod);
    this.drawSurface(paint);
    if (phase.name === "bite") this.drawBite(paint, game.hook.x);
    if (aim && (phase.name === "idle" || phase.name === "waiting")) {
      this.drawAim(paint, aim);
    }
    this.drawParticles(paint, dt);
    this.drawWeather(paint, dt);
    if (phase.name === "reeling") {
      this.drawMeter(paint, phase, view.water - 52 + bob);
    }
  }

  private drawGlints(paint: Paint) {
    const { width, water } = this.view;
    for (let i = 0; i < width / 9; i++) {
      const phase = Math.sin(this.time * 0.9 + i * 2.4);
      if (phase < 0.1) continue;
      const x = (i * 47 + 13) % width;
      const y = water - LAKE + 4 + ((i * 29) % (LAKE - 6));
      paint(x, y, Math.round(2 + phase * 5), 1, this.look.glint);
    }
  }

  private drawSurface(paint: Paint) {
    const { width, water } = this.view;
    for (let x = 0; x < width; x += 6) {
      const wave = Math.sin(x * 0.11 + this.time * 1.6);
      const y = water + (wave > 0.35 ? -1 : wave < -0.5 ? 1 : 0);
      paint(x, y, 6, 1, this.look.surface[0]);
      paint(x, y + 1, 6, 1, this.look.surface[1]);
    }
  }

  private drawFish(game: Game) {
    const { ctx, view, time } = this;
    const { phase } = game;
    const busy = "fish" in phase ? phase.fish : null;
    for (const fish of game.fish) {
      const image = FISH_IMAGES[fish.species.id];
      // Fish fade in and out of the murk at the edges of the zone
      const edge = ZONE.width / 2 - Math.abs(fish.x);
      const hooked = fish === busy && phase.name === "reeling";
      ctx.globalAlpha = hooked
        ? 0.9
        : 0.72 * Math.min(1, Math.max(0, edge / MURK));
      const shake =
        hooked && phase.name === "reeling" && phase.pull > 0
          ? Math.round(Math.sin(performance.now() / 30))
          : 0;
      ctx.save();
      ctx.translate(
        Math.round(view.center + fish.x + shake),
        Math.round(view.water + fish.depth),
      );
      if (fish.direction === 1) ctx.scale(-1, 1);
      if (hooked) {
        // Hangs from the hook by its mouth
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(image.shadow, 0, -Math.round(image.height / 2));
      } else {
        // The mouth is at the fish's position when it reaches the hook
        const nose = fish === busy ? 0 : -Math.round(image.width / 2);
        const wiggle = Math.round(Math.sin(time * 5 + fish.key) * 0.6);
        const half = Math.round(image.width * 0.6);
        const top = -Math.round(image.height / 2);
        ctx.drawImage(
          image.shadow,
          0,
          0,
          half,
          image.height,
          nose,
          top,
          half,
          image.height,
        );
        ctx.drawImage(
          image.shadow,
          half,
          0,
          image.width - half,
          image.height,
          nose + half,
          top + wiggle,
          image.width - half,
          image.height,
        );
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /** Where the rod is held, where it ends, and how far it bends. */
  private rod(game: Game, bob: number, pulling: boolean): Rod {
    const { phase } = game;
    const { center, water } = this.view;
    const deck = water - DECK + bob;
    const lean = pulling ? -1 : 0;
    let bend = 0;
    if (phase.name === "bite") bend = 5;
    if (phase.name === "reeling") bend = pulling ? 13 : 7;
    const swing =
      phase.name === "casting" && phase.time < 0.35
        ? Math.sin((phase.time / 0.35) * Math.PI) * 26
        : 0;
    return {
      lean,
      bend,
      hand: { x: center + 7 + lean, y: deck - 3 },
      tip: { x: center + 46 - swing, y: deck - 38 + bend - swing * 0.2 },
    };
  }

  private drawBoat(paint: Paint, game: Game, bob: number, rod: Rod) {
    const { ctx, view, time } = this;
    const { phase } = game;
    const cx = view.center;
    const deck = view.water - DECK + bob;

    // Reflection in the lake
    ctx.globalAlpha = 0.35;
    paint(cx - 44, view.water - 2, 88, 2, "#2a1d1a");
    ctx.globalAlpha = 1;

    // The collie
    const alert = phase.name === "bite" || phase.name === "reeling";
    const wagging = this.happy > 0;
    const wag = wagging ? Math.floor(performance.now() / 120) % 2 === 0 : false;
    const lift = alert ? 1 : 0;
    ctx.drawImage(wag ? TAIL : TAIL_LOW, cx - 20, deck - 6);
    ctx.drawImage(BODY, cx - 43, deck - 9);
    const breath = Math.sin(time * 2) > 0.4 && !alert ? 1 : 0;
    const headTop = deck - 20 - lift + breath;
    ctx.drawImage(HEAD, cx - 46, headTop);
    if (this.season === "winter") ctx.drawImage(HAT, cx - 39, headTop - 5);

    // The fisherman sits at the exact center of the screen
    ctx.drawImage(MAN, cx - 8 + rod.lean, deck - 19);

    // Hull, higher at the bow
    const left = cx - 46;
    const right = cx + 40;
    for (let x = left; x <= right; x++) {
      const t = (x - left) / (right - left);
      const top = deck + Math.round(3 - 6 * (1 - t) ** 3);
      const curve = t < 0.16 ? (1 - t / 0.16) ** 2 * 10 : 0;
      const bottom = Math.round(view.water + 2 + bob - curve);
      paint(x, top, 1, bottom - top, "#7a4a28");
      paint(x, top, 1, 1, "#d9a05a");
      paint(x, top + 1, 1, 1, "#a86c38");
      paint(x, top + 5, 1, 1, "#5c361e");
      paint(x, top + 9, 1, 1, "#5c361e");
      paint(x, bottom - 2, 1, 2, "#40261a");
    }
    // Motor
    paint(right + 1, deck - 4, 9, 7, "#6b6a5e");
    paint(right + 1, deck - 4, 9, 2, "#918d7a");
    paint(right + 2, deck + 1, 7, 1, "#b0552e");
    paint(right + 4, deck + 3, 3, 14, "#45443c");
    paint(right + 2, deck + 16, 7, 2, "#38372f");

    // The rod bends towards the fish
    const { hand, tip, bend } = rod;
    let previous = hand;
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      const next = {
        x: hand.x + (tip.x - hand.x) * t,
        y: hand.y + (tip.y - hand.y) * t - Math.sin(t * Math.PI) * bend * 0.6,
      };
      line(
        paint,
        previous,
        next,
        t < 0.35 ? "#3a241a" : "#2f1d14",
        t < 0.6 ? 2 : 1,
      );
      previous = next;
    }
    paint(hand.x - 1, hand.y - 1, 3, 3, "#c9b27c");
  }

  private drawLine(
    paint: Paint,
    game: Game,
    tip: { x: number; y: number },
    pulling: boolean,
  ) {
    const { center, water } = this.view;
    const { phase, target, hook } = game;
    const color = pulling ? "#e2452f" : "#fdf3d8";
    if (phase.name === "idle") {
      line(paint, tip, { x: tip.x, y: tip.y + 14 }, color);
      paint(tip.x, tip.y + 14, 2, 2, "#c93f2a");
      return;
    }
    if (phase.name === "casting") {
      const t = Math.min(1, Math.max(0, (phase.time - 0.25) / 0.45));
      const end = {
        x: tip.x + (center + target.x - tip.x) * t,
        y: tip.y + (water - tip.y) * t * t - Math.sin(t * Math.PI) * 18,
      };
      line(paint, tip, end, color);
      paint(end.x, end.y, 2, 2, "#c93f2a");
      return;
    }
    const surface = { x: center + hook.x, y: water };
    line(paint, tip, surface, color);
    const end = { x: center + hook.x, y: water + hook.depth };
    line(paint, surface, end, pulling ? color : "#d8cfa4");
    if (phase.name !== "reeling") {
      const dip = phase.name === "bite" ? 3 : 0;
      paint(surface.x - 1, surface.y - 2 + dip, 3, 2, "#c93f2a");
      paint(surface.x - 1, surface.y + dip, 3, 1, "#fdf3d8");
      paint(end.x - 1, end.y, 2, 3, "#f3d69a");
    }
  }

  /** Big enough to notice from the corner of an eye. */
  private drawBite(paint: Paint, hookX: number) {
    const x = this.view.center + hookX;
    const y = this.view.water - 24;
    paint(x - 3, y - 2, 8, 19, "#2a1d1a");
    paint(x - 2, y - 1, 6, 17, "#ffd23f");
    paint(x, y + 1, 2, 8, "#2a1d1a");
    paint(x, y + 11, 2, 2, "#2a1d1a");
  }

  private drawAim(paint: Paint, aim: Point) {
    const x = this.view.center + aim.x;
    const y = this.view.water + aim.depth;
    paint(x - 5, y, 3, 1, "#ffd23f");
    paint(x + 3, y, 3, 1, "#ffd23f");
    paint(x, y - 5, 1, 3, "#ffd23f");
    paint(x, y + 3, 1, 3, "#ffd23f");
  }

  /** Shows how far the reel is, and how much strain the line can still take. */
  private drawMeter(
    paint: Paint,
    phase: Extract<Game["phase"], { name: "reeling" }>,
    y: number,
  ) {
    const { center } = this.view;
    const { taps } = RULES[phase.fish.species.rarity];
    const width = 60;
    const left = center - width / 2;
    const pulling = phase.pull > 0;
    paint(left - 2, y - 2, width + 4, 9, "#2a1d1a");
    paint(left - 1, y - 1, width + 2, 7, pulling ? "#e2452f" : "#8a673c");
    paint(left, y, width, 5, "#40291f");
    const filled = Math.round((width * phase.progress) / taps);
    paint(left, y, filled, 5, pulling ? "#e2452f" : "#f0c64c");
    if (filled) paint(left, y, filled, 1, pulling ? "#f58a6e" : "#fdf0b8");
    for (let i = 0; i < MAX_STRAIN; i++) {
      const left = i < MAX_STRAIN - phase.strain;
      paint(center - 8 + i * 6, y + 9, 5, 3, "#2a1d1a");
      paint(center - 7 + i * 6, y + 10, 3, 1, left ? "#fdf3d8" : "#7a2a20");
    }
  }

  private drawParticles(paint: Paint, dt: number) {
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      paint(p.x, p.y, 1, 1, p.color);
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private drawWeather(paint: Paint, dt: number) {
    if (this.still) return;
    const { width, water } = this.view;
    const { colors, fall, wind, tumbles } = this.look.weather;
    for (const bit of this.drifting) {
      bit.y += (dt * fall * (0.7 + (bit.seed % 4) * 0.2)) / water;
      bit.x -= (dt * wind * (0.55 + (bit.seed % 3) * 0.45)) / width;
      if (bit.y > 1 || bit.x < 0) {
        // Those that blew off the side come back at any height
        const landed = bit.y > 1;
        bit.x = landed ? Math.random() : 1;
        bit.y = landed ? -0.03 : Math.random();
      }
      const sway = Math.sin(this.time * 2 + bit.seed * 3) * 3;
      const flat = Math.sin(this.time * 4 + bit.seed) > 0;
      const size = bit.seed % 4 === 0 ? 2 : 1;
      paint(
        bit.x * width + sway,
        bit.y * water,
        tumbles ? (flat ? 2 : 1) : size,
        tumbles ? (flat ? 1 : 2) : size,
        colors[bit.seed % colors.length],
      );
    }
  }
}
