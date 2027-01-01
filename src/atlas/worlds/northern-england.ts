import type { World } from "../world.ts";
import { DAY, GREEN, row, times } from "./common.ts";

const ALONG_THE_WALL = [-24, -18, -12, -6, 0, 6, 12, 18, 24];

/** Northern England */
export const NORTHERN_ENGLAND: World = {
  place: "From the Lake District to Hadrian's Wall",
  note: "Green hills, gray stone and a lot of sheep. Two thousand years ago, this was the edge of the Roman Empire.",
  sources: ["https://en.wikipedia.org/wiki/Hadrian%27s_Wall"],
  mood: {
    ...DAY,
    zenith: 0x7fa5c0,
    horizon: 0xe6e9e4,
    sun: 0xffefcf,
    sunStrength: 2.4,
    sunFrom: [215, 30],
    clouds: 15,
    cloudColor: 0xe9ebec,
    fog: [45, 170],
  },
  land: {
    base: 1.7,
    rough: 1,
    hills: [
      [-20, 4, 10, -5],
      [22, 4, 10, 2],
    ],
    flats: [
      ...ALONG_THE_WALL.map(
        (x) => [x, -16, 11, 4.2] as [number, number, number, number],
      ),
      [12, 2, 5, 2.3],
    ],
    paths: [
      {
        width: 1.8,
        points: [
          [0, 27],
          [0, 15],
          [2, 6],
          [1, -4],
          [-1.5, -11.5],
        ],
      },
      {
        width: 1.4,
        points: [
          [1.9, 6],
          [6, 5.6],
          [10, 5.4],
        ],
      },
    ],
    edge: { hills: 20 },
    colors: {
      ...GREEN,
      low: 0x86a854,
      high: 0x94a258,
      steep: 0x7f9055,
      path: 0xbfae8a,
      far: 0x7f8f66,
      shallow: 0x7f9fa8,
      deep: 0x3a5a6a,
    },
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    ...[-22.4, -15.2, -8, 10.4, 17.6, 24.8].map((x) => ({
      kind: "romanWall" as const,
      at: [x, -16] as [number, number],
      turn: x > 0 ? 180 : 0,
    })),
    { kind: "romanWall", at: [-0.8, -16] },
    { kind: "turret", at: [4.6, -16] },
    {
      kind: "cabin",
      at: [12, 1.5],
      turn: -10,
      color: 0xa39f92,
      accent: 0x5f6468,
      size: 1.1,
    },
    { kind: "barn", at: [18, 5], turn: -50, color: 0x9a968a },
    ...row("dryWall", [-6, 1.5], [-3.6, -1.6], times(3, { turn: -24 })),
    ...row("dryWall", [5, 13], [4.1, 0.2], times(5, { turn: -3 })),
    ...row("dryWall", [-4.5, 15.6], [-4, 0.9], times(3, { turn: 12 })),
    { kind: "oak", at: [-7.8, -9], size: 1.35 },
  ],
  scatter: [
    { kind: "oak", count: 7, size: [0.8, 1.1], beyond: 26 },
    { kind: "bush", count: 16, color: 0x7f6f8f, beyond: 30 },
    { kind: "bush", count: 10, color: 0x7f9a50 },
    { kind: "boulder", count: 7, color: 0x93918a, size: [0.5, 1] },
    { kind: "rock", count: 22, color: 0x9f9d95 },
    { kind: "reeds", count: 16, heights: [-0.3, 0.4] },
    { kind: "flowers", count: 26, color: 0xf2c14e, accent: 0xffffff },
    { kind: "grass", count: 140, color: 0x9aae60 },
  ],
  creatures: [
    { kind: "herdwick", at: [-5.4, 8], turn: 40 },
    { kind: "herdwick", at: [-8.6, 10.2], turn: 200 },
    { kind: "herdwick", at: [-3.9, 11.4], turn: 300, size: 0.8 },
    { kind: "herdwick", at: [8.4, -6], turn: 120 },
    { kind: "herdwick", at: [12, 17], turn: 20 },
  ],
  birds: { count: 3, color: 0x4a4a4a },
  spots: [
    {
      title: "Hadrian's Wall",
      text: "The Romans started it in the year 122. It ran for 73 miles across the whole island. Much of the stone was taken later, to build roads and farmhouses.",
      source: "https://en.wikipedia.org/wiki/Hadrian%27s_Wall",
      at: [-2, -12.8],
    },
    {
      title: "Herdwick sheep",
      text: "They can live through the cold and rain on the highest hills of the Lake District, and seldom wander off. Beatrix Potter, who wrote Peter Rabbit, bred them later in her life.",
      source: "https://en.wikipedia.org/wiki/Herdwick",
      at: [-2.9, 7.4],
    },
    {
      title: "Walls without mortar",
      text: "Nothing holds a dry stone wall together but the way its stones fit. Around here, people call the technique drystane.",
      source: "https://en.wikipedia.org/wiki/Dry_stone",
      at: [8.6, 10.6],
    },
  ],
  sounds: ["wind", "birds"],
};
