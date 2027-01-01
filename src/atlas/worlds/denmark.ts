import type { World } from "../world.ts";
import { DAY, GREEN, row } from "./common.ts";

/** Denmark */
export const DENMARK: World = {
  place: "Nyhavn, in Copenhagen",
  note: "A canal from the 17th century, lined with bright townhouses and old wooden ships. Hans Christian Andersen lived here for 18 years.",
  sources: ["https://en.wikipedia.org/wiki/Nyhavn"],
  mood: {
    ...DAY,
    zenith: 0x5f9fd0,
    horizon: 0xeaf1f2,
    sunFrom: [205, 33],
    clouds: 12,
  },
  land: {
    base: 1.25,
    rough: 0.15,
    flats: [
      [-4, -10, 20, 1.25],
      [0, 6, 18, 1.25],
    ],
    rivers: [
      {
        width: 5,
        depth: 2.4,
        bank: 0.6,
        points: [
          [-13, -3],
          [60, -3],
        ],
      },
    ],
    paths: [
      {
        width: 2.4,
        points: [
          [0, 27],
          [0, 14],
          [0, 3.5],
        ],
      },
      {
        width: 2.2,
        points: [
          [-18, 3],
          [0, 3],
          [20, 3],
        ],
      },
      {
        width: 2.6,
        points: [
          [-18, 3],
          [-18, -8],
          [19, -8],
        ],
      },
    ],
    edge: "sea",
    colors: {
      ...GREEN,
      low: 0x97ba62,
      high: 0x82a955,
      shore: 0xb5ad9c,
      path: 0xc9bba2,
      shallow: 0x6fa3ab,
      deep: 0x2f6076,
    },
    patches: [[-2, -10, 19, 0xbfb29b]],
  },
  start: { at: [0, 20.5], turn: 180 },
  props: [
    ...row(
      "townhouse",
      [-15.5, -12.2],
      [3.32, 0],
      [
        { color: 0xd98a34 },
        { color: 0x5f8fb5, accent: 0x8f4a3c },
        { color: 0xe6bf52 },
        { color: 0xb5483a, accent: 0x5f5a58 },
        { color: 0xefe3c8 },
        { color: 0xe0a03c, accent: 0x8f4a3c },
        { color: 0x7fa88a },
        { color: 0xd96f52, accent: 0x5f5a58 },
        { color: 0xe9cf7a },
        { color: 0x6f8fb0, accent: 0x8f4a3c },
      ],
    ),
    { kind: "ship", at: [-7.5, -3.9], turn: 90, level: 0.1 },
    { kind: "ship", at: [1, -3.9], turn: 90, level: 0.1, color: 0x2f4f5f },
    {
      kind: "ship",
      at: [20, -2.6],
      turn: 90,
      level: 0.1,
      color: 0x7a3a2c,
      accent: 0xf3ead6,
    },
    { kind: "drawbridge", at: [12, -3], level: 0.1 },
    ...row(
      "bicycle",
      [-7, 5.4],
      [1.1, 0],
      [
        { color: 0xb5483a, turn: 80 },
        { color: 0x3f74b5, turn: 84 },
        { color: 0x2f2f2f, turn: 78 },
        { color: 0x3f8f6a, turn: 82 },
      ],
    ),
    ...row("lamp", [-12, 1.2], [8, 0], [{}, {}, {}]),
    { kind: "bench", at: [6, 1.5], turn: 180 },
    { kind: "bench", at: [-4, 1.5], turn: 180 },
    { kind: "plaster", at: [-16, 11], turn: 70, color: 0xe9b94f },
    {
      kind: "plaster",
      at: [-12.5, 17.5],
      turn: 110,
      color: 0xf1e6cf,
      accent: 0x5f5a58,
    },
    { kind: "turbine", at: [25.5, -25] },
    { kind: "turbine", at: [38, -2], turn: 30 },
    { kind: "turbine", at: [47, 7], turn: 30 },
    { kind: "turbine", at: [56, 16], turn: 30 },
    { kind: "turbine", at: [34, -34] },
    { kind: "turbine", at: [46, -42] },
    { kind: "railing", at: [21.6, 8], turn: 80 },
  ],
  scatter: [
    { kind: "oak", count: 9, area: [9, 14, 11] },
    { kind: "birch", count: 5, area: [-8, 15, 9] },
    { kind: "bush", count: 9, color: 0x6f9a50, area: [8, 13, 12] },
    { kind: "flowers", count: 22, color: 0xffffff, accent: 0xe2485a },
    { kind: "grass", count: 70, color: 0x9cc068 },
  ],
  birds: { count: 6, color: 0xffffff },
  spots: [
    {
      title: "The colors of Nyhavn",
      text: "The oldest house on the canal is from 1681. Sailors used to come here for beer, and now everyone does.",
      source: "https://en.wikipedia.org/wiki/Nyhavn",
      at: [-3, -7.6],
    },
    {
      title: "Wind from the sea",
      text: "When the Middelgrunden wind farm was built off Copenhagen in 2000, it was the largest at sea in the world. Half of its 20 turbines belong to thousands of local people who bought a share.",
      source: "https://en.wikipedia.org/wiki/Middelgrunden_wind_farm",
      at: [19.6, 7.6],
    },
    {
      title: "Everybody bikes",
      text: "More than 70% of Danes are estimated to own a bicycle, and the country has about 7,000 kilometers of bike paths and lanes for them.",
      source: "https://en.wikipedia.org/wiki/Cycling_in_Denmark",
      at: [-5.4, 7.6],
    },
  ],
  sounds: ["gulls", "waves", "wind"],
};
