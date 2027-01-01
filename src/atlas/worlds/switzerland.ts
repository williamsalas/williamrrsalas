import type { World } from "../world.ts";
import { DAY, GREEN } from "./common.ts";

/** Switzerland */
export const SWITZERLAND: World = {
  place: "A valley near Zermatt",
  note: "An alpine meadow below the Matterhorn, with wooden chalets and cows that spend the summer higher up. The mountain stands on the border with Italy.",
  sources: ["https://en.wikipedia.org/wiki/Matterhorn"],
  mood: {
    ...DAY,
    zenith: 0x2f82d0,
    horizon: 0xd6ecf7,
    sun: 0xfff4dc,
    sunStrength: 3,
    sunFrom: [140, 40],
  },
  land: {
    base: 1.9,
    rough: 0.8,
    hills: [
      [-7, -18, 17, 2.4],
      [18, -16, 15, 4],
      [24, 6, 10, 2.4],
      [-15, 5, 10.5, -5.5],
    ],
    flats: [
      [12, -5, 6, 2.6],
      [18, 6, 5, 2.8],
      [9, 9, 4, 2],
    ],
    paths: [
      {
        width: 1.9,
        points: [
          [1, 27],
          [1, 15],
          [3, 6],
          [7, 0],
          [14, -9],
        ],
      },
      {
        width: 1.5,
        points: [
          [2.4, 8],
          [-2, 2],
          [-5, -2.5],
        ],
      },
    ],
    edge: { hills: 24 },
    colors: {
      ...GREEN,
      low: 0x84b95a,
      high: 0x6fa54c,
      steep: 0x8d8f88,
      far: 0x8f9aa8,
      shallow: 0x7fd0cf,
      deep: 0x2f86a0,
    },
  },
  start: { at: [1, 23], turn: 180 },
  props: [
    { kind: "matterhorn", at: [-7.5, -18], size: 0.8 },
    { kind: "chalet", at: [12, -4.5], turn: -32 },
    { kind: "chalet", at: [18.5, 6.5], turn: -70, size: 0.92, color: 0x8f5f3c },
    { kind: "raccard", at: [18.5, -11.5], turn: -40 },
    { kind: "raccard", at: [9.2, 10], turn: -60, size: 0.85 },
    { kind: "woodFence", at: [6.6, 15], turn: 78 },
    { kind: "woodFence", at: [5.8, 19.2], turn: 80 },
    { kind: "bench", at: [-7, -0.6], turn: 245 },
    { kind: "signpost", at: [4.6, 5.2], turn: -10 },
  ],
  scatter: [
    {
      kind: "spruce",
      count: 20,
      size: [0.8, 1.25],
      beyond: 90,
      area: [18, -19, 9],
    },
    { kind: "spruce", count: 11, size: [0.8, 1.2] },
    { kind: "boulder", count: 6, color: 0x97979a, size: [0.5, 1] },
    { kind: "rock", count: 16, color: 0xa3a3a5 },
    { kind: "flowers", count: 40, color: 0xffffff, accent: 0x5b7fd1 },
    { kind: "flowers", count: 30, color: 0xf2c14e, accent: 0xe2485a },
    { kind: "grass", count: 120, color: 0x8fc462 },
  ],
  creatures: [
    { kind: "cow", at: [-3, 11.4], turn: 60 },
    { kind: "cow", at: [-7, 15.6], turn: 130 },
    { kind: "cow", at: [11.6, 18], turn: 260, size: 0.9 },
  ],
  birds: { count: 2, color: 0x3a3230 },
  spots: [
    {
      title: "The Matterhorn",
      text: "4,478 meters high, with four faces that each look in one direction of the compass. It was first climbed in 1865, from Zermatt. Four of the seven climbers died on the way down.",
      source: "https://en.wikipedia.org/wiki/Matterhorn",
      at: [-4.6, -3],
    },
    {
      title: "A house for grain",
      text: "A raccard stands on stilts, each with a round slab of stone on top. Mice can climb the wood, but they can't get past the stone.",
      source: "https://en.wikipedia.org/wiki/Raccard",
      at: [14.6, -9.4],
    },
    {
      title: "Cows come home",
      text: "Cows graze high in the Alps in summer. In late September or early October they walk back down to the valley, which is called an Alpabzug here.",
      source: "https://en.wikipedia.org/wiki/Almabtrieb",
      at: [-0.8, 13.6],
    },
  ],
  sounds: ["wind", "birds"],
};
