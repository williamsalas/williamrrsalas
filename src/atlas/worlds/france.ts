import type { World } from "../world.ts";
import { DAY, GREEN, row, times } from "./common.ts";

/** France */
export const FRANCE: World = {
  place: "The Loire Valley",
  note: "Castles, vineyards and slow rivers, in a valley that is called the Garden of France. The château in the middle stands on a bridge.",
  sources: ["https://en.wikipedia.org/wiki/Loire_Valley"],
  mood: {
    ...DAY,
    zenith: 0x5fa0d8,
    horizon: 0xfcebd0,
    sun: 0xffe8bf,
    sunStrength: 2.8,
    sunFrom: [215, 38],
    clouds: 8,
  },
  land: {
    base: 1.7,
    rough: 0.4,
    hills: [[-20, 16, 10, 2]],
    flats: [
      [13, 9, 9, 1.8],
      [-12, 2, 5, 1.7],
      [12, -7, 5, 1.7],
      [-12, -7, 5, 1.7],
    ],
    rivers: [
      {
        width: 13,
        depth: 2.5,
        bank: 2.2,
        points: [
          [4, -120],
          [1, -30],
          [0, -7],
          [-6, 4],
          [-26, 9],
          [-120, 20],
        ],
      },
    ],
    paths: [
      {
        width: 2.1,
        points: [
          [1, 27],
          [2, 16],
          [6, 7],
          [11, -1],
          [14, -6.6],
        ],
      },
    ],
    edge: { hills: 5 },
    colors: {
      ...GREEN,
      low: 0x9dbb5e,
      high: 0x8aab54,
      steep: 0xa39a70,
      shore: 0xdccba0,
      path: 0xeaddbd,
      far: 0x84a25c,
      shallow: 0x86b8ae,
      deep: 0x467f86,
    },
  },
  start: { at: [1, 23], turn: 180 },
  props: [
    { kind: "chateau", at: [0, -9], level: 0 },
    ...row("vineRow", [12.4, 6], [0, 2], times(6)),
    ...row("vineRow", [17.8, 6], [0, 2], times(6)),
    ...row("poplar", [16.4, -14], [1.2, 3], times(4)),
    ...row("poplar", [-14.6, -16], [-0.8, 3.1], times(4)),
    {
      kind: "rowboat",
      at: [-4.4, 1.6],
      turn: 30,
      level: -0.1,
      color: 0x4f6f5a,
    },
    { kind: "barrels", at: [9.2, 16.6], turn: 30 },
    { kind: "bench", at: [4.6, 2.4], turn: 220 },
  ],
  scatter: [
    { kind: "oak", count: 12, size: [0.8, 1.2], beyond: 60 },
    { kind: "poplar", count: 8, beyond: 80 },
    { kind: "bush", count: 14, color: 0x6f9a50 },
    { kind: "reeds", count: 18, heights: [-0.3, 0.4] },
    { kind: "flowers", count: 40, color: 0x8f6fd0, accent: 0xffffff },
    { kind: "grass", count: 120, color: 0xa8c46a },
  ],
  birds: { count: 4, color: 0xffffff },
  spots: [
    {
      title: "A château across a river",
      text: "Chenonceau spans the River Cher. In the Second World War, one bank was occupied by the Nazis and the other was in the free zone, so people used it to escape.",
      source: "https://en.wikipedia.org/wiki/Ch%C3%A2teau_de_Chenonceau",
      at: [9.2, -2.6],
    },
    {
      title: "Wine from caves",
      text: "The stone for the châteaux of the Loire was dug out of the ground here. In Vouvray, the caves that were left became wine cellars.",
      source: "https://en.wikipedia.org/wiki/Vouvray_AOC",
      at: [8.4, 10],
    },
    {
      title: "The longest river in France",
      text: "The Loire gave the valley its name, and rivers like this one, the Cher, flow into it. In 1700, its port of Nantes had more riverboats than any other in France.",
      source: "https://en.wikipedia.org/wiki/Loire",
      at: [2, 8],
    },
  ],
  sounds: ["birds", "wind"],
};
