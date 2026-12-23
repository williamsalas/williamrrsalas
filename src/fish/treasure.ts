import {
  clamp,
  fromRows,
  hash,
  mix,
  Pixels,
  ramp,
  seededRandom,
} from "./pixels.ts";
import type { Color, Point } from "./pixels.ts";

/** A flat piece of rock that nothing in front of it hides. */
interface Shelf {
  ledge: number;
  left: number;
  wide: number;
  /** Where things stand on it, a little in front of its far edge. */
  ground: number;
}

export interface Treasure {
  back: Pixels;
  /** On the last ledge, in front of some fish. */
  front: Pixels;
  /** Places that glint in turn. */
  glints: Point[];
}

const HAZE = 0x36aef8;
/** How much of the water's color it takes on, for each ledge from the back. */
const HAZE_AMOUNT = [0.26, 0.15, 0.05, 0];

const PALETTE: Record<string, Color> = {
  k: 0x2f1a12,
  // Wood, from dark to light
  d: 0x4a2716,
  w: 0x85481f,
  W: 0xa9632c,
  L: 0xcc8644,
  // Gold, from dark to light
  o: 0xb06a16,
  y: 0xf3b826,
  Y: 0xffe277,
  // Bone and steel
  b: 0xf4ecd8,
  B: 0xc4b79a,
  s: 0xdfe9f2,
  S: 0x8fa3b8,
  r: 0xd8323c,
  R: 0xff8a80,
  g: 0x1fa866,
  G: 0x8af0b0,
  f: 0x2a2430,
};

const OPEN_CHEST = fromRows(
  [
    "...kkkkkkkkkkkkkkkkkkkk...",
    "..kLLyYLLLLLLLLLLLLyYLLk..",
    ".kLWWyyWWWWWWWWWWWWyyWWLk.",
    ".kWwwyywwwwwwwwwwwwyywwWk.",
    ".kwwwoywwwwwwwwwwwwoywwwk.",
    ".kyyyyyyyyyyyyyyyyyyyyyyk.",
    ".kddddddddddYyddddddddddk.",
    ".kddddYydddyyyydddYyddddk.",
    ".kdddyyyoYyoyyoYyyyyodddk.",
    ".kdYyoyrRyyyYyyoyygGyYydk.",
    ".kyyyyyrryoyyyyyYyggyyoyk.",
    "kkkkkkkkkkkkkkkkkkkkkkkkkk",
    "kyYyyyyyyyyyyyyyyyyyyyyYyk",
    "kLWWyyLLLLkkkkkkLLLLyyWWWk",
    "kWwwyyWWWWkyYyykWWWWyywwwk",
    "kWwwyywwwwkykkykwwwwyywwwk",
    "kkkkkkkkkkkyokykkkkkkkkkkk",
    "kWwwyyWWWWkkkkkkWWWWyywwwk",
    "kwwwoywwwwwwwwwwwwwwoywwwk",
    "kkkkkkkkkkkkkkkkkkkkkkkkkk",
  ],
  PALETTE,
);

const CLOSED_CHEST = fromRows(
  [
    "..kkkkkkkkkkkkkk..",
    ".kLLyYLLLLLLyYLLk.",
    "kLWWyyWWWWWWyyWWLk",
    "kWwwyywwwwwwyywwWk",
    "kwwwoywwwwwwoywwwk",
    "kyyyyyykkkkyyyyyyk",
    "kkkkkkkkYykkkkkkkk",
    "kLWWyyWkykkWyyWWWk",
    "kWwwyywkkkkwyywwwk",
    "kWwwyywwwwwwyywwwk",
    "kwwwoywwwwwwoywwwk",
    "kkkkkkkkkkkkkkkkkk",
  ],
  PALETTE,
);

const CROWN = fromRows(
  [
    ".k....k....k.",
    "kYk..kYk..kYk",
    "kyyk.kyk.kyyk",
    "kyyykyyykyyyk",
    "kyyyyyyyyyyok",
    "kyrRyygGyyrRk",
    "koyyyyyyyyook",
    ".kkkkkkkkkkk.",
  ],
  PALETTE,
);

const GOBLET = fromRows(
  [
    "kkkkkkkkk",
    "kYyyyyyok",
    "kyYyrRyok",
    "kyYyrryok",
    ".kyyyyok.",
    "..kkyok..",
    "...kyk...",
    "..kyyok..",
    ".kyyyyok.",
    ".kkkkkkk.",
  ],
  PALETTE,
);

