import type { World } from "../world.ts";
import { DAY, GREEN, row } from "./common.ts";

/** Western Czechia */
export const WESTERN_CZECHIA: World = {
  place: "Karlovy Vary, in Bohemia",
  note: "A spa town of pastel houses in a wooded valley, with more than 80 hot springs. It is named after Charles IV, who founded it in the 14th century.",
  sources: ["https://en.wikipedia.org/wiki/Karlovy_Vary"],
  mood: {
    ...DAY,
    zenith: 0x6aa3cf,
    horizon: 0xf3ead6,
    sun: 0xffe6be,
    sunStrength: 2.6,
    sunFrom: [210, 38],
    clouds: 10,
  },
  land: {
    base: 1.7,
    rough: 0.6,
    hills: [
      [-19, -15, 13, 6],
      [20, -18, 13, 5],
      [-22, 12, 9, 3],
    ],
    flats: [
      [-18, -14, 6.5, 7.6],
      [5, -11, 10, 1.9],
      [13, 8, 7, 1.8],
    ],
    rivers: [
      {
        width: 4.6,
        depth: 1.9,
        bank: 1.2,
        points: [
          [-120, 10],
          [-30, 5],
          [-10, 2],
          [10, 0],
          [30, 1],
          [120, 12],
        ],
      },
    ],
    paths: [
      {
        width: 2.2,
        points: [
          [0, 27],
          [0, 14],
          [0, 6],
        ],
      },
      {
        width: 2.4,
        points: [
          [0, -4.4],
          [4, -6.2],
          [14, -6.4],
        ],
      },
      {
        width: 1.6,
        points: [
          [0, -4.4],
          [-6, -5.6],
          [-11, -7],
        ],
      },
      {
        width: 1.7,
        points: [
          [0, 13],
          [6, 12.4],
          [10, 12],
        ],
      },
    ],
    edge: { hills: 20 },
    colors: {
      ...GREEN,
      low: 0x84b05a,
      high: 0x6c9a4c,
      steep: 0x857f70,
      far: 0x5f8656,
      shallow: 0x7fae9f,
      deep: 0x3a6a68,
    },
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "colonnade", at: [8, -11.5] },
    { kind: "geyser", at: [-3.4, -8.4] },
    {
      kind: "castle",
      at: [-18, -14.5],
      turn: 32,
      size: 0.68,
      color: 0xe0d3b8,
      accent: 0x9a4f3d,
    },
    { kind: "stoneBridge", at: [0, 1], level: 0.5 },
    ...row(
      "plaster",
      [9.6, 6.4],
      [5.2, 0.2],
      [
        { turn: 0, color: 0xf0cf8f, accent: 0x9a4f3d },
        { turn: 0, color: 0xe9b5a5, accent: 0x7a4a40 },
        { turn: 0, color: 0xb9d0b0, accent: 0x9a4f3d },
      ],
    ),
    {
      kind: "plaster",
      at: [20.5, -5],
      turn: -60,
      color: 0xb5c8dc,
      accent: 0x7a4a40,
    },
    { kind: "barrels", at: [6.4, 14.6], turn: 200 },
    ...row("lamp", [1.8, -5], [7, -0.3], [{}, {}, {}]),
    { kind: "bench", at: [6, -4.6], turn: 180 },
  ],
  scatter: [
    {
      kind: "spruce",
      count: 20,
      size: [0.85, 1.25],
      beyond: 130,
      area: [19, -18, 11],
    },
    { kind: "spruce", count: 16, size: [0.85, 1.25], area: [-21, -18, 11] },
    { kind: "oak", count: 12, beyond: 60 },
    { kind: "bush", count: 12, color: 0x6f9a50 },
    { kind: "rock", count: 12, color: 0x9c988c },
    { kind: "flowers", count: 30, color: 0xe2485a, accent: 0xffffff },
    { kind: "grass", count: 110, color: 0x92bd62 },
  ],
  creatures: [{ kind: "horse", at: [-9, 13], turn: 80 }],
  birds: { count: 4, color: 0x3a3230 },
  spots: [
    {
      title: "Hot springs",
      text: "The best known is Vřídlo, and its water can reach 73 °C. Of the town's more than 80 springs, 16 are for drinking. In the 19th century, aristocrats came from all over Europe for them.",
      source: "https://en.wikipedia.org/wiki/Karlovy_Vary",
      at: [-0.4, -6.6],
    },
    {
      title: "Loket Castle",
      text: "Loket means elbow, after the sharp bend in the river around it. Charles IV was locked in its cellar as a small child. The castle now has a museum of local porcelain.",
      source: "https://en.wikipedia.org/wiki/Loket_Castle",
      at: [-9, -6.4],
    },
    {
      title: "The first Pilsner",
      text: "Pale lager was first brewed in Plzeň, by Josef Groll from Bavaria. The first batch was made on October 5, 1842, and the beer is still named after the city.",
      source: "https://en.wikipedia.org/wiki/Pilsner",
      at: [5.2, 12.2],
    },
  ],
  sounds: ["birds", "wind"],
};
