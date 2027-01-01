import type { World } from "../world.ts";
import { DAY, GREEN, row, times } from "./common.ts";

/** Scottish Lowlands & Central Belt */
export const SCOTTISH_LOWLANDS: World = {
  place: "Between Stirling and the Firth of Forth",
  note: "The low, green middle of Scotland, where most of its people live. To the north the land rises to the Highlands, and to the east the River Forth opens into the sea.",
  sources: ["https://en.wikipedia.org/wiki/Central_Belt"],
  mood: {
    ...DAY,
    zenith: 0x6f9cc4,
    horizon: 0xf3dfc9,
    sun: 0xffdcae,
    sunStrength: 2.6,
    sunFrom: [240, 24],
    clouds: 13,
    cloudColor: 0xf3e9e2,
  },
  land: {
    base: 2,
    rough: 0.9,
    hills: [[15, 2, 13, 5.5]],
    flats: [
      [15, 1.5, 7, 7.4],
      [-12, 9, 7, 2],
    ],
    rivers: [
      {
        width: 19,
        depth: 3.4,
        bank: 4,
        points: [
          [-140, -26],
          [-40, -19],
          [0, -18],
          [40, -19],
          [140, -30],
        ],
      },
    ],
    paths: [
      {
        width: 2,
        points: [
          [-1, 27],
          [-1, 15],
          [0, 6],
          [-2, -3],
        ],
      },
      {
        width: 1.7,
        points: [
          [-0.8, 12],
          [6, 12.6],
          [13, 11.5],
        ],
      },
    ],
    edge: { hills: 20 },
    colors: {
      ...GREEN,
      low: 0x86aa58,
      high: 0x759b4e,
      steep: 0x7d7c76,
      shore: 0xb0a68e,
      far: 0x7c8a78,
      shallow: 0x7fa0a8,
      deep: 0x3a5c70,
    },
  },
  start: { at: [-1, 23], turn: 180 },
  props: [
    { kind: "forthBridge", at: [0, -19], level: 0.3, size: 0.88 },
    {
      kind: "castle",
      at: [15, 1.5],
      turn: -12,
      size: 0.78,
      color: 0xa8a195,
      accent: 0x5c6066,
    },
    {
      kind: "cabin",
      at: [-18.5, -1],
      turn: 62,
      color: 0xefe9dc,
      accent: 0x5c6066,
    },
    { kind: "barn", at: [-20, 5.5], turn: 80, color: 0xa39f92 },
    ...row("woodFence", [-5.6, 4.2], [-4.2, 0.2], times(3)),
    ...row("woodFence", [-5, 15.4], [-4.2, -0.2], times(3)),
    { kind: "rowboat", at: [5.6, -6.2], turn: 60, color: 0x3f6f8f },
    { kind: "bench", at: [-5, -4.4], turn: 180 },
  ],
  scatter: [
    { kind: "oak", count: 9, beyond: 50 },
    { kind: "pine", count: 9, size: [0.9, 1.2], beyond: 40, area: [19, 17, 8] },
    { kind: "bush", count: 22, color: 0x8f6f9a, beyond: 30 },
    { kind: "boulder", count: 6, color: 0x8f8d88, size: [0.5, 1] },
    { kind: "rock", count: 16, color: 0x97958f },
    { kind: "flowers", count: 32, color: 0xa56fc0, accent: 0xffffff },
    { kind: "grass", count: 130, color: 0x97b763 },
  ],
  creatures: [
    { kind: "horse", at: [-10, 10.6], turn: 70 },
    { kind: "horse", at: [-14.2, 8], turn: 20, size: 0.94 },
  ],
  birds: { count: 4, color: 0xffffff },
  spots: [
    {
      title: "The Forth Bridge",
      text: "Trains have crossed it since 1890, when its spans were the longest of their kind in the world. “Painting the Forth Bridge” still means a job that never ends.",
      source: "https://en.wikipedia.org/wiki/Forth_Bridge",
      at: [-2, -5],
    },
    {
      title: "Clydesdale horses",
      text: "They pulled plows and carts of coal in Lanarkshire, and heavy loads in Glasgow. There are now fewer than 5,000 in the world.",
      source: "https://en.wikipedia.org/wiki/Clydesdale_horse",
      at: [-6.4, 9.6],
    },
    {
      title: "A castle on a crag",
      text: "Stirling Castle guarded what was the last crossing of the River Forth before the sea. Mary, Queen of Scots, was crowned there in 1542.",
      source: "https://en.wikipedia.org/wiki/Stirling_Castle",
      at: [13, 11],
    },
  ],
  sounds: ["wind", "waves", "gulls"],
};
