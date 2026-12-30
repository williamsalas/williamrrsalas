import { drawHull } from "./crew.ts";
import { MAX_STRAIN, climbed } from "./fights.ts";
import type { Beat, Fight } from "./fights.ts";
import { CAST_SECONDS, ZONE } from "./game.ts";
import type { Game, Point } from "./game.ts";
import {
  GLITTER,
  bubblePlaces,
  drawGlints,
  drawHooked,
  drawSwimmer,
  fishImages,
  isWild,
  sparkle,
} from "./hooked.ts";
import { LEAP_SECONDS, paradeFish } from "./moments.ts";
import type { Moment } from "./moments.ts";
import {
  COLLIE_BODY,
  COLLIE_HEAD,
  COLLIE_HEAD_BLINKING,
  COLLIE_HEAD_PANTING,
  COLLIE_TAIL,
  COLLIE_TAIL_LOW,
  FISHERMAN,
  FISHERMAN_BLINKING,
  FISHERMAN_CASTING,
  FISHERMAN_CHEERING,
  SANTA_HAT,
  WOOF,
} from "./sprites.ts";
import { hangingLine, line, painter } from "./paint.ts";
import type { Paint } from "./paint.ts";
import { isRegistered } from "./save.ts";
import type { Records } from "./save.ts";
import { LOOKS } from "./seasons.ts";
import type { Look, Season } from "./seasons.ts";
import { underwater } from "./underwater.ts";
import { Wildlife } from "./wildlife.ts";

/** The screen has to fit the fishing zone and the boat above it. */
const MIN_WIDTH = ZONE.width;
const MIN_HEIGHT = 196;
/**
 * Big screens show this much instead, so that the lake bed and the mountains
 * fit too. An art pixel never gets smaller than this for it, in CSS pixels.
 */
const ROOMY_HEIGHT = 236;
const ROOMY_PIXEL = 4;
/** What the shores and the ledges next to the fishing zone need. */
const SHORES = 252;
/** Height of the lake surface between the far shore and the cutaway. */
const LAKE = 24;
/** Width of the strip at each end of the zone where fish fade in and out. */
const MURK = 16;
/** Height of the boat's deck above the water. */
const DECK = 13;
/** How far above the water the reel's meter starts, with its border. */
const METER = 54;

const HEAD = COLLIE_HEAD.toCanvas();
const BODY = COLLIE_BODY.toCanvas();
const TAIL = COLLIE_TAIL.toCanvas();
const TAIL_LOW = COLLIE_TAIL_LOW.toCanvas();
const HEAD_BLINKING = COLLIE_HEAD_BLINKING.toCanvas();
const HEAD_PANTING = COLLIE_HEAD_PANTING.toCanvas();
const MAN = FISHERMAN.toCanvas();
const MAN_BLINKING = FISHERMAN_BLINKING.toCanvas();
const MAN_CASTING = FISHERMAN_CASTING.toCanvas();
const MAN_CHEERING = FISHERMAN_CHEERING.toCanvas();
const HAT = SANTA_HAT.toCanvas();
const BARK = WOOF.toCanvas();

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
  /** The width of the fishing zone. */
  zone: number;
}

/**
 * Picks how many screen pixels one art pixel takes, so the whole fishing zone
 * always fits. `ratio` is how many screen pixels a CSS pixel takes.
 */
export function pickScale(
  deviceWidth: number,
  deviceHeight: number,
  ratio = 1,
): number {
  const largest = Math.min(deviceWidth / MIN_WIDTH, deviceHeight / MIN_HEIGHT);
  const roomy = Math.max(
    Math.round(ROOMY_PIXEL * ratio),
    Math.floor(deviceHeight / ROOMY_HEIGHT),
  );
  return Math.max(1, Math.min(Math.floor(largest), roomy));
}

/** How wide the fishing zone is on a lake of this width. */
export function zoneWidth(width: number): number {
  const half = Math.round((width - SHORES) / 2);
  return Math.min(ZONE.maxWidth, Math.max(ZONE.width, half * 2));
}

/** How many art pixels fit on a canvas that fills the screen. */
export function artSize(canvas: HTMLCanvasElement): {
  width: number;
  height: number;
} {
  const ratio = window.devicePixelRatio || 1;
  const cssWidth = canvas.clientWidth || window.innerWidth;
  const cssHeight = canvas.clientHeight || window.innerHeight;
  const scale = pickScale(cssWidth * ratio, cssHeight * ratio, ratio);
  return {
    width: Math.max(1, Math.round((cssWidth * ratio) / scale)),
    height: Math.max(1, Math.round((cssHeight * ratio) / scale)),
  };
}

