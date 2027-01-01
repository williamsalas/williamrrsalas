import type { World } from "../world.ts";
import { DAY, GREEN } from "./common.ts";

/** Northern Spain */
export const NORTHERN_SPAIN: World = {
  place: "The green coast of Asturias and Galicia",
  note: "Mountains catch the clouds from the Atlantic, so the north gets far more rain than the rest of Spain. That is why it is called Green Spain.",
  sources: ["https://en.wikipedia.org/wiki/Green_Spain"],
  mood: {
    ...DAY,
    zenith: 0x6fa3c9,
    horizon: 0xe3ebe8,
    sunStrength: 2.5,
    sunFrom: [222, 38],
    clouds: 14,
    cloudColor: 0xf1f3f3,
  },
  land: {
    base: 3.4,
    rough: 1.1,
    hills: [
      [12, -14, 14, 2.6],
      [-20, -16, 13, 4],
      [-23, 9, 9, -6],
    ],
    flats: [
      [10, -12, 7, 5.2],
      [-10, -4, 5.5, 3.8],
      [15, 5, 6, 3.6],
    ],
    paths: [
      {
        width: 1.9,
        points: [
          [0, 26],
          [0, 15],
          [-1, 6],
          [2, -2],
          [7, -5.5],
        ],
      },
      {
        width: 1.5,
        points: [
          [-0.9, 6],
          [-6, 2.5],
          [-9, 0.8],
        ],
      },
    ],
    edge: "sea",
    colors: {
      ...GREEN,
      low: 0x74ad4f,
      high: 0x5f9a48,
      steep: 0x7f8276,
      shore: 0xa39c88,
      path: 0xcdbb92,
      shallow: 0x62a5ab,
      deep: 0x245a78,
    },
  },
  start: { at: [0, 21], turn: 180 },
  props: [
    { kind: "naranco", at: [10, -13], turn: -16 },
    { kind: "horreo", at: [-10.5, -4.5], turn: 24 },
    {
      kind: "plaster",
      at: [15.5, 4.5],
      turn: -62,
      color: 0xd9ccb0,
      accent: 0xb5603f,
    },
    {
      kind: "plaster",
      at: [18, 11],
      turn: -80,
      color: 0x8fb0c4,
      accent: 0xa8573d,
    },
    { kind: "horreo", at: [11, 12.4], turn: -50, size: 0.85 },
    { kind: "shellPost", at: [2.2, 11.4], turn: 10 },
    { kind: "shellPost", at: [0, 0.6], turn: 24 },
    { kind: "dryWall", at: [-4.6, 12], turn: 84, color: 0x97958a },
    { kind: "dryWall", at: [-4.4, 16.1], turn: 90 },
    { kind: "bench", at: [-15.4, 3.6], turn: 260 },
  ],
  scatter: [
    { kind: "oak", count: 17, size: [0.85, 1.25] },
    { kind: "pine", count: 9, size: [1, 1.35], area: [-17, -15, 9] },
    { kind: "bush", count: 20, color: 0x4f8a45 },
    { kind: "boulder", count: 6, color: 0x8b8d88, size: [0.5, 0.9] },
    { kind: "rock", count: 16, color: 0x97998f },
    { kind: "flowers", count: 24, color: 0xf2c14e, accent: 0xffffff },
    { kind: "flowers", count: 14, color: 0x5f7fd1, accent: 0xe4a0d0 },
    { kind: "grass", count: 130, color: 0x7fb956 },
  ],
  creatures: [
    { kind: "cow", at: [-8.6, 9.6], turn: 60 },
    { kind: "cow", at: [-12, 13], turn: 190, size: 0.92 },
  ],
  birds: { count: 6, color: 0xffffff },
  spots: [
    {
      title: "A hórreo",
      text: "A granary on pillars, with flat stones that keep mice out and slits that let the wind in. The oldest still standing are from the 15th century. Galicia has about 100,000 of them.",
      source: "https://en.wikipedia.org/wiki/H%C3%B3rreo",
      at: [-7.4, 0.6],
    },
    {
      title: "The way to Santiago",
      text: "Pilgrims have walked the Camino de Santiago to Galicia since the Middle Ages. Its symbol is the scallop shell, which is often found on the beaches there.",
      source: "https://en.wikipedia.org/wiki/Camino_de_Santiago",
      at: [0.3, 10.4],
    },
    {
      title: "A palace that became a church",
      text: "Modeled on Santa María del Naranco, above Oviedo. Ramiro I of Asturias had it built as a royal palace, which was finished in 842.",
      source: "https://en.wikipedia.org/wiki/Santa_Mar%C3%ADa_del_Naranco",
      at: [7.8, -6],
    },
  ],
  sounds: ["waves", "wind", "gulls"],
};
