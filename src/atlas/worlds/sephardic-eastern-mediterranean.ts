import type { World } from "../world.ts";
import { DAY, GREEN, row } from "./common.ts";

/** Sephardic Jews in the Eastern Mediterranean */
export const SEPHARDIC_EASTERN_MEDITERRANEAN: World = {
  place: "The waterfront of Thessaloniki, in Greece",
  note: "Jews expelled from Spain in 1492 found a home in this Ottoman port, and for centuries they shaped it. In 1943 the Nazis deported them, and murdered most of the community.",
  sources: [
    "https://en.wikipedia.org/wiki/History_of_the_Jews_in_Thessaloniki",
  ],
  mood: {
    ...DAY,
    zenith: 0x5a8fc8,
    horizon: 0xffd9b0,
    sun: 0xffcf9a,
    sunStrength: 2.7,
    sunFrom: [255, 24],
    sky: 0xdadcff,
    clouds: 7,
    cloudColor: 0xffe9d8,
  },
  land: {
    base: 1.6,
    rough: 0.25,
    hills: [
      [12, -22, 13, 4],
      [-19, 2, 13, -6],
    ],
    flats: [
      [7, 3, 10, 1.7],
      [11, -7, 7.5, 1.9],
      [-5, -12, 6, 1.6],
    ],
    paths: [
      {
        width: 3,
        points: [
          [0, 26],
          [-0.5, 14],
          [-1.5, 3],
          [-2.5, -7],
        ],
      },
      {
        width: 2,
        points: [
          [-2, -4.2],
          [6, -4.4],
          [15, -4.4],
        ],
      },
    ],
    edge: "sea",
    colors: {
      ...GREEN,
      low: 0xb3b069,
      high: 0x98a35c,
      steep: 0xa89570,
      shore: 0xcdbf9f,
      path: 0xddd2ba,
      shallow: 0x6fb8c2,
      deep: 0x2a6a92,
    },
    patches: [[5, 0, 11, 0xcfc2a4]],
  },
  start: { at: [0, 21], turn: 180 },
  props: [
    { kind: "whiteTower", at: [-5, -13] },
    ...row(
      "seafront",
      [7, 9.6],
      [0, -4.5],
      [
        { turn: -90, color: 0xe6c98f },
        { turn: -90, color: 0xd9a58a },
        { turn: -90, color: 0xf3ead6 },
      ],
    ),
    ...row(
      "seafront",
      [5.6, -9],
      [4.5, 0],
      [{ color: 0xf0dcb4 }, { color: 0xc9d0c4 }, { color: 0xe0b59a }],
    ),
    { kind: "ship", at: [-16, 5], turn: 15, level: 0.1 },
    { kind: "ship", at: [-20, -7], turn: 30, level: 0.1, color: 0x2f4f5f },
    { kind: "ship", at: [-38, 12], turn: 50, level: 0.1 },
    { kind: "rowboat", at: [-9.6, 13], turn: 50, color: 0x3f74b5 },
    ...row("lamp", [-4, 11], [-0.7, -6], [{}, {}, {}]),
    { kind: "bench", at: [-4.6, 8], turn: 280 },
    { kind: "bench", at: [-5.4, 2], turn: 280 },
    { kind: "barrels", at: [-5.4, -2.4], turn: 20, size: 0.8 },
  ],
  scatter: [
    { kind: "olive", count: 12 },
    { kind: "cypress", count: 12 },
    { kind: "pine", count: 6, size: [0.9, 1.2] },
    { kind: "bush", count: 12, color: 0x8a9a55 },
    { kind: "rock", count: 12, color: 0xbfb298 },
    { kind: "flowers", count: 20, color: 0xe4467c, accent: 0xffffff },
    { kind: "grass", count: 80, color: 0xb5b36a },
  ],
  birds: { count: 6, color: 0xffffff },
  spots: [
    {
      title: "The White Tower",
      text: "The Ottomans built it after they took the city in 1430, and later used it as a prison. It got its name in 1890, when it was whitewashed. Now it is the symbol of Thessaloniki.",
      source: "https://en.wikipedia.org/wiki/White_Tower_of_Thessaloniki",
      at: [-2.6, -7.6],
    },
    {
      title: "A port that rested on Saturday",
      text: "Jews did so much of the work and trade here that ships and businesses stopped for the Sabbath. About 72,000 belonged to the community, and most of them were murdered in the camps.",
      source:
        "https://en.wikipedia.org/wiki/History_of_the_Jews_in_Thessaloniki",
      at: [-3.6, 5.4],
    },
    {
      title: "The language they brought along",
      text: "Judaeo-Spanish, also called Ladino, grew out of the Spanish that Jews took with them when they were expelled. It picked up words from Hebrew, Turkish and other languages, and is still spoken today.",
      source: "https://en.wikipedia.org/wiki/Judaeo-Spanish",
      at: [9.6, -4.4],
    },
  ],
  sounds: ["waves", "gulls"],
};
