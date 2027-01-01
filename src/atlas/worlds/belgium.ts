import type { World } from "../world.ts";
import { DAY, GREEN, row, times } from "./common.ts";

/** Belgium */
export const BELGIUM: World = {
  place: "Bruges, and the hop fields of Poperinge",
  note: "A town of brick gables and canals in Flanders, with a belfry that has watched over its market since the Middle Ages.",
  sources: ["https://en.wikipedia.org/wiki/Bruges"],
  mood: {
    ...DAY,
    zenith: 0x7fa9c8,
    horizon: 0xf1e8d8,
    sun: 0xffe3ba,
    sunStrength: 2.5,
    sunFrom: [228, 32],
    clouds: 13,
    cloudColor: 0xf3efe8,
  },
  land: {
    base: 1.25,
    rough: 0.15,
    flats: [[0, -8, 22, 1.25]],
    rivers: [
      {
        width: 5,
        depth: 2,
        bank: 0.6,
        points: [
          [-120, 3],
          [120, 3],
        ],
      },
    ],
    paths: [
      {
        width: 2.2,
        points: [
          [0, 27],
          [0, 7],
        ],
      },
      {
        width: 1.8,
        points: [
          [0, 15],
          [-8, 15],
        ],
      },
    ],
    edge: { hills: 3 },
    colors: {
      ...GREEN,
      low: 0x8ab35c,
      high: 0x76a14f,
      shore: 0xa3937a,
      path: 0xc4b393,
      shallow: 0x6f9a94,
      deep: 0x34595a,
    },
    patches: [[0, -12, 14.5, 0xb8a98c]],
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "belfry", at: [0, -19] },
    { kind: "stoneBridge", at: [0, 3], level: 0, color: 0xa89a80 },
    ...row(
      "stepHouse",
      [-11.4, -7.4],
      [0, -3.35],
      [
        { turn: 90, color: 0xa9573f },
        { turn: 90, color: 0xe0cfa8, accent: 0xf5efe0 },
        { turn: 90, color: 0x8f4a3a },
        { turn: 90, color: 0xc78a55 },
      ],
    ),
    ...row(
      "stepHouse",
      [11.4, -7.4],
      [0, -3.35],
      [
        { turn: -90, color: 0xc78a55 },
        { turn: -90, color: 0x9a4f3d },
        { turn: -90, color: 0xe9ddc2, accent: 0xb5a078 },
        { turn: -90, color: 0xa9573f },
      ],
    ),
    ...row(
      "stepHouse",
      [-23.5, -3.6],
      [3.35, 0],
      [
        { color: 0x9a4f3d },
        { color: 0xe0cfa8, accent: 0xf5efe0 },
        { color: 0xa9573f },
      ],
    ),
    ...row(
      "stepHouse",
      [16, -3.6],
      [3.35, 0],
      [
        { color: 0xe0cfa8, accent: 0xf5efe0 },
        { color: 0x8f4a3a },
        { color: 0xc78a55 },
      ],
    ),
    ...row("hopRow", [-15.5, 9.8], [0, 2.1], times(6)),
    ...row("hopRow", [-20.9, 9.8], [0, 2.1], times(6)),
    { kind: "barrels", at: [7.2, -4], turn: -30 },
    { kind: "rowboat", at: [8, 3.4], turn: 84, level: -0.1, color: 0x4f5f4a },
    { kind: "rowboat", at: [-9, 2.4], turn: 95, level: -0.1, color: 0x6b4630 },
    ...row("lamp", [-4, -1.2], [8, 0], times(2)),
    ...row("lamp", [-4, -14.5], [8, 0], times(2)),
    { kind: "bench", at: [4.4, 8], turn: 180 },
    { kind: "bicycle", at: [-6.8, -4], turn: 20, color: 0x3f6f5a },
  ],
  scatter: [
    { kind: "poplar", count: 9, beyond: 70, area: [15, 15, 11] },
    { kind: "oak", count: 8, beyond: 30, area: [13, 15, 12] },
    { kind: "bush", count: 9, color: 0x6f9a50 },
    { kind: "flowers", count: 40, color: 0xe0472f, accent: 0xffffff },
    { kind: "grass", count: 100, color: 0x97bd64 },
  ],
  creatures: [{ kind: "horse", at: [9, 14], turn: 250 }],
  birds: { count: 5, color: 0x5a5550 },
  spots: [
    {
      title: "The belfry",
      text: "A steep staircase of 366 steps leads to the top, 83 meters up. The bells told the town the time and when to work, and warned it of fire. The tower leans 87 centimeters to the east.",
      source: "https://en.wikipedia.org/wiki/Belfry_of_Bruges",
      at: [0, -14],
    },
    {
      title: "Belgian beer",
      text: "Brewing it, and everything around it, is on UNESCO's list of the world's living heritage since 2016.",
      source: "https://en.wikipedia.org/wiki/Beer_in_Belgium",
      at: [5.2, -6.4],
    },
    {
      title: "Hops",
      text: "They make beer bitter, and climb up strings as they grow. About 80% of the hops in Belgium come from around Poperinge, which calls itself hoppestad, a pun on the Dutch word for capital.",
      source: "https://en.wikipedia.org/wiki/Poperinge",
      at: [-10.2, 15],
    },
  ],
  sounds: ["wind", "birds"],
};
