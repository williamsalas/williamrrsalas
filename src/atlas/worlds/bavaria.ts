import type { World } from "../world.ts";
import { DAY, GREEN } from "./common.ts";

/** Bavaria & Western Austria */
export const BAVARIA: World = {
  place: "A village in the northern Alps",
  note: "Meadows, onion domes and a maypole, where Bavaria meets the Alps and Austria. The castle on the rock looks older than it is.",
  sources: ["https://en.wikipedia.org/wiki/Neuschwanstein_Castle"],
  mood: {
    ...DAY,
    zenith: 0x3f8fd8,
    horizon: 0xe6f1ec,
    sunStrength: 2.9,
    sunFrom: [160, 40],
  },
  land: {
    base: 1.8,
    rough: 0.8,
    hills: [
      [-12, -17, 15, 4.6],
      [20, -20, 13, 4],
      [20, 13, 9.5, -5],
    ],
    flats: [
      [-12, -18, 7.5, 7.4],
      [11, -7, 6, 2],
      [0, 1, 5, 1.8],
      [-14, 7, 5, 2],
    ],
    paths: [
      {
        width: 2,
        points: [
          [0, 27],
          [0, 15],
          [1, 7],
          [4, 1],
          [9, -1.5],
        ],
      },
      {
        width: 1.6,
        points: [
          [1, 7],
          [-3, 1],
          [-5, -5.5],
        ],
      },
    ],
    edge: { hills: 32 },
    colors: {
      ...GREEN,
      low: 0x84bb58,
      high: 0x6fa94c,
      steep: 0x8a8d80,
      far: 0x7f95a0,
      shallow: 0x7fc4c4,
      deep: 0x2f7690,
    },
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "fairyCastle", at: [-11.5, -18], turn: 12, size: 0.95 },
    { kind: "onionChurch", at: [11, -7.5], turn: -14 },
    { kind: "maibaum", at: [-0.6, 3.4], turn: 8 },
    { kind: "chalet", at: [-14.5, 6.5], turn: 62 },
    {
      kind: "plaster",
      at: [18.6, -1.5],
      turn: -55,
      color: 0xf3e3bd,
      accent: 0x8a5a44,
    },
    { kind: "chalet", at: [-17.5, 15], turn: 80, size: 0.9, color: 0x6f4630 },
    { kind: "bench", at: [3.4, 6.4], turn: -60 },
    { kind: "barrels", at: [-10.4, 10.6], turn: 50, size: 0.7 },
    { kind: "woodFence", at: [6, 13], turn: 70 },
    { kind: "woodFence", at: [5, 17.2], turn: 84 },
  ],
  scatter: [
    {
      kind: "spruce",
      count: 26,
      size: [0.85, 1.3],
      beyond: 150,
      area: [-15, -13, 12],
    },
    { kind: "spruce", count: 13, size: [0.85, 1.3], area: [20, -18, 9] },
    { kind: "oak", count: 6, beyond: 20 },
    { kind: "rock", count: 12, color: 0xa3a3a0 },
    { kind: "flowers", count: 50, color: 0xf2c14e, accent: 0xffffff },
    { kind: "grass", count: 120, color: 0x93c862 },
  ],
  creatures: [
    { kind: "cow", at: [10.6, 11], turn: 230 },
    { kind: "cow", at: [9, 16.6], turn: 300, size: 0.9 },
    { kind: "cow", at: [-7, 15], turn: 100 },
  ],
  birds: { count: 3, color: 0x3a3230 },
  spots: [
    {
      title: "Neuschwanstein",
      text: "King Ludwig II of Bavaria had it built in the 19th century, to get away from Munich and in honor of Richard Wagner. It later inspired the castle of Sleeping Beauty at Disneyland.",
      source: "https://en.wikipedia.org/wiki/Neuschwanstein_Castle",
      at: [-5, -6.6],
    },
    {
      title: "The maypole",
      text: "Villages in the Bavarian Alps raise one on May 1. Some are painted white and blue, the colors of Bavaria, and most carry signs for the local trades.",
      source: "https://en.wikipedia.org/wiki/Maypole",
      at: [1.4, 5],
    },
    {
      title: "Onion domes",
      text: "Countless small churches in Bavaria and Austria have one. They are usually made of copper, which turns green with time.",
      source: "https://en.wikipedia.org/wiki/Onion_dome",
      at: [9.4, -2],
    },
  ],
  sounds: ["wind", "birds"],
};
