import type { LandSpec } from "../land.ts";
import { seeded } from "../random.ts";
import type { Landscape, Region } from "../regions.ts";
import type { Ambience, Mood, Placed, Scattered, World } from "../world.ts";

interface Recipe {
  /** Completes "A ... landscape". */
  says: string;
  colors: Partial<LandSpec["colors"]> & { low: number; high: number };
  edge: LandSpec["edge"];
  rough: number;
  hills: number;
  lake?: boolean;
  house?: Pick<Placed, "kind" | "color" | "accent">;
  scatter: Scattered[];
  mood?: Partial<Mood>;
  sounds: Ambience[];
}

const grass = (color: number, count = 90): Scattered => ({
  kind: "grass",
  count,
  color,
});
const rocks = (color: number): Scattered[] => [
  { kind: "rock", count: 12, color },
  { kind: "boulder", count: 5, color, size: [0.6, 1], beyond: 8 },
];

const RECIPES: Record<Landscape, Recipe> = {
  green: {
    says: "green, rolling",
    colors: { low: 0x86b457, high: 0x6ea14c },
    edge: { hills: 11 },
    rough: 1,
    hills: 2.4,
    lake: true,
    house: { kind: "cabin" },
    scatter: [
      { kind: "oak", count: 16, beyond: 60 },
      { kind: "bush", count: 16, color: 0x5f8f47 },
      ...rocks(0xa19d92),
      { kind: "flowers", count: 26 },
      grass(0x8fbb5e),
    ],
    sounds: ["wind", "birds"],
  },
  forest: {
    says: "wooded",
    colors: { low: 0x7ea551, high: 0x648f45 },
    edge: { hills: 16 },
    rough: 1,
    hills: 2.6,
    lake: true,
    house: { kind: "cabin", color: 0xcdb391, accent: 0x7d5140 },
    scatter: [
      { kind: "oak", count: 22, beyond: 90 },
      { kind: "spruce", count: 12, beyond: 50 },
      { kind: "birch", count: 8 },
      ...rocks(0x98958b),
      { kind: "flowers", count: 18, color: 0xffffff, accent: 0xf2c14e },
      grass(0x84ad57),
    ],
    sounds: ["wind", "birds"],
  },
  boreal: {
    says: "northern, forested",
    colors: { low: 0x86a45c, high: 0x67894f },
    edge: { hills: 18 },
    rough: 0.9,
    hills: 2.4,
    lake: true,
    house: { kind: "cabin", color: 0x9a7354, accent: 0x4f4a48 },
    scatter: [
      { kind: "spruce", count: 34, size: [0.85, 1.35], beyond: 150 },
      { kind: "birch", count: 8, beyond: 20 },
      ...rocks(0x9a9a95),
      grass(0x93ab62),
    ],
    mood: { horizon: 0xe6eef2, sun: 0xfff0dc, sunFrom: [235, 26] },
    sounds: ["wind", "birds"],
  },
  mediterranean: {
    says: "dry, sunny",
    colors: { low: 0xc4b06d, high: 0x9da55a },
    edge: { hills: 17 },
    rough: 1,
    hills: 3,
    house: { kind: "whiteHouse", accent: 0x4a7f9a },
    scatter: [
      { kind: "olive", count: 18, beyond: 50 },
      { kind: "cypress", count: 11, beyond: 26 },
      { kind: "bush", count: 16, color: 0x8a9a52 },
      ...rocks(0xcbbd9f),
      { kind: "flowers", count: 20, color: 0x8f74cc, accent: 0xe4604f },
      grass(0xc2b263),
    ],
    mood: { horizon: 0xfbe7c6, sunStrength: 3 },
    sounds: ["wind", "crickets"],
  },
  mountain: {
    says: "mountain",
    colors: { low: 0x7fae5a, high: 0x6a984f, far: 0x8a93a0, steep: 0x8d8b88 },
    edge: { hills: 52 },
    rough: 1.3,
    hills: 5,
    lake: true,
    house: { kind: "cabin", color: 0xb98d62, accent: 0x5f4a42 },
    scatter: [
      { kind: "spruce", count: 24, beyond: 80 },
      ...rocks(0x97979a),
      { kind: "flowers", count: 26, color: 0xffffff, accent: 0x5b7fd1 },
      grass(0x8ab462),
    ],
    sounds: ["wind", "birds"],
  },
  highland: {
    says: "high, dry",
    colors: { low: 0xc0a867, high: 0x9ba25b, far: 0xa08d6c, steep: 0xa78059 },
    edge: { hills: 38 },
    rough: 1.2,
    hills: 4.2,
    house: { kind: "adobe", color: 0xd6a877, accent: 0x7f5a43 },
    scatter: [
      { kind: "olive", count: 11, beyond: 40 },
      { kind: "agave", count: 11, color: 0x8dab8a },
      { kind: "bush", count: 18, color: 0x9ba257 },
      ...rocks(0xb39c7c),
      grass(0xc6b15f),
    ],
    sounds: ["wind", "crickets"],
  },
  steppe: {
    says: "wide, grassy",
    colors: { low: 0xbdb862, high: 0xa3ae57 },
    edge: { hills: 8 },
    rough: 1,
    hills: 1.8,
    house: { kind: "cabin", color: 0xd8c7a4, accent: 0x8c6a4b },
    scatter: [
      { kind: "bush", count: 12, color: 0x95a055 },
      { kind: "oak", count: 3, beyond: 6 },
      ...rocks(0xa9a08c),
      { kind: "flowers", count: 30, color: 0xe4604f, accent: 0xf2c14e },
      grass(0xcfc468, 170),
    ],
    sounds: ["wind", "birds"],
  },
  desert: {
    says: "desert",
    colors: {
      path: 0xf6e3b8,
      low: 0xe6c080,
      high: 0xdcae69,
      steep: 0xc08a55,
      far: 0xd09d68,
    },
    edge: { hills: 15 },
    rough: 1.5,
    hills: 3.6,
    house: { kind: "adobe", color: 0xe3bd87, accent: 0x8b5e3c },
    scatter: [
      { kind: "palm", count: 7, beyond: 10 },
      { kind: "bush", count: 11, color: 0xaaa25c },
      ...rocks(0xc79b6c),
      grass(0xc9ae66, 30),
    ],
    mood: { horizon: 0xfde3b6, sunStrength: 3.1 },
    sounds: ["wind"],
  },
  savanna: {
    says: "warm, open",
    colors: { low: 0xd2b25f, high: 0xb0a552 },
    edge: { hills: 9 },
    rough: 0.9,
    hills: 2,
    lake: true,
    house: { kind: "hut" },
    scatter: [
      { kind: "acacia", count: 14, size: [0.95, 1.5], beyond: 50 },
      { kind: "bush", count: 16, color: 0x97a04c },
      ...rocks(0xb5916c),
      grass(0xd8bc62, 150),
    ],
    mood: { horizon: 0xfde0b0 },
    sounds: ["wind", "crickets", "birds"],
  },
  jungle: {
    says: "lush, tropical",
    colors: { low: 0x62a552, high: 0x468d4b, path: 0xc79b70 },
    edge: { hills: 20 },
    rough: 1.1,
    hills: 3,
    lake: true,
    house: { kind: "hut", color: 0xb98f60, accent: 0x8f7a45 },
    scatter: [
      { kind: "jungle", count: 22, beyond: 120 },
      { kind: "palm", count: 11, beyond: 26 },
      { kind: "bush", count: 24, color: 0x3f8f4f },
      ...rocks(0x7f8a78),
      { kind: "flowers", count: 22, color: 0xe4467c, accent: 0xf2c14e },
      grass(0x6db257),
    ],
    sounds: ["birds", "crickets"],
  },
  island: {
    says: "tropical island",
    colors: {
      low: 0x7cb85a,
      high: 0x5aa04f,
      shore: 0xf3e0b0,
      shallow: 0x5fd6cf,
      deep: 0x1f83b8,
    },
    edge: "sea",
    rough: 1,
    hills: 4,
    house: { kind: "hut", color: 0xc9a473 },
    scatter: [
      { kind: "palm", count: 19, size: [0.9, 1.25] },
      { kind: "jungle", count: 9 },
      { kind: "bush", count: 18, color: 0x4f9a50 },
      ...rocks(0x8f8a80),
      { kind: "flowers", count: 20, color: 0xe4467c, accent: 0xffffff },
      grass(0x7fc062),
    ],
    sounds: ["waves", "birds"],
  },
  coast: {
    says: "windy, coastal",
    colors: { low: 0x86b05c, high: 0x6f9c53, shore: 0xc9bfa2, deep: 0x2f6688 },
    edge: "sea",
    rough: 1.3,
    hills: 4.4,
    house: { kind: "cabin", color: 0xf1ece0, accent: 0x5a5f66 },
    scatter: [
      { kind: "bush", count: 20, color: 0x6f9450 },
      { kind: "oak", count: 5, size: [0.6, 0.85] },
      ...rocks(0x8b8d8e),
      { kind: "flowers", count: 30, color: 0xd98ac0, accent: 0xffffff },
      grass(0x93b865, 130),
    ],
    sounds: ["waves", "wind", "gulls"],
  },
};

