import type { World } from "../world.ts";
import { DAY, GREEN, row } from "./common.ts";

/** Portugal */
export const PORTUGAL: World = {
  place: "Lisbon's waterfront, and the cork country behind it",
  note: "Tiled houses above the wide mouth of the Tagus, where ships left for the ocean. Further south, cork oaks grow in open pasture.",
  sources: [
    "https://en.wikipedia.org/wiki/Bel%C3%A9m_Tower",
    "https://en.wikipedia.org/wiki/Quercus_suber",
  ],
  mood: {
    ...DAY,
    zenith: 0x3f97dc,
    horizon: 0xfdeed2,
    sun: 0xffe7b8,
    sunStrength: 3,
    sunFrom: [235, 38],
    clouds: 6,
  },
  land: {
    base: 1.9,
    rough: 0.5,
    hills: [
      [12, -14, 15, 3.6],
      [-15, 1, 11, -5],
    ],
    flats: [
      [9, -4, 8, 2.4],
      [14, 13, 6, 2],
    ],
    paths: [
      {
        width: 2.3,
        points: [
          [0, 26],
          [0, 14],
          [1, 5],
          [0, -4],
          [-2, -12],
        ],
      },
      {
        width: 1.7,
        points: [
          [0.6, 11],
          [7, 12],
          [12, 12],
        ],
      },
    ],
    edge: "sea",
    colors: {
      ...GREEN,
      low: 0xbdb565,
      high: 0xa0a856,
      steep: 0xb59a70,
      shore: 0xe8d6a8,
      path: 0xe9dfca,
      shallow: 0x6fc4c8,
      deep: 0x2373a0,
    },
  },
  start: { at: [0, 21], turn: 180 },
  props: [
    { kind: "belemTower", at: [-13.5, -3], turn: 60, level: -0.2 },
    ...row(
      "tileHouse",
      [6.6, 2.2],
      [0.3, -4.2],
      [
        { turn: -90, color: 0x4f86c0 },
        { turn: -90, color: 0xe9c95f },
        { turn: -90, color: 0x6fae9a },
        { turn: -90, color: 0xd98f7a },
      ],
    ),
    { kind: "tileHouse", at: [13.6, -8], turn: -60, color: 0x7f9fd0 },
    { kind: "tileHouse", at: [14.4, -14.6], turn: -45, color: 0xf0e6d0 },
    { kind: "corkOak", at: [10.5, 9], size: 1.2 },
    { kind: "corkOak", at: [15.4, 14.6], size: 1.3 },
    { kind: "corkOak", at: [9.2, 17], size: 1.1 },
    { kind: "corkOak", at: [20, 8.4], size: 1.1 },
    { kind: "rowboat", at: [-8.4, 9], turn: 40, color: 0x3f74b5 },
    { kind: "rowboat", at: [-10.6, 11.6], turn: 65, color: 0xd9483a },
    { kind: "ship", at: [-36, -14], turn: 70, level: 0.1 },
    ...row("lamp", [-2.8, 6], [-0.6, -6.5], [{}, {}, {}]),
    { kind: "bench", at: [-3.4, 3], turn: 270 },
  ],
  scatter: [
    { kind: "olive", count: 9, beyond: 0 },
    { kind: "pine", count: 7, size: [1, 1.3] },
    { kind: "bush", count: 14, color: 0x8f9a50 },
    { kind: "rock", count: 14, color: 0xcbb592 },
    { kind: "flowers", count: 26, color: 0x8f6fd0, accent: 0xf2c14e },
    { kind: "grass", count: 110, color: 0xc2b964 },
  ],
  birds: { count: 6, color: 0xffffff },
  spots: [
    {
      title: "Belém Tower",
      text: "A fort from the 16th century, made of pale limestone from the Lisbon area. Its carved ropes and globes belong to a style named Manueline, after King Manuel I.",
      source: "https://en.wikipedia.org/wiki/Bel%C3%A9m_Tower",
      at: [-5.6, -1],
    },
    {
      title: "Azulejos",
      text: "The word for these tiles comes from Arabic, and means polished stone. King Manuel I brought the technique to Portugal after he saw it in Seville in 1503.",
      source: "https://en.wikipedia.org/wiki/Azulejo",
      at: [3, -3],
    },
    {
      title: "A tree that gives its bark",
      text: "Cork is the bark of this oak. It can be peeled off every 9 to 12 years without hurting the tree, which can live for more than 400. Half of the world's cork comes from southern Portugal.",
      source: "https://en.wikipedia.org/wiki/Quercus_suber",
      at: [11.6, 12.6],
    },
  ],
  sounds: ["waves", "gulls", "wind"],
};