const SKULL = fromRows(
  [
    "..kkkkkkk..",
    ".kbbbbbbBk.",
    "kbbbbbbbbBk",
    "kbkkbbbkkBk",
    "kbkkbbbkkBk",
    "kbbbbkbbbBk",
    ".kBbbbbbBk.",
    "..kbkbkbk..",
    "..kBkBkBk..",
    "...kkkkk...",
  ],
  PALETTE,
);

/** Stuck in the gold, so it has no tip. */
const CUTLASS = fromRows(
  [
    "....kkk.....",
    "...kyYyk....",
    "....kdk.....",
    "....kwk.k...",
    "....kdkkyk..",
    ".kkkkwkkyk..",
    "kyyyyyyyyk..",
    ".kkkksskkk..",
    "....kssSk...",
    "....kssSk...",
    "....kssSk...",
    ".....kssSk..",
    ".....kssSk..",
    "......kssSk.",
    "......kssSk.",
  ],
  PALETTE,
);

const FLAG = fromRows(
  [
    ".y.................",
    "kwkkkkkk...........",
    "kwkffffkkkkkkkk....",
    "kwkfffffffffffkkkk.",
    "kwkfffbbbbbffffffk.",
    "kwkffbbbbbbbfffffk.",
    "kwkffbkbbbkbffffk..",
    "kwkffbbbkbbbffffk..",
    "kwkfffbbbbbfffffk..",
    "kwkfbffbkbffbffffk.",
    "kwkffbbfffbbfffffk.",
    "kwkfffbbbbbfffffffk",
    "kwkffbbfffbbfffffk.",
    "kwkkkkkffffffkkkk..",
    "kwk....kkkkkk......",
    "kwk................",
    "kwk................",
    "kwk................",
    "kwk................",
    "kwk................",
    "kwk................",
  ],
  PALETTE,
);

const COIN = fromRows([".YYy.", "Yyyyo", ".ooo."], PALETTE);
const GEMS = ["rR", "gG"].map(([dark, light]) =>
  fromRows(
    [".kkk.", `k${light}${dark}${dark}k`, `k${dark}${dark}${dark}k`, ".kkk."],
    PALETTE,
  ),
);
/** Between the coins of a pile. */
const [SHADE, DEEP] = ramp("c98219 8a4c12");

/** What stands on the largest shelves, in this order and then again. */
const PRIZES: {
  sprite: Pixels;
  /** How deep it is in its heap of coins, or nothing if it stands in front. */
  sunk?: number;
}[] = [
  { sprite: OPEN_CHEST },
  { sprite: CUTLASS, sunk: 5 },
  { sprite: FLAG },
  { sprite: CROWN, sunk: 1 },
  { sprite: CLOSED_CHEST },
  { sprite: SKULL },
  { sprite: GOBLET, sunk: 2 },
];

/** Finds the flat pieces that are at least partly in sight. */
function findShelves(ledges: number[][], height: number): Shelf[] {
  const shelves: Shelf[] = [];
  ledges.forEach((tops, ledge) => {
    const nearer = ledges.slice(ledge + 1);
    const ground = (x: number) => tops[x] + 4;
    const inSight = (x: number) =>
      ground(x) < height && nearer.every((other) => ground(x) <= other[x]);
    let left = 0;
    for (let x = 0; x < tops.length; x++) {
      if (!inSight(x)) {
        left = x + 1;
        continue;
      }
      if (tops[x + 1] === tops[x] && inSight(x + 1)) continue;
      const wide = x + 1 - left;
      if (wide >= 7) shelves.push({ ledge, left, wide, ground: ground(x) });
      left = x + 1;
    }
  });
  return shelves;
}

function heapHeight(wide: number): number {
  return Math.min(13, Math.round(wide * 0.36));
}