const COLORS: LandSpec["colors"] = {
  low: 0,
  high: 0,
  steep: 0x9a8468,
  shore: 0xd9c795,
  path: 0xdcc497,
  shallow: 0x74bfc9,
  deep: 0x35789a,
};

const MOOD: Mood = {
  zenith: 0x4d9bd6,
  horizon: 0xe3f1f5,
  sun: 0xfff0d2,
  sunStrength: 2.8,
  sunFrom: [225, 42],
  sky: 0xdceaff,
  ground: 0x9c8f70,
  glow: 1.3,
  fog: [55, 210],
  clouds: 8,
};

/** A simple landscape, for a region that nobody has built a world for yet. */
export function generateWorld(region: Region): World {
  const recipe = RECIPES[region.landscape];
  const rng = seeded(`${region.id} plan`);
  // The hills are on one side, and the house and the lake on the other. The
  // visitor starts in the south, so nothing rises or floods there.
  const side = rng() < 0.5 ? -1 : 1;
  const start: [number, number] = [0, 20];
  const house: [number, number] = [side * -6, -3 - rng() * 4];
  const hills: LandSpec["hills"] = [
    [side * (13 + rng() * 5), -12 - rng() * 6, 13, recipe.hills],
    [side * 19, 3 + rng() * 4, 10, recipe.hills * 0.7],
  ];
  if (recipe.lake && rng() < 0.7) {
    hills.push([side * -17, 5 + rng() * 3, 9, -4.5]);
  }
  return {
    place: "",
    note: `Nobody has built this world yet. For now it is a simple ${recipe.says} landscape, a rough guess at what it looks like there.`,
    sources: [],
    mood: { ...MOOD, ...recipe.mood },
    land: {
      base: 1.7,
      rough: recipe.rough,
      hills,
      flats: [
        [house[0], house[1], 5, 2],
        [start[0], start[1], 4, 1.7],
      ],
      paths: [
        {
          width: 1.7,
          points: [
            [0, 27],
            [0, 15],
            [house[0] / 3, 5],
            [house[0], house[1] + 2.6],
          ],
        },
      ],
      edge: recipe.edge,
      colors: { ...COLORS, far: recipe.colors.high, ...recipe.colors },
    },
    start: { at: start, turn: 180 },
    props: recipe.house ? [{ ...recipe.house, at: house }] : [],
    scatter: recipe.scatter,
    birds: { count: 2, color: 0xf3f1ec },
    spots: [],
    sounds: recipe.sounds,
  };
}