/** Turns a position on the page into art pixels. */
export function toArt(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): Spot {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((clientX - box.left) / box.width) * canvas.width,
    y: ((clientY - box.top) / box.height) * canvas.height,
  };
}

export function layout(width: number, height: number): View {
  return {
    width,
    height,
    water: Math.min(Math.round(height * 0.5), height - ZONE.depth - 4),
    center: Math.round(width / 2),
    zone: zoneWidth(width),
  };
}

/** Paints everything that never moves, and the weeds in each position. */
function backdrop(
  view: View,
  look: Look,
): { still: HTMLCanvasElement; weeds: HTMLCanvasElement[] } {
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
  const depth = view.height - water;
  const below = underwater(
    width,
    depth,
    { width: view.zone, depth: ZONE.depth },
    look.depths,
  );
  ctx.drawImage(below.still.toCanvas(), 0, water);
  return { still: canvas, weeds: below.weeds.map((layer) => layer.toCanvas()) };
}

interface Spot {
  x: number;
  y: number;
}

/** What the fisherman is doing. */
interface Pose {
  image: HTMLCanvasElement;
  lean: number;
  /** How far the rod bends towards the hook. */
  bend: Spot;
  hand: Spot;
  tip: Spot;
}

/** What the scene shows besides the game itself. */
export interface Extras {
  /** Where the keyboard aims. */
  aim: Point | null;
  /** Only the looks in here swim in color. */
  records: Records;
  moment: Moment | null;
}

const ROD_LENGTH = 52;
/** How far from the middle of the boat he holds the rod. */
const HAND = 7;
/**
 * How the rod is held on each side, in degrees. The rest angle suits far casts,
 * and `lowest` is as far as it ever dips. Both are steeper on the left, where
 * the rod has to clear the collie and its hat.
 */
const RIGHT = { rest: 42, lowest: 20 };
const LEFT = { rest: 50, lowest: 44 };
/** For a cast below the boat. Any steeper, and the line would hide the rod. */
const STEEPEST = 60;
/** Where the rod points at the end of the windup. */
const WINDUP_ANGLE = 122;
/** Degrees per second, when he moves the rod without casting. */
const ROD_SPEED = 90;
/** How far a slack line hangs down, at most. */
const MAX_SAG = 11;
/** The windup and the throw, both part of the cast. */
const WINDUP_SECONDS = 0.26;
const THROW_SECONDS = 0.12;
/** How long the crew looks sad after an escape. */
const SIGH_SECONDS = 1.6;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Slow at both ends. */
function ease(t: number): number {
  const at = clamp01(t);
  return at * at * (3 - 2 * at);
}

/** Slides along the line, so that the hook can go deeper than the rod is long. */
function drawBobber(paint: Paint, x: number, y: number) {
  paint(x - 1, y - 2, 3, 2, "#c93f2a");
  paint(x - 1, y, 3, 1, "#fdf3d8");
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  gravity: number;
  size?: number;
}

