import type { World } from "../world.ts";
import { DAY, row, times } from "./common.ts";

/** Noreste & Rio Grande (Mexico & USA) */
export const NORESTE: World = {
  place: "Between Monterrey and the Rio Grande",
  note: "Ranch country under a big sky, in the northeast of Mexico and the south of Texas. The river in the middle has two names, one on each bank.",
  sources: ["https://en.wikipedia.org/wiki/Rio_Grande"],
  mood: {
    ...DAY,
    zenith: 0x4a90cf,
    horizon: 0xffd9a8,
    sun: 0xffcf94,
    sunStrength: 3,
    sunFrom: [262, 28],
    sky: 0xd6dcff,
    ground: 0xc9986a,
    clouds: 6,
    cloudColor: 0xffead2,
  },
  land: {
    base: 2,
    rough: 0.8,
    hills: [[2, -24, 16, 2]],
    flats: [
      [11, 5, 8, 2],
      [-11, 8, 6, 2],
    ],
    rivers: [
      {
        width: 6,
        depth: 1.8,
        bank: 3,
        points: [
          [-120, 6],
          [-40, -12],
          [-20, -9],
          [-4, -6],
          [10, -9],
          [24, -8],
          [60, -14],
          [120, -4],
        ],
      },
    ],
    paths: [
      {
        width: 2.2,
        points: [
          [0, 27],
          [0, 14],
          [-1, 6],
          [-1.5, 1],
        ],
      },
      {
        width: 1.7,
        points: [
          [0, 11],
          [5, 10],
          [9, 9],
        ],
      },
    ],
    edge: { hills: 20 },
    colors: {
      low: 0xd9b777,
      high: 0xb5a862,
      steep: 0xb98f62,
      shore: 0xd9c08a,
      path: 0xf0d9aa,
      far: 0x9a9a72,
      shallow: 0x8fb5a0,
      deep: 0x4f7f78,
    },
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "saddleMountain", at: [1, -20.5], turn: 4 },
    { kind: "ranch", at: [11.5, 4], turn: -24 },
    { kind: "windpump", at: [18, -1.5], turn: -10 },
    ...row("woodFence", [-15.4, 12.6], [4.2, 0], times(2)),
    ...row("woodFence", [-17.6, 6.4], [0, 4.2], times(2, { turn: 90 })),
    { kind: "mesquite", at: [-6.4, 0.8], size: 1.3 },
    { kind: "mesquite", at: [5, 0.4], size: 1.1 },
    { kind: "mesquite", at: [16.6, 11], size: 1.2 },
    { kind: "barrels", at: [6.8, 3.4], turn: 50, size: 0.7 },
  ],
  scatter: [
    { kind: "mesquite", count: 11, size: [0.8, 1.2], beyond: 60 },
    { kind: "pricklyPear", count: 20, size: [0.9, 1.4], beyond: 20 },
    { kind: "agave", count: 9, color: 0x9ab5a0 },
    { kind: "bush", count: 18, color: 0xa5a35c, beyond: 50 },
    { kind: "rock", count: 16, color: 0xc4a47c },
    { kind: "reeds", count: 18, heights: [-0.3, 0.4] },
    { kind: "flowers", count: 20, color: 0xf2c14e, accent: 0x7d6bd0 },
    { kind: "grass", count: 100, color: 0xd4b96c },
  ],
  creatures: [
    { kind: "goat", at: [-13.6, 9.8], turn: 60 },
    { kind: "goat", at: [-11.4, 7], turn: 150, size: 0.85 },
    { kind: "goat", at: [-14.4, 6.2], turn: 20, size: 0.7 },
    { kind: "longCow", at: [19.5, 7], turn: 250 },
  ],
  birds: { count: 3, color: 0x3a3230 },
  spots: [
    {
      title: "Saddle Hill",
      text: "Cerro de la Silla got its name from its shape. It is the symbol of Monterrey, and its highest peak reaches 1,820 meters.",
      source: "https://en.wikipedia.org/wiki/Cerro_de_la_Silla",
      at: [-8.4, -1.6],
    },
    {
      title: "One river, two names",
      text: "In the United States this is the Rio Grande, the big river. In Mexico it is the Río Bravo, the wild one. It starts in Colorado, and is the border from El Paso to the Gulf of Mexico.",
      source: "https://en.wikipedia.org/wiki/Rio_Grande",
      at: [-1.4, -0.6],
    },
    {
      title: "Cabrito",
      text: "Roast young goat is the dish of Monterrey and the state of Nuevo León. It goes back to the cooking of the Spaniards who founded the city. These goats would rather not talk about it.",
      source: "https://en.wikipedia.org/wiki/Cabrito",
      at: [-8, 9.6],
    },
  ],
  sounds: ["wind", "crickets"],
};
