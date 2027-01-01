import type { World } from "../world.ts";
import { DAY, GREEN, row, times } from "./common.ts";

/** Southeastern England */
export const SOUTHEASTERN_ENGLAND: World = {
  place: "The coast of Kent",
  note: "Chalk cliffs on the English Channel, with hop gardens and oast houses behind them. The same chalk comes up again on the other side, in Normandy.",
  sources: ["https://en.wikipedia.org/wiki/White_Cliffs_of_Dover"],
  mood: {
    ...DAY,
    zenith: 0x5a9fd6,
    horizon: 0xe9f1f1,
    sunStrength: 2.8,
    sunFrom: [200, 40],
    clouds: 9,
  },
  land: {
    base: 6.4,
    rough: 0.7,
    flats: [
      [-9, -7, 7, 6.6],
      [13, -14, 5, 7],
      [-10, 9, 7, 6.4],
    ],
    paths: [
      {
        width: 1.9,
        points: [
          [0, 22],
          [0, 12],
          [1, 3],
          [7, -5],
          [11, -10],
        ],
      },
      {
        width: 1.6,
        points: [
          [0.8, 3.6],
          [-4, 0],
          [-7.6, -2],
        ],
      },
    ],
    edge: "sea",
    colors: {
      ...GREEN,
      low: 0x8fbb5e,
      high: 0x86b457,
      steep: 0xf4f2ea,
      shore: 0xe6e2d4,
      path: 0xe9e2cb,
      shallow: 0x7fc4c4,
      deep: 0x2f7498,
    },
  },
  start: { at: [0, 19.5], turn: 180 },
  props: [
    { kind: "lighthouse", at: [13.5, -14], color: 0xf7f5ee, accent: 0xf7f5ee },
    { kind: "oast", at: [-9.5, -7], turn: 24 },
    { kind: "barn", at: [-16, -2], turn: 60, color: 0x4a423c },
    ...row("hopRow", [-9, 6], [0, 2.2], times(5)),
    ...row("hopRow", [-14.4, 6], [0, 2.2], times(5)),
    ...row("woodFence", [5.4, 12], [0.2, -4.2], times(2, { turn: 90 })),
    { kind: "bench", at: [18, 2], turn: 90 },
    { kind: "ship", at: [44, 8], turn: 20, level: 0.1, accent: 0xf3ead6 },
  ],
  scatter: [
    { kind: "oak", count: 12, size: [0.8, 1.1] },
    { kind: "bush", count: 16, color: 0x7f9a50 },
    { kind: "rock", count: 12, color: 0xeeebe0 },
    { kind: "flowers", count: 40, color: 0xe0472f, accent: 0xffffff },
    { kind: "flowers", count: 20, color: 0x8f6fd0, accent: 0xf2c14e },
    { kind: "grass", count: 150, color: 0x9dc468 },
  ],
  creatures: [
    { kind: "sheep", at: [10.4, 6], turn: 40 },
    { kind: "sheep", at: [13, 9], turn: 210 },
    { kind: "sheep", at: [14.6, 4.4], turn: 320, size: 0.8 },
  ],
  birds: { count: 8, color: 0xffffff },
  spots: [
    {
      title: "The White Cliffs of Dover",
      text: "They are made of chalk with streaks of black flint, laid down in the time of the dinosaurs. The cliffs reach a height of 110 meters.",
      source: "https://en.wikipedia.org/wiki/White_Cliffs_of_Dover",
      at: [17.6, -2.4],
    },
    {
      title: "An oast house",
      text: "Hops for beer were spread out on its floors to dry over a fire. The white cowl on the roof turned with the wind, to let the hot air out.",
      source: "https://en.wikipedia.org/wiki/Oast_house",
      at: [-6.2, -1.6],
    },
    {
      title: "South Foreland Lighthouse",
      text: "The first lighthouse to use an electric light. On Christmas Eve 1898, Marconi's equipment here received the first ship-to-shore radio message.",
      source: "https://en.wikipedia.org/wiki/South_Foreland_Lighthouse",
      at: [10.6, -9.6],
    },
  ],
  sounds: ["waves", "gulls", "wind"],
};