export class Scene {
  view: View;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private background: HTMLCanvasElement;
  private weeds: HTMLCanvasElement[] = [];
  private wildlife = new Wildlife();
  private particles: Particle[] = [];
  private drifting: { x: number; y: number; seed: number }[] = [];
  private season: Season;
  private time = 0;
  private happy = 0;
  private sad = 0;
  private barking = 0;
  /** The side of the boat that the fisherman faces: 1 is right, -1 is left. */
  private facing: 1 | -1 = 1;
  /** The angle of the rod before the cast, measured from the side he faces. */
  private rodAngle = RIGHT.rest;
  /** How loose the line is, from 0 to 1. */
  private slack = 0;
  /** How much the hooked fish stands out from the others, from 0 to 1. */
  private focus = 0;
  /** Where the hooked fish was, to notice when it breaks the surface. */
  private lastDepth = 0;
  /** The bubbles that the tuna still wanted, to pop the right one. */
  private bubbles: number[] = [];
  private still: boolean;
  /** A reward for the visitor, who can also turn it off. */
  shinyBoat = false;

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
    const { width, height } = artSize(this.canvas);
    // Setting the size clears the canvas, even when it stays the same
    if (width === this.view.width && height === this.view.height) return;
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
    const { still, weeds } = backdrop(this.view, this.look);
    this.background = still;
    this.weeds = weeds;
    // Wide screens need more to look just as full
    const { amount } = this.look.weather;
    const count = Math.round((amount * Math.max(200, this.view.width)) / 200);
    this.drifting = Array.from({ length: count }, (_, seed) => ({
      x: Math.random(),
      y: Math.random(),
      seed,
    }));
  }

  /** Turns a spot in the fishing zone into CSS pixels on the page. */
  toPage({ x, depth }: Point): Spot {
    const { clientWidth, clientHeight, width, height } = this.canvas;
    return {
      x: ((this.view.center + x) * clientWidth) / width,
      y: ((this.view.water + depth) * clientHeight) / height,
    };
  }

  /** Where the meter starts, in CSS pixels from the top of the page. */
  get meterTop(): number {
    return this.toPage({ x: 0, depth: -METER }).y;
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

  /** The fisherman and the collie droop for a moment. */
  sigh() {
    this.sad = SIGH_SECONDS;
  }

  /** The collie barks while the bait rains into the water on both sides. */
  throwBait() {
    this.barking = 0.6;
    this.cheer(1.5);
    if (this.still) return;
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        x: this.view.center + 8,
        y: this.view.water - 22,
        vx: (i % 2 ? 1 : -1) * (12 + Math.random() * 55),
        vy: -25 - Math.random() * 45,
        life: 0.9 + Math.random() * 0.5,
        color: ["#c9527f", "#f7a8c0", "#e8a835"][i % 3],
        gravity: 110,
        size: i % 3 === 0 ? 2 : 1,
      });
    }
  }

  /** Shows that a tap did what the fight asked for. */
  react(beat: Beat, game: Game) {
    const { x, depth } = game.hook;
    switch (beat) {
      case "answer":
        this.burst(x + this.bubbles[0], depth - 18, 8, "#d8f3ef", 0);
        break;
      case "flash":
        this.burst(x, depth, 14, "#ffe98a", 30);
        break;
      case "heavy":
        this.burst(x, depth + 18, 3, "#f0c64c", 90, 2);
        break;
      case "climb":
        this.barking = 0.4;
        break;
    }
  }

  /** Bits that fly off in every direction. */
  private burst(
    x: number,
    depth: number,
    count: number,
    color: string,
    gravity: number,
    size = 1,
  ) {
    if (this.still) return;
    for (let i = 0; i < count; i++) {
      const angle = ((i + Math.random()) / count) * Math.PI * 2;
      const speed = 18 + Math.random() * 26;
      this.particles.push({
        x: this.view.center + x,
        y: this.view.water + depth,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + gravity / 150,
        color,
        gravity,
        size,
      });
    }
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

  draw(game: Game, dt: number, extras: Extras) {
    if (!this.still) this.time += dt;
    this.happy = Math.max(0, this.happy - dt);
    this.sad = Math.max(0, this.sad - dt);
    this.barking = Math.max(0, this.barking - dt);
    const { ctx, view, time } = this;
    const { aim, moment } = extras;
    const paint = painter(ctx);
    const { phase } = game;
    const fight = phase.name === "reeling" ? phase.fight : null;
    const pulling = !!fight && isWild(fight);
    const resting = !moment && phase.name === "idle";
    // A strong fish pulls the whole boat down a little
    const bob = Math.round(Math.sin(time * 1.3) * 0.9) + (pulling ? 1 : 0);
    this.handleRod(game, dt);
    const pose = this.pose(game, bob, moment);
    const mouth = this.mouth(game, pose.tip);

    ctx.drawImage(this.background, 0, 0);
    const sway = Math.floor(time * 2.2) % this.weeds.length;
    ctx.drawImage(this.weeds[sway], 0, view.water);
    this.drawGlints(paint);
    if (this.season !== "summer") this.drawSmoke(paint);
    const place = { ...view, horizon: view.water - LAKE };
    const alarmed = !resting && phase.name !== "waiting";
    this.wildlife.draw(ctx, place, this.season, time, alarmed);

    this.drawBubbles(paint);
    this.drawFish(game, extras, mouth, dt);
    if (fight) this.followFish(fight, game.hook, dt);
    else this.lastDepth = 1;
    if (moment?.name === "parade") this.drawParade(moment, dt);
    this.drawBoat(paint, game, bob, pose, extras);
    // In front of the hull, or a cast below the boat would hide the bobber
    this.drawLine(paint, game, pose.tip, mouth, pulling, moment);
    if (moment?.name === "landing") this.drawLanding(paint, moment, bob, dt);
    if (this.season === "summer") {
      const seconds = this.still ? 0 : dt;
      const perch = resting ? pose.tip : null;
      this.wildlife.drawFlies(ctx, place, seconds, perch);
    }
    this.drawSurface(paint);
    if (aim && (phase.name === "idle" || phase.name === "waiting")) {
      this.drawAim(paint, aim);
    }
    this.drawParticles(paint, dt);
    this.drawWeather(paint, dt);
    if (fight) this.drawMeter(paint, fight, view.water - METER + 2 + bob);
  }

  /** From the chimney of the cabin. */
  private drawSmoke(paint: Paint) {
    const { center, water } = this.view;
    const top = water - LAKE - 25;
    for (let i = 0; i < 7; i++) {
      const age = (this.time * 0.16 + i / 7) % 1;
      const x = center + 78 - age * 17 + Math.sin(age * 7 + i) * 1.5;
      const size = 2 + Math.round(age * 2);
      this.ctx.globalAlpha = 0.6 * (1 - age);
      paint(x, top - age * 25, size, size, "#efe9e2");
    }
    this.ctx.globalAlpha = 1;
  }

  /** Something down there breathes. */
  private drawBubbles(paint: Paint) {
    const { center, height, water, zone } = this.view;
    const deepest = Math.max(ZONE.depth, height - water - 30);
    // The last one comes from the ledge with the chest
    const ledge = 116 + (zone - ZONE.width) / 2;
    this.ctx.globalAlpha = 0.55;
    [-44, 50, ledge].forEach((offset, stream) => {
      const t = (this.time + 1 + stream * 2.6) % 7;
      for (let i = 0; i < 4; i++) {
        const up = (t - i * 0.4) * 24;
        const y = (stream === 2 ? deepest * 0.62 : deepest) - up;
        if (up < 0 || y < 3) continue;
        const x = center + offset + Math.round(Math.sin(up * 0.16 + i) * 1.4);
        const size = i === 1 ? 2 : 1;
        paint(x, water + y, size, size, this.look.surface[0]);
      }
    });
    this.ctx.globalAlpha = 1;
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

  /** Where the hook is, on the canvas. The squirrel climbs up from there. */
  private mouth({ phase, hook }: Game, tip: Spot): Spot {
    const { center, water } = this.view;
    const spot = { x: center + hook.x, y: water + hook.depth };
    if (phase.name !== "reeling") return spot;
    const up = climbed(phase.fight);
    return {
      x: spot.x + (tip.x - spot.x) * up,
      y: spot.y + (tip.y - spot.y) * up,
    };
  }

  /** Splashes and trails of the fish on the line. */
  private followFish(fight: Fight, hook: Point, dt: number) {
    const { beat } = fight;
    this.bubbles = bubblePlaces(fight);
    if (hook.depth <= 0 !== this.lastDepth <= 0) this.splash(hook.x);
    this.lastDepth = hook.depth;
    if (this.still || dt === 0) return;
    const smoking = beat === "sputter";
    const trailing = beat === "burn" || beat === "dart";
    if (Math.random() > (smoking ? 0.3 : trailing ? 0.5 : 0)) return;
    // Smoke rises from the tail, which hangs below the hook
    this.particles.push({
      x: this.view.center + hook.x + (Math.random() - 0.5) * 8,
      y: this.view.water + hook.depth + (smoking ? 32 : 0),
      vx: (Math.random() - 0.5) * 10,
      vy: smoking ? -26 : -8,
      life: smoking ? 0.9 : 0.5,
      color: smoking ? "#b9b3a8" : this.look.surface[0],
      gravity: 0,
      size: smoking ? 3 : 1,
    });
  }

  private drawFish(
    game: Game,
    { records, moment }: Extras,
    mouth: Spot,
    dt: number,
  ) {
    const { ctx, view, time } = this;
    const { phase } = game;
    const busy = "fish" in phase ? phase.fish : null;
    // The others make room for the parade, and don't distract from a fight
    this.focus = clamp01(
      this.focus + (phase.name === "reeling" ? dt : -dt) / 0.3,
    );
    const room =
      moment?.name === "parade"
        ? 1 - Math.min(1, moment.time * 2, (moment.length - moment.time) * 2)
        : 1 - this.focus * 0.65;
    // Another fish must not hide a golden or shiny one
    const inFront = game.fish.filter(({ variant }) => variant);
    const behind = game.fish.filter(({ variant }) => !variant);
    for (const fish of [...behind, ...inFront]) {
      if (fish === busy && phase.name === "reeling") continue;
      const image = fishImages(fish.species.id, fish.variant);
      // Each look of a species shows its colors once it has been caught
      const known = isRegistered(records, fish.species.id, fish.variant);
      const picture = known ? image.color : image.shadow;
      // Fish fade in and out of the murk at the edges of the zone
      const edge = (game.edge - Math.abs(fish.x)) / MURK;
      ctx.globalAlpha = (known ? 0.85 : 0.72) * clamp01(edge) * room;
      ctx.save();
      ctx.translate(
        Math.round(view.center + fish.x),
        Math.round(view.water + fish.depth),
      );
      if (fish.direction === 1) ctx.scale(-1, 1);
      // The mouth is at the fish's position when it reaches the hook
      const nose = fish === busy ? 0 : -Math.round(image.width / 2);
      const wiggle = Math.round(Math.sin(time * 5 + fish.key) * 0.6);
      drawSwimmer(ctx, picture, nose, wiggle);
      if (fish.variant) {
        ctx.translate(nose + Math.round(image.width / 2), 0);
        drawGlints(painter(ctx), image, time + fish.key, fish.variant);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (phase.name !== "reeling") return;
    const { fight, from, fish } = phase;
    drawHooked(ctx, {
      ...mouth,
      id: fish.species.id,
      variant: fish.variant,
      fight,
      side: from.x < 0 ? -1 : 1,
      direction: fish.direction,
      water: view.water,
      known: isRegistered(records, fish.species.id, fish.variant),
      still: this.still,
    });
  }

  private drawParade(
    { time, variant, edge: end }: Extract<Moment, { name: "parade" }>,
    dt: number,
  ) {
    const { ctx, view } = this;
    paradeFish(time, end).forEach((fish, i) => {
      const images = fishImages(fish.species.id, variant);
      const image = images.color;
      ctx.save();
      ctx.translate(
        Math.round(view.center + fish.x),
        Math.round(view.water + fish.depth),
      );
      if (fish.direction === 1) ctx.scale(-1, 1);
      const edge = (end - Math.abs(fish.x)) / MURK;
      ctx.globalAlpha = clamp01(edge);
      const beat = Math.round(Math.sin(time * 9 + i) * 1.2);
      drawSwimmer(ctx, image, -Math.round(image.width / 2), beat);
      if (variant) drawGlints(painter(ctx), images, time + i, variant);
      ctx.restore();

      // It leaves a trail of glitter
      if (!variant || edge < 0 || Math.random() > dt * 14) return;
      this.particles.push({
        x: view.center + fish.x - fish.direction * (image.width / 2),
        y: view.water + fish.depth + (Math.random() - 0.5) * image.height,
        vx: 0,
        vy: 4,
        life: 0.5 + Math.random() * 0.7,
        color: GLITTER[variant].stars[Math.random() < 0.5 ? 1 : 0],
        gravity: 10,
      });
    });
  }

  /** The fish leaps out of the lake and into the fisherman's hands. */
  private drawLanding(
    paint: Paint,
    moment: Extract<Moment, { name: "landing" }>,
    bob: number,
    dt: number,
  ) {
    const { ctx, view } = this;
    const { time, from, species, variant, isNew } = moment;
    const image = fishImages(species.id, variant).color;
    const { width, height } = image;
    const held = view.water - DECK + bob - 19 - Math.floor(height / 2) + 1;
    const leap = Math.min(1, time / LEAP_SECONDS);
    // The legendary doesn't hold still, not even now
    const wild = species.rarity === "legendary" && leap === 1;
    const shake = wild ? Math.round(Math.sin(time * 45)) : 0;
    const x = view.center + from * (1 - leap) + shake;
    const y =
      view.water + (held - view.water) * leap - Math.sin(leap * Math.PI) * 16;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    // Up on its tail first, and then flat
    const upright = leap < 0.5;
    if (upright) ctx.rotate(Math.PI / 2);
    const beat = Math.round(Math.sin(time * (wild ? 40 : 14)) * 1.3);
    drawSwimmer(ctx, image, upright ? 0 : -Math.round(width / 2), beat);
    ctx.restore();

    // It drips
    if (dt > 0 && Math.random() < (leap < 1 ? 0.8 : 0.16)) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * width * (upright ? 0.4 : 0.8),
        y: y + height / 2,
        vx: 0,
        vy: 5,
        life: 0.5,
        color: this.look.surface[0],
        gravity: 130,
      });
    }
    if (leap < 1) return;
    const stars = isNew || variant ? 8 : 4;
    const { stars: colors } = GLITTER[variant ?? "golden"];
    for (let i = 0; i < stars; i++) {
      const twinkle = Math.sin((time - LEAP_SECONDS) * 7 - i * 1.9);
      if (twinkle < 0) continue;
      const angle = (i / stars) * Math.PI * 2 + 0.4;
      const sx = x + Math.cos(angle) * (width / 2 + 7);
      const sy = held + Math.sin(angle) * (height / 2 + 5);
      sparkle(paint, sx, sy, twinkle > 0.6 ? 2 : 1, colors[(i + 1) % 2]);
    }
  }

  /** How far heads hang after an escape, from 0 to 1. */
  private droop(): number {
    return ease((SIGH_SECONDS - this.sad) / 0.2) * ease(this.sad / 0.3);
  }

  private get side() {
    return this.facing === 1 ? RIGHT : LEFT;
  }

  /** The angle that puts the tip above the hook, if the rod reaches that far. */
  private angleFor(x: number): number {
    const reach = clamp01((x * this.facing - HAND) / ROD_LENGTH);
    const angle = (Math.acos(reach) * 180) / Math.PI;
    return Math.min(STEEPEST, Math.max(this.side.rest, angle));
  }

  /** Turns the fisherman to the cast, and moves the rod and line with it. */
  private handleRod({ phase, target }: Game, dt: number) {
    if (phase.name === "casting") {
      // The same rule as for the fish, or the line could cross the boat
      const facing = target.x < 0 ? -1 : 1;
      if (facing !== this.facing) {
        this.facing = facing;
        // The rod stays where it was, which is now behind him
        this.rodAngle = 180 - this.rodAngle;
      }
      if (phase.time >= WINDUP_SECONDS) this.rodAngle = this.angleFor(target.x);
      this.slack = 0;
      return;
    }
    const goal =
      phase.name === "idle" ? this.side.rest : this.angleFor(target.x);
    const step = this.still ? Infinity : ROD_SPEED * dt;
    const turn = goal - this.rodAngle;
    this.rodAngle += Math.sign(turn) * Math.min(Math.abs(turn), step);
    const loose = phase.name === "waiting" || phase.name === "approaching";
    // It sinks slowly, and a bite pulls it straight at once
    this.slack = loose ? Math.min(1, this.slack + dt / 0.7) : 0;
  }

  private pose(game: Game, bob: number, moment: Moment | null): Pose {
    const { phase, hook } = game;
    const { center, water } = this.view;
    const { facing } = this;
    const deck = water - DECK + bob;
    const pose: Pose = {
      image: this.time % 4.7 > 4.55 ? MAN_BLINKING : MAN,
      lean: 0,
      bend: { x: 0, y: 0 },
      // One pixel further on the left, because pixels are painted rightwards
      hand: { x: center + (facing === 1 ? HAND : -HAND - 1), y: deck - 3 },
      tip: { x: 0, y: 0 },
    };
    const { lowest } = this.side;
    let angle = Math.max(lowest, this.rodAngle - this.droop() * 16);
    let bend = 0;
    let points = facing;
    if (moment?.name === "landing" && moment.time < LEAP_SECONDS) {
      // Swings the fish up
      pose.image = MAN_CASTING;
      pose.hand.y = deck - 9;
      bend = 6;
      angle = this.rodAngle + 34 * ease(moment.time / LEAP_SECONDS);
    } else if (moment) {
      // The rod lies in the boat while he has his hands full, always on the
      // right because the collie sits on the left
      const waves = moment.name === "parade" && Math.sin(moment.time * 6) < 0;
      pose.image = waves ? MAN : MAN_CHEERING;
      pose.hand = { x: center + 14, y: deck + 3 };
      angle = 30;
      points = 1;
    } else if (phase.name === "casting") {
      const { time } = phase;
      if (time < WINDUP_SECONDS) {
        const wound = ease(time / WINDUP_SECONDS);
        angle += (WINDUP_ANGLE - angle) * wound;
      } else {
        const thrown = (time - WINDUP_SECONDS) / THROW_SECONDS;
        const settled = ease((thrown - 1) / 2.4);
        const end = Math.max(lowest, this.rodAngle - 22);
        angle =
          thrown < 1
            ? WINDUP_ANGLE - (WINDUP_ANGLE - end) * thrown
            : end + (this.rodAngle - end) * settled;
      }
      if (time < WINDUP_SECONDS + THROW_SECONDS) {
        pose.image = MAN_CASTING;
        pose.hand.y = deck - 9;
      }
    } else if (phase.name === "bite") {
      bend = 5;
    } else if (phase.name === "reeling") {
      const { fight } = phase;
      const wary = fight.beat === "guard" || fight.beat === "check";
      const pulling = isWild(fight) && !wary;
      // Each tap lifts the rod, and a pull drags it down
      const lift = pulling ? 0 : Math.max(0, 1 - fight.sinceTap / 0.22);
      pose.lean = pulling || lift > 0.4 ? -facing : 0;
      bend = pulling ? 13 : 7 + lift * 3;
      angle += lift * 9;
      if (pulling && !this.still) {
        pose.hand.y += Math.round(Math.sin(performance.now() / 40));
      }
    }
    pose.hand.x += pose.lean;
    const radians = (angle * Math.PI) / 180;
    const x = pose.hand.x + Math.cos(radians) * ROD_LENGTH * points;
    const y = pose.hand.y - Math.sin(radians) * ROD_LENGTH;
    const across = center + hook.x - x;
    const down = water + hook.depth - y;
    const distance = Math.hypot(across, down) || 1;
    pose.bend.x = (across / distance) * bend;
    pose.bend.y = (down / distance) * bend;
    pose.tip = { x: x + pose.bend.x, y: y + pose.bend.y };
    return pose;
  }

  private drawCollie(game: Game, deck: number, { moment }: Extras) {
    const { ctx, view, time } = this;
    const { phase } = game;
    const cx = view.center;
    const alert = phase.name === "bite" || phase.name === "reeling";
    const climber =
      phase.name === "reeling" && /rush|climb/.test(phase.fight.beat);
    const happy = this.happy > 0 || moment !== null;
    const wag = happy && Math.floor(performance.now() / 120) % 2 === 0;
    // It hops when there is something to see
    const excited = moment !== null || phase.name === "bite" || climber;
    const hop =
      excited && !this.still
        ? Math.round(Math.abs(Math.sin(performance.now() / 95)) * 2)
        : 0;
    ctx.drawImage(wag ? TAIL : TAIL_LOW, cx - 20, deck - 6);
    ctx.drawImage(BODY, cx - 42, deck - 8 - hop);

    // Looks back at the fisherman now and then, and always at a landed fish
    const back =
      moment?.name === "landing" ||
      climber ||
      this.barking > 0 ||
      (!alert && !happy && this.sad === 0 && time % 11 > 8.6);
    const breath = Math.sin(time * 2) > 0.4 && !alert ? 1 : 0;
    const droop = Math.round(this.droop() * 4);
    const top = deck - 17 - hop - (alert ? 1 : 0) + breath + droop;
    const blinking = time % 3.9 > 3.75;
    ctx.save();
    if (back) {
      ctx.translate(cx - 18, top);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(cx - 45, top);
    }
    const mouthOpen = happy || this.barking > 0.2;
    ctx.drawImage(
      mouthOpen ? HEAD_PANTING : blinking ? HEAD_BLINKING : HEAD,
      0,
      0,
    );
    if (this.season === "winter") ctx.drawImage(HAT, 6, -5);
    ctx.restore();
    if (this.barking > 0) ctx.drawImage(BARK, cx - 64, top - 14);
  }

  private drawBoat(
    paint: Paint,
    game: Game,
    bob: number,
    pose: Pose,
    extras: Extras,
  ) {
    const { ctx, view } = this;
    const cx = view.center;
    const deck = view.water - DECK + bob;

    // Reflection in the lake
    ctx.globalAlpha = 0.35;
    paint(cx - 44, view.water - 2, 88, 2, "#2a1d1a");
    ctx.globalAlpha = 1;

    this.drawCollie(game, deck, extras);

    // The fisherman sits at the exact center of the screen
    const droop = Math.round(this.droop() * 2);
    ctx.save();
    ctx.translate(cx + pose.lean, deck - 19 + droop);
    ctx.scale(this.facing, 1);
    ctx.drawImage(pose.image, -8, 0);
    ctx.restore();

    drawHull(paint, cx, deck, view.water + 2 + bob, this.shinyBoat);

    // The rod bends towards the fish
    const { hand, tip, bend } = pose;
    let previous = hand;
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      const curve = Math.sin(t * Math.PI) * 0.6;
      const next = {
        x: hand.x + (tip.x - hand.x) * t - curve * bend.x,
        y: hand.y + (tip.y - hand.y) * t - curve * bend.y,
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
    tip: Spot,
    mouth: Spot,
    pulling: boolean,
    moment: Moment | null,
  ) {
    const { center, water } = this.view;
    const { phase, target, hook } = game;
    const color = pulling ? "#e2452f" : "#fdf3d8";
    // While he swings a fish up, it is still on the line
    if (moment?.name === "landing" && moment.time < LEAP_SECONDS) {
      const leap = moment.time / LEAP_SECONDS;
      const x = center + moment.from * (1 - leap);
      const y = water - 40 * leap - Math.sin(leap * Math.PI) * 16;
      line(paint, tip, { x, y }, color);
      return;
    }
    const release = WINDUP_SECONDS + THROW_SECONDS / 2;
    const thrown = phase.name === "casting" && phase.time > release;
    if (phase.name === "idle" || (phase.name === "casting" && !thrown)) {
      const long = phase.name === "idle" ? 14 : 7;
      line(paint, tip, { x: tip.x, y: tip.y + long }, color);
      paint(tip.x, tip.y + long, 2, 2, "#c93f2a");
      return;
    }
    if (phase.name === "casting") {
      const t = Math.min(1, (phase.time - release) / (CAST_SECONDS - release));
      const end = {
        x: tip.x + (center + target.x - tip.x) * t,
        y: tip.y + (water - tip.y) * t * t - Math.sin(t * Math.PI) * 18,
      };
      // It trails behind the lure
      hangingLine(paint, tip, end, -Math.sin(t * Math.PI) * 8, color);
      paint(end.x, end.y, 2, 2, "#c93f2a");
      return;
    }
    if (mouth.y < water) {
      line(paint, tip, mouth, color);
      // Nothing holds it up now, so it slides down to the fish
      const long = Math.hypot(tip.x - mouth.x, tip.y - mouth.y) || 1;
      const up = Math.min(1, 5 / long);
      drawBobber(
        paint,
        mouth.x + (tip.x - mouth.x) * up,
        mouth.y + (tip.y - mouth.y) * up,
      );
      return;
    }
    const surface = { x: center + hook.x, y: water };
    const sway = 1 + Math.sin(this.time * 1.7) * 0.12;
    const sag = Math.min(MAX_SAG, Math.abs(surface.x - tip.x) * 0.4);
    hangingLine(paint, tip, surface, sag * sway * this.slack, color);
    const end = { x: center + hook.x, y: water + hook.depth };
    if (phase.name === "reeling" && phase.fight.beat === "fake") {
      // Too tight for a fish that is really calm
      end.x += Math.round(Math.sin(performance.now() / 28) * 1.2);
    }
    line(paint, surface, end, pulling ? color : "#d8cfa4");
    // A fish that pulls drags it under
    const dip = phase.name === "bite" || pulling ? 3 : 0;
    drawBobber(paint, surface.x, surface.y + dip);
    if (phase.name !== "reeling") {
      paint(end.x - 1, end.y, 2, 3, "#f3d69a");
    }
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
  private drawMeter(paint: Paint, fight: Fight, y: number) {
    const { center } = this.view;
    const width = 60;
    const left = center - width / 2;
    const pulling = isWild(fight);
    // The fish wants an answer
    const urgent = fight.step.tap === "answer";
    const edge = pulling ? "#e2452f" : urgent ? "#ffd23f" : "#8a673c";
    paint(left - 2, y - 2, width + 4, 9, "#2a1d1a");
    paint(left - 1, y - 1, width + 2, 7, edge);
    paint(left, y, width, 5, "#40291f");
    const filled = Math.round(width * fight.progress);
    paint(left, y, filled, 5, pulling ? "#e2452f" : "#f0c64c");
    if (filled) paint(left, y, filled, 1, pulling ? "#f58a6e" : "#fdf0b8");
    for (let i = 0; i < MAX_STRAIN; i++) {
      const left = i < MAX_STRAIN - fight.strain;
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
      const { size = 1 } = p;
      paint(p.x, p.y, size, size, p.color);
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
