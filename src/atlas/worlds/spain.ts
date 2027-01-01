import type { World } from "../world.ts";
import { DAY, row, times } from "./common.ts";

/** Spain */
export const SPAIN: World = {
  place: "Consuegra, in La Mancha",
  note: "A wide, dry plain in the middle of Spain, with more vineyards than any other wine region in the world. The windmills and the castle of Consuegra look out over it.",
  sources: ["https://en.wikipedia.org/wiki/La_Mancha"],
  mood: {
    ...DAY,
    zenith: 0x3f8fd6,
    horizon: 0xfbe3b8,
    sun: 0xffe0ac,
    sunStrength: 3,
    sunFrom: [238, 36],
    clouds: 5,
  },
  land: {
    base: 1.8,
    rough: 0.7,
    hills: [
      [-17, -17, 15, 4.6],
      [-5, -19, 14, 4],
      [7, -19, 14, 3.6],
      [20, -15, 14, 4.8],
    ],
    flats: [
      [-12, 9, 6, 1.9],
      [14, 8, 8, 1.9],
      [-8, -3, 4.5, 2.2],
    ],
    paths: [
      {
        width: 2.1,
        points: [
          [0, 27],
          [0, 14],
          [-1, 5],
          [1, -4],
          [-2, -12],
        ],
      },
      {
        width: 1.6,
        points: [
          [0.4, -2],
          [9, -5],
          [15, -7],
        ],
      },
    ],
    edge: { hills: 9 },
    colors: {
      low: 0xd9b968,
      high: 0xc4a85c,
      steep: 0xb58f58,
      shore: 0xe0c58d,
      path: 0xf0dcb0,
      far: 0xbfa465,
      shallow: 0x7cc4c0,
      deep: 0x3f8f9c,
    },
    patches: [
      [-12, 9, 5.4, 0xb98a58],
      [14, 8, 7, 0xc08a5a],
    ],
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "windmill", at: [-16, -15], turn: 14 },
    { kind: "windmill", at: [-4.5, -17.5], turn: 4, size: 1.05 },
    { kind: "windmill", at: [6.5, -18], turn: -8 },
    { kind: "castle", at: [19, -14.5], turn: -18, size: 0.78 },
    { kind: "whiteHouse", at: [-9, -3], turn: 30, accent: 0x3f74b5 },
    ...row("crocusRow", [-12.5, 6.2], [0, 1.35], times(5)),
    ...row("vineRow", [11.2, 3.4], [0, 2], times(5)),
    ...row("vineRow", [16.6, 3.4], [0, 2], times(5)),
    { kind: "signpost", at: [1.9, 7], turn: 10 },
    { kind: "cypress", at: [-13.5, -4.2] },
    { kind: "cypress", at: [-12.6, -6.4], size: 0.85 },
  ],
  scatter: [
    { kind: "olive", count: 16, size: [0.9, 1.25], beyond: 60 },
    { kind: "bush", count: 14, color: 0x9a9a52, beyond: 30 },
    { kind: "rock", count: 14, color: 0xcbb48c },
    { kind: "boulder", count: 4, color: 0xc0a982, size: [0.5, 0.8] },
    { kind: "flowers", count: 22, color: 0xe0472f, accent: 0xf2c14e },
    { kind: "grass", count: 110, color: 0xd6bd68 },
  ],
  creatures: [{ kind: "donkey", at: [-5.4, 1.4], turn: 70 }],
  birds: { count: 3, color: 0x3a3230 },
  spots: [
    {
      title: "The giants of Don Quixote",
      text: "Windmills spread through La Mancha in the 16th century, to grind grain. Cervantes put them in Don Quixote in 1605, and they have been a symbol of the region ever since.",
      source: "https://en.wikipedia.org/wiki/La_Mancha",
      at: [-3, -12.6],
    },
    {
      title: "Red gold",
      text: "Saffron is the red threads in the middle of a crocus. It takes about 150 flowers, picked by hand, to get a single gram. La Mancha is one of the places in Spain that grow it.",
      source: "https://en.wikipedia.org/wiki/Saffron",
      at: [-7.4, 9],
    },
    {
      title: "A castle of knights",
      text: "King Alfonso VIII gave the castle of Consuegra to the Knights of Saint John in 1183. It stands on the same hill as the windmills.",
      source: "https://en.wikipedia.org/wiki/Castle_of_La_Muela",
      at: [16.6, -7.6],
    },
  ],
  sounds: ["wind", "crickets"],
};
