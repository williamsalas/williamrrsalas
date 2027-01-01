import type { World } from "../world.ts";
import { DAY, GREEN, row } from "./common.ts";

/** The Netherlands */
export const NETHERLANDS: World = {
  place: "A polder in Holland",
  note: "Flat land, straight water and a lot of sky. As much as a fifth of the Netherlands was once under the sea, and has been pumped dry.",
  sources: ["https://en.wikipedia.org/wiki/Polder"],
  mood: {
    ...DAY,
    zenith: 0x6fa9d6,
    horizon: 0xf0f0e6,
    sunStrength: 2.7,
    sunFrom: [205, 36],
    clouds: 18,
    fog: [70, 260],
  },
  land: {
    base: 1.15,
    rough: 0.08,
    flats: [[0, 0, 26, 1.15]],
    rivers: [
      {
        width: 5.4,
        depth: 1.9,
        bank: 0.6,
        points: [
          [-120, 0],
          [120, 0],
        ],
      },
      {
        width: 3.6,
        depth: 1.7,
        bank: 0.5,
        points: [
          [-8, -120],
          [-8, 0],
        ],
      },
    ],
    paths: [
      {
        width: 2,
        points: [
          [0, 27],
          [0, 4.6],
        ],
      },
      {
        width: 2,
        points: [
          [0, -4.6],
          [0, -24],
        ],
      },
      {
        width: 1.7,
        points: [
          [0, 11.4],
          [19, 11.4],
        ],
      },
    ],
    edge: { hills: 1 },
    colors: {
      ...GREEN,
      low: 0x86bb55,
      high: 0x7cb150,
      shore: 0x8a8a5c,
      path: 0xc7a58a,
      far: 0x86b45c,
      shallow: 0x7fa9ae,
      deep: 0x3f6f80,
    },
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "drawbridge", at: [0, 0], level: 0 },
    { kind: "polderMill", at: [-13.5, -6.5], turn: 25 },
    { kind: "polderMill", at: [-13, -19], turn: 20 },
    { kind: "polderMill", at: [-38, -9], turn: 25 },
    { kind: "polderMill", at: [-60, -9], turn: 25 },
    ...row(
      "bellHouse",
      [7.4, 6.4],
      [3.3, 0],
      [
        { color: 0x8f4a3a },
        { color: 0x5f4a40 },
        { color: 0xb5694a },
        { color: 0x7a3f34 },
      ],
    ),
    ...row(
      "tulipRow",
      [7, -7],
      [0, -1.5],
      [
        { color: 0xe0352f },
        { color: 0xe0352f },
        { color: 0xf5c53a },
        { color: 0xf5c53a },
        { color: 0xe86fa5 },
        { color: 0xe86fa5 },
        { color: 0xfaf3ea },
        { color: 0x7f4fb5 },
        { color: 0x7f4fb5 },
      ],
    ),
    ...row(
      "tulipRow",
      [14, -7],
      [0, -1.5],
      [
        { color: 0xe0352f },
        { color: 0xe0352f },
        { color: 0xf5c53a },
        { color: 0xf5c53a },
        { color: 0xe86fa5 },
        { color: 0xe86fa5 },
        { color: 0xfaf3ea },
        { color: 0x7f4fb5 },
        { color: 0x7f4fb5 },
      ],
    ),
    { kind: "bicycle", at: [1.9, 5.4], turn: 10, color: 0x2f2f2f },
    { kind: "bicycle", at: [2.9, 5.5], turn: 14, color: 0x3f74b5 },
    { kind: "rowboat", at: [9, 0.4], turn: 88, level: -0.1, color: 0x4f6f5a },
    { kind: "bench", at: [-4.4, 5], turn: 180 },
  ],
  scatter: [
    { kind: "poplar", count: 7, beyond: 90, area: [20, 15, 8] },
    { kind: "reeds", count: 34, heights: [-0.3, 0.6] },
    { kind: "flowers", count: 24, color: 0xffffff, accent: 0xf2c14e },
    { kind: "grass", count: 150, color: 0x94c85f },
  ],
  creatures: [
    { kind: "spottedCow", at: [-8, 10], turn: 70 },
    { kind: "spottedCow", at: [-13, 13.6], turn: 200 },
    { kind: "spottedCow", at: [-6.4, 17], turn: 320, size: 0.9 },
    { kind: "spottedCow", at: [-18, 8], turn: 110 },
  ],
  birds: { count: 7, color: 0xffffff },
  spots: [
    {
      title: "The mills of Kinderdijk",
      text: "Mills like these pumped water out of the low land. The 19 in Kinderdijk were built around 1740, and no other place in the country has so many old windmills together.",
      source: "https://en.wikipedia.org/wiki/Kinderdijk",
      at: [-4, -7],
    },
    {
      title: "Tulip mania",
      text: "In February 1637, some tulip bulbs sold for more than ten times what a skilled worker earned in a year. Then the prices collapsed.",
      source: "https://en.wikipedia.org/wiki/Tulip_mania",
      at: [2.2, -12],
    },
    {
      title: "Land from water",
      text: "A polder is low land with dikes around it, kept dry by pumping. Dutch engineers became known for it. You are standing on one.",
      source: "https://en.wikipedia.org/wiki/Polder",
      at: [-2.6, 6.6],
    },
  ],
  sounds: ["wind", "birds"],
};
