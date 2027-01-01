import type { World } from "../world.ts";
import { DAY, GREEN, row, times } from "./common.ts";

/** Devon & Somerset */
export const DEVON_SOMERSET: World = {
  place: "Between Glastonbury Tor and Dartmoor",
  note: "Deep green lanes, thatched cottages and open moor in the southwest of England. The hill with the tower rises from the flat land of Somerset.",
  sources: ["https://en.wikipedia.org/wiki/Glastonbury_Tor"],
  mood: {
    ...DAY,
    zenith: 0x6f9fc8,
    horizon: 0xf6e6cc,
    sun: 0xffe2b0,
    sunStrength: 2.6,
    sunFrom: [248, 28],
    clouds: 10,
    cloudColor: 0xfdf1e4,
  },
  land: {
    base: 1.6,
    rough: 0.8,
    hills: [
      [0, -14, 15, 4.6],
      [0, -14, 7, 2.4],
      [20, 2, 11, 3],
    ],
    flats: [
      [0, -14, 3.4, 8.4],
      [-12, 7, 6, 1.9],
    ],
    paths: [
      {
        width: 1.9,
        points: [
          [0, 27],
          [0, 15],
          [-1, 6],
          [4, -2],
          [6, -9],
          [1, -11.4],
        ],
      },
      {
        width: 1.6,
        points: [
          [-0.8, 9],
          [-6, 10],
          [-10, 11],
        ],
      },
      {
        width: 1.4,
        points: [
          [0.4, 3.4],
          [8, 5],
          [13, 5.6],
        ],
      },
    ],
    edge: { hills: 13 },
    colors: {
      ...GREEN,
      low: 0x7fb04f,
      high: 0x79a84c,
      steep: 0x86a055,
      path: 0xc9a982,
      far: 0x7a9a5a,
    },
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "torTower", at: [0, -14.5] },
    { kind: "thatched", at: [-12, 6.4], turn: 20 },
    { kind: "thatched", at: [-16, 14.6], turn: 65, color: 0xf0d9c0 },
    { kind: "granite", at: [20, 1.5], size: 1.2 },
    { kind: "granite", at: [15.6, -5], size: 0.8 },
    ...row("dryWall", [4.4, 9], [0.3, 4.1], times(4, { turn: 88 })),
    { kind: "oak", at: [-6.4, 4.4], size: 1.3 },
  ],
  scatter: [
    { kind: "oak", count: 18, size: [0.8, 1.2], beyond: 70 },
    { kind: "bush", count: 24, color: 0x8f6f9a, area: [19, 2, 11] },
    { kind: "bush", count: 16, color: 0xd6b53f, area: [18, -3, 12] },
    {
      kind: "boulder",
      count: 6,
      color: 0x97968f,
      size: [0.4, 0.8],
      area: [19, 3, 9],
    },
    { kind: "rock", count: 14, color: 0x9f9d95 },
    { kind: "flowers", count: 36, color: 0xf3a6bd, accent: 0xffffff },
    { kind: "grass", count: 140, color: 0x8fbd5c },
  ],
  creatures: [
    { kind: "pony", at: [14.4, 8.6], turn: 230 },
    { kind: "pony", at: [18, 11], turn: 290, size: 0.9 },
    { kind: "sheep", at: [-9.4, -4], turn: 40 },
    { kind: "sheep", at: [-12, -7], turn: 200 },
  ],
  birds: { count: 3, color: 0x3a3230 },
  spots: [
    {
      title: "Glastonbury Tor",
      text: "The tower is all that stands of St Michael's Church. Nobody knows for sure how the seven terraces on the slopes were made. Legends link the hill to King Arthur and the island of Avalon.",
      source: "https://en.wikipedia.org/wiki/Glastonbury_Tor",
      at: [2.4, -11.6],
    },
    {
      title: "Cob and thatch",
      text: "Cob is a mix of earth, water and straw, and Devon is known for its cob houses. Oxen used to trample it. A good roof of straw thatch can last for more than 50 years.",
      source: "https://en.wikipedia.org/wiki/Cob_(material)",
      at: [-8.4, 10.5],
    },
    {
      title: "Dartmoor ponies",
      text: "In the Middle Ages they carried tin from the mines across the moor. They are hardy, but rare: only about 300 registered ponies still live there, down from an estimated 5,000 animals in 1900.",
      source: "https://en.wikipedia.org/wiki/Dartmoor_pony",
      at: [11.6, 5.6],
    },
  ],
  sounds: ["wind", "birds"],
};