function paintPile(p: Pixels, middle: number, ground: number, wide: number) {
  const high = heapHeight(wide);
  const heightAt = (x: number) =>
    high * Math.sqrt(clamp(1 - ((x - middle) / (wide / 2)) ** 2));
  const left = Math.ceil(middle - wide / 2);
  for (let x = left; x < middle + wide / 2; x++) {
    for (let up = 0; up < heightAt(x); up++) {
      p.set(x, ground - up, up < 2 ? DEEP : SHADE);
    }
  }
  // From the top down, so the nearer coins cover the ones behind them
  for (let up = high; up >= 1; up -= 2) {
    for (let x = left; x < middle + wide / 2; x += 4) {
      const at = x + Math.round(hash(x, up, 21) * 3);
      if (heightAt(at) < up - 1 || hash(x, up, 22) > 0.88) continue;
      p.stamp(COIN, clamp(at - 2, left, left + wide - 5), ground - up - 1);
    }
  }
}

function paintLoose(p: Pixels, shelf: Shelf, random: () => number) {
  for (let x = shelf.left; x <= shelf.left + shelf.wide - 5; ) {
    if (random() < 0.5) p.stamp(COIN, x, shelf.ground - 2);
    x += 5 + Math.floor(random() * 4);
  }
}

function paintGem(p: Pixels, x: number, ground: number, random: () => number) {
  p.stamp(GEMS[random() < 0.5 ? 0 : 1], Math.round(x), ground - 3);
}

/**
 * Pirate treasure for the rocks. `ledges` says where each one starts per
 * column, from the back to the front.
 */
export function treasure(
  width: number,
  height: number,
  ledges: number[][],
): Treasure {
  const random = seededRandom(1720);
  const layers = ledges.map(() => new Pixels(width, height));
  const glints: Point[] = [];
  const shelves = findShelves(ledges, height);

  // The best places first: near, and with room for something large
  const free = shelves
    .filter(({ ledge }) => ledge > 0)
    .sort((a, b) => b.wide + b.ledge * 4 - (a.wide + a.ledge * 4));
  const taken = new Set<Shelf>();
  const amount = clamp(Math.round(width / 24), 4, 14);
  const spots: { sprite: Pixels; x: number; ground: number }[] = [];
  for (let i = 0; i < amount; i++) {
    const { sprite, sunk } = PRIZES[i % PRIZES.length];
    const shelf = free.find(
      (one) =>
        !taken.has(one) &&
        one.wide >= sprite.width &&
        one.ground > sprite.height + 30 &&
        // Not two of the same next to each other
        spots.every(
          (spot) =>
            Math.abs(spot.x - one.left) > (spot.sprite === sprite ? 70 : 14),
        ),
    );
    if (!shelf) continue;
    taken.add(shelf);
    const { ledge, left, wide, ground } = shelf;
    const layer = layers[ledge];
    const middle = left + wide / 2;
    const x = Math.round(middle - sprite.width / 2);
    const heap = Math.min(wide, sprite.width + 14);
    if (sunk === undefined) {
      paintPile(layer, middle, ground, heap);
      layer.stamp(sprite, x, ground - sprite.height + 1);
      paintLoose(layer, { ...shelf, ground: ground + 1 }, random);
    } else {
      const top = ground - heapHeight(heap) - 2;
      layer.stamp(sprite, x, top - sprite.height + 1 + sunk);
      paintPile(layer, middle, ground, heap);
      paintGem(layer, middle + heap * 0.2, ground, random);
    }
    spots.push({ sprite, x: left, ground });
    glints.push([x + 3, ground - sprite.height + 4]);
    glints.push([Math.round(middle + heap * 0.3), ground - 3]);
  }

  for (const shelf of shelves) {
    if (taken.has(shelf)) continue;
    const { ledge, left, wide, ground } = shelf;
    const layer = layers[ledge];
    const luck = random();
    if (luck < 0.5 && wide >= 11) {
      const heap = Math.min(wide, 11 + Math.round(random() * 16));
      const middle = left + heap / 2 + random() * (wide - heap);
      paintPile(layer, middle, ground, heap);
      if (random() < 0.4) paintGem(layer, middle - 2, ground, random);
      if (ledge > 0) glints.push([Math.round(middle), ground - 4]);
    } else if (luck < 0.85) paintLoose(layer, shelf, random);
  }

  const front = layers.pop()!;
  const back = new Pixels(width, height);
  layers.forEach((layer, ledge) => {
    const nearer = ledges.slice(ledge + 1);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // The rock of a nearer ledge covers it
        if (!layer.has(x, y) || nearer.some((tops) => y >= tops[x])) continue;
        back.set(x, y, mix(layer.get(x, y), HAZE, HAZE_AMOUNT[ledge]));
      }
    }
  });
  return { back, front, glints };
}
