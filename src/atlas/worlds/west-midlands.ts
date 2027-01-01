import type { World } from "../world.ts";
import { DAY, GREEN, row } from "./common.ts";

/** West Midlands */
export const WEST_MIDLANDS: World = {
  place: "From Ironbridge to Stratford-upon-Avon",
  note: "A green river gorge that helped start the age of iron, and the canals that came with it. Shakespeare's hometown is in the same part of England.",
  sources: ["https://en.wikipedia.org/wiki/The_Iron_Bridge"],
  mood: {
    ...DAY,
    zenith: 0x7aa6c8,
    horizon: 0xf1e6d2,
    sun: 0xffe6bc,
    sunStrength: 2.5,
    sunFrom: [218, 34],
    clouds: 12,
  },
  land: {
    base: 1.7,
    rough: 0.6,
    hills: [
      [-16, -20, 14, 5],
      [16, -21, 14, 4.4],
    ],
    flats: [
      [0, -15, 6, 1.9],
      [12, 2, 8, 1.7],
      [-12, 2, 8, 1.7],
    ],
    rivers: [
      {
        width: 8,
        depth: 2.3,
        bank: 2,
        points: [
          [-120, -2],
          [-30, -9],
          [0, -8],
          [30, -9],
          [120, 2],
        ],
      },
      {
        width: 4.4,
        depth: 1.9,
        bank: 0.5,
        points: [
          [-120, 12],
          [-8, 12],
        ],
      },
    ],
    paths: [
      {
        width: 2.2,
        points: [
          [0, 27],
          [0, 12],
          [0, -1],
        ],
      },
      {
        width: 1.8,
        points: [
          [0, 7],
          [-7, 7.6],
          [-20, 8],
        ],
      },
      {
        width: 1.8,
        points: [
          [0, 5],
          [7, 5.4],
          [18, 5.4],
        ],
      },
      {
        width: 1.8,
        points: [
          [0, -15],
          [-1, -19],
        ],
      },
    ],
    edge: { hills: 13 },
    colors: {
      ...GREEN,
      low: 0x82ae55,
      high: 0x6a9a49,
      steep: 0x86806a,
      far: 0x6f9058,
      shallow: 0x7f9f8c,
      deep: 0x3f6258,
    },
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "ironBridge", at: [0, -8], level: 0 },
    { kind: "narrowboat", at: [-14.4, 12], turn: 90, level: 0 },
    {
      kind: "narrowboat",
      at: [-25.4, 12],
      turn: 90,
      level: 0,
      color: 0x2f5f4a,
    },
    { kind: "timberHouse", at: [8.4, 1], turn: 0 },
    { kind: "timberHouse", at: [15, 0.6], turn: -8, color: 0xe9d5a8 },
    { kind: "timberHouse", at: [17.4, 10], turn: 200 },
    ...row(
      "plaster",
      [-4, -19.4],
      [7.6, 0],
      [
        { color: 0xa9573f, accent: 0x5c5f64, turn: 18 },
        { color: 0x9a4f3d, accent: 0x5c5f64, turn: -18 },
      ],
    ),
    { kind: "bench", at: [-5, 5.6], turn: 0 },
    { kind: "signpost", at: [2, 8.4], turn: -10 },
    { kind: "lamp", at: [2.2, 0.6] },
    { kind: "lamp", at: [-2.2, 0.6] },
  ],
  scatter: [
    { kind: "oak", count: 26, size: [0.8, 1.2], beyond: 90 },
    { kind: "bush", count: 20, color: 0x6f9a50, beyond: 30 },
    { kind: "rock", count: 12, color: 0x9a9484 },
    { kind: "reeds", count: 12, heights: [-0.3, 0.4] },
    { kind: "flowers", count: 30, color: 0x6f7fe0, accent: 0xffffff },
    { kind: "grass", count: 120, color: 0x90bb60 },
  ],
  creatures: [
    { kind: "sheep", at: [9, 16], turn: 30 },
    { kind: "sheep", at: [12.4, 18.4], turn: 190 },
  ],
  birds: { count: 4, color: 0x3a3230 },
  spots: [
    {
      title: "The Iron Bridge",
      text: "It opened in 1781, and was the first major bridge in the world made of cast iron. It has almost 1,700 separate parts.",
      source: "https://en.wikipedia.org/wiki/The_Iron_Bridge",
      at: [2, 1.8],
    },
    {
      title: "Narrowboats",
      text: "They are just over two meters wide, to fit through narrow locks. Many were painted with roses and castles. Around Birmingham, more than 100 miles of canals can still be traveled.",
      source: "https://en.wikipedia.org/wiki/Narrowboat",
      at: [-11, 8.4],
    },
    {
      title: "Shakespeare's Birthplace",
      text: "Modeled on the half-timbered house in Stratford-upon-Avon where he is believed to have been born in 1564. His father made and sold gloves there.",
      source: "https://en.wikipedia.org/wiki/Shakespeare%27s_Birthplace",
      at: [8.4, 5.4],
    },
  ],
  sounds: ["birds", "wind"],
};
