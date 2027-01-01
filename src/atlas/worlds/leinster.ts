import type { World } from "../world.ts";
import { DAY, GREEN, row, times } from "./common.ts";

/** Leinster, Ireland */
export const LEINSTER: World = {
  place: "From the Boyne Valley to Glendalough",
  note: "The east of Ireland, where a tomb older than the pyramids lies among the fields. Monks built their round towers thousands of years later.",
  sources: [
    "https://en.wikipedia.org/wiki/Newgrange",
    "https://en.wikipedia.org/wiki/Glendalough",
  ],
  mood: {
    ...DAY,
    zenith: 0x6f9fc4,
    horizon: 0xfbe2c0,
    sun: 0xffd8a0,
    sunStrength: 2.6,
    sunFrom: [135, 22],
    clouds: 12,
    cloudColor: 0xfaeee2,
  },
  land: {
    base: 1.8,
    rough: 1,
    hills: [
      [-8, -15, 15, 2],
      [21, -14, 12, 4],
      [22, 12, 9, -4.6],
    ],
    flats: [
      [-8, -14, 10, 3.6],
      [13, -4, 5, 2.4],
      [-13, 10, 5, 2],
    ],
    paths: [
      {
        width: 1.9,
        points: [
          [0, 27],
          [0, 15],
          [-1, 6],
          [-5, 0],
          [-8, -4],
        ],
      },
      {
        width: 1.6,
        points: [
          [-0.8, 7],
          [6, 3],
          [11, 0],
        ],
      },
    ],
    edge: { hills: 15 },
    colors: {
      ...GREEN,
      low: 0x6fb04b,
      high: 0x62a046,
      steep: 0x7f8a64,
      path: 0xc9b88f,
      far: 0x64945a,
      shallow: 0x7fa5a8,
      deep: 0x355f70,
    },
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "passageTomb", at: [-8.5, -14.5], turn: 8 },
    { kind: "roundTower", at: [14, -5] },
    {
      kind: "cabin",
      at: [19, -1],
      turn: -60,
      color: 0x97958a,
      accent: 0x6a6c68,
      size: 0.9,
    },
    { kind: "highCross", at: [8.6, 4.8], turn: -20 },
    { kind: "highCross", at: [17, 3.4], turn: -40, size: 0.7 },
    { kind: "thatched", at: [-14, 9.4], turn: 50 },
    ...row("dryWall", [3.4, 11], [0.4, 4.1], times(3, { turn: 85 })),
    ...row("dryWall", [-6, 4.6], [-4, 0.3], times(4, { turn: -4 })),
  ],
  scatter: [
    { kind: "oak", count: 14, size: [0.8, 1.2], beyond: 50 },
    { kind: "bush", count: 20, color: 0xd6b53f, beyond: 20 },
    { kind: "boulder", count: 5, color: 0x93958f, size: [0.4, 0.8] },
    { kind: "rock", count: 18, color: 0x9a9c95 },
    { kind: "flowers", count: 34, color: 0xffffff, accent: 0xf2c14e },
    { kind: "grass", count: 150, color: 0x7fbf58 },
  ],
  creatures: [
    { kind: "sheep", at: [-5.4, 12], turn: 70 },
    { kind: "sheep", at: [-8, 15], turn: 190 },
    { kind: "sheep", at: [7.6, 13.4], turn: 300 },
    { kind: "sheep", at: [9.4, 11], turn: 20, size: 0.75 },
  ],
  birds: { count: 4, color: 0x3a3230 },
  spots: [
    {
      title: "Newgrange",
      text: "Built around 3100 BC, so it is older than Stonehenge and the pyramids of Egypt. At sunrise on the shortest day of the year, light comes in above the entrance and fills the chamber.",
      source: "https://en.wikipedia.org/wiki/Newgrange",
      at: [-7.4, -4],
    },
    {
      title: "A round tower",
      text: "The one in Glendalough is about 30 meters high, and its door is 3.5 meters off the ground. Towers like it were bell towers, but also a place to store things or hide from an attack.",
      source: "https://en.wikipedia.org/wiki/Glendalough",
      at: [11.4, -0.6],
    },
    {
      title: "Muiredach's High Cross",
      text: "A stone cross almost 6 meters high, carved with scenes from the Bible. It has stood at Monasterboice for about 1,100 years.",
      source: "https://en.wikipedia.org/wiki/Muiredach%27s_High_Cross",
      at: [6, 6.4],
    },
  ],
  sounds: ["wind", "birds"],
};
