import type { World } from "../world.ts";
import { DAY, GREEN, row, times } from "./common.ts";

/** Southern Senegal & Guinea-Bissau */
export const SOUTHERN_SENEGAL: World = {
  place: "A village in Lower Casamance",
  note: "Rice fields, tall kapok trees and creeks full of mangroves, along the Casamance River in the south of Senegal. Many Jola people live here, in small villages.",
  sources: [
    "https://en.wikipedia.org/wiki/Casamance",
    "https://en.wikipedia.org/wiki/Jola_people",
  ],
  mood: {
    ...DAY,
    zenith: 0x4f9fd0,
    horizon: 0xffe6bd,
    sun: 0xffdfa6,
    sunStrength: 2.9,
    sunFrom: [120, 36],
    ground: 0xb08a5c,
    clouds: 11,
  },
  land: {
    base: 1.3,
    rough: 0.5,
    flats: [
      [9, 0, 8, 1.5],
      [-11, 9, 8, 1],
      [0, 16, 5, 1.4],
    ],
    rivers: [
      {
        width: 9,
        depth: 1.9,
        bank: 4,
        points: [
          [-120, -6],
          [-30, -12],
          [-8, -15],
          [10, -17],
          [40, -14],
          [120, -24],
        ],
      },
    ],
    paths: [
      {
        width: 2,
        points: [
          [0, 27],
          [0, 14],
          [1, 5],
          [0, -4],
          [-1, -9],
        ],
      },
      {
        width: 1.6,
        points: [
          [0.8, 7],
          [5, 4],
          [8, 3.6],
        ],
      },
    ],
    edge: { hills: 3 },
    colors: {
      ...GREEN,
      low: 0x8fb04c,
      high: 0x7fa146,
      steep: 0xa87f50,
      shore: 0xc9a672,
      path: 0xd9a46c,
      far: 0x5f8f48,
      shallow: 0x86a88a,
      deep: 0x3f6f66,
    },
    patches: [[9, -1, 8.5, 0xcf9c66]],
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "impluvium", at: [9.5, -3], turn: -20 },
    { kind: "kapok", at: [-8, -3.5], size: 1.1 },
    { kind: "kapok", at: [19, 11], size: 0.95 },
    ...row("ricePaddy", [-7.6, 5.4], [0, 4.3], times(4)),
    ...row("ricePaddy", [-12.9, 5.4], [0, 4.3], times(4)),
    ...row("ricePaddy", [-18.2, 5.4], [0, 4.3], times(3)),
    { kind: "pirogue", at: [3, -12.4], turn: 70, level: 0.05 },
    {
      kind: "pirogue",
      at: [-5, -14.4],
      turn: 100,
      level: 0.05,
      color: 0x3f74b5,
    },
    { kind: "mangrove", at: [9.5, -12.6] },
    { kind: "mangrove", at: [13.6, -13], size: 1.15 },
    { kind: "mangrove", at: [-12, -10.6], size: 1.1 },
    { kind: "mangrove", at: [-16.4, -9.4] },
    { kind: "mangrove", at: [-20.6, -9], size: 1.2 },
    { kind: "mangrove", at: [18, -12.4], size: 1.1 },
  ],
  scatter: [
    { kind: "palm", count: 22, size: [0.9, 1.3], beyond: 90 },
    { kind: "mangrove", count: 14, beyond: 30, heights: [-0.35, 0.5] },
    { kind: "bush", count: 20, color: 0x6f9a42, beyond: 50 },
    { kind: "reeds", count: 20, heights: [-0.3, 0.5] },
    { kind: "flowers", count: 20, color: 0xe0472f, accent: 0xf2c14e },
    { kind: "grass", count: 130, color: 0xa3b856 },
  ],
  creatures: [
    { kind: "goat", at: [4.4, 9.4], turn: 300 },
    { kind: "goat", at: [6.6, 11.4], turn: 40, size: 0.8 },
  ],
  birds: { count: 6, color: 0xffffff },
  spots: [
    {
      title: "A house that catches rain",
      text: "The roof slopes inward to an opening over a courtyard, where the rain falls in. Houses like this are found in several parts of West and Central Africa. In Senegal they can be round.",
      source: "https://en.wikipedia.org/wiki/Impluvium",
      at: [5.4, 2.6],
    },
    {
      title: "Rice, for a thousand years",
      text: "Jola farmers have grown rice in wet fields for at least a thousand years, and it is closely tied to their traditional religion. West Africa has a rice of its own, first grown about 3,000 years ago.",
      source: "https://en.wikipedia.org/wiki/Jola_people",
      at: [-4, 9.6],
    },
    {
      title: "The kapok tree",
      text: "Its roots stand out from the trunk like walls. The seeds come wrapped in a light fiber that floats and keeps water out.",
      source: "https://en.wikipedia.org/wiki/Ceiba_pentandra",
      at: [-3.6, -2.6],
    },
  ],
  sounds: ["birds", "crickets", "waves"],
};
