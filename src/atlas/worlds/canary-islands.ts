import type { World } from "../world.ts";

const VINES: [x: number, z: number][] = [
  [12.5, -14],
  [16.6, -15.4],
  [20.4, -13.2],
  [13.6, -9.6],
  [17.8, -10.6],
  [21.4, -8.8],
  [15.6, -6],
  [19.6, -5.4],
];

/** Canary Islands */
export const CANARY_ISLANDS: World = {
  place: "Between Tenerife, Lanzarote and La Gomera",
  note: "Volcanic islands off the coast of Africa, with black sand, white houses and the highest mountain in Spain. This one borrows a little from several of them.",
  sources: ["https://en.wikipedia.org/wiki/Teide"],
  mood: {
    zenith: 0x2f8fd8,
    horizon: 0xcdeefb,
    sun: 0xfff3d6,
    sunStrength: 3.1,
    sunFrom: [135, 48],
    sky: 0xd4efff,
    ground: 0x9c8a78,
    glow: 1.3,
    fog: [80, 260],
    clouds: 10,
  },
  land: {
    base: 1.9,
    rough: 0.7,
    volcano: { x: -8, z: -10, radius: 17, height: 17 },
    hills: [
      ...VINES.map(
        ([x, z]) => [x, z, 1.9, -0.75] as [number, number, number, number],
      ),
      [-20, 7, 7, 2.4],
    ],
    flats: [
      [13, 6, 7, 2.1],
      [17, -10, 9, 2.3],
      [-4, 11, 4.5, 2],
    ],
    paths: [
      {
        width: 2,
        points: [
          [3, 24],
          [3.5, 17],
          [4, 11],
          [7, 5],
          [10, -1],
          [11.5, -4.5],
        ],
      },
      {
        width: 1.7,
        points: [
          [3.8, 13],
          [-3, 14.5],
          [-10, 13],
          [-15.5, 9.5],
        ],
      },
    ],
    edge: "sea",
    colors: {
      low: 0xb39a68,
      high: 0x8d9a58,
      steep: 0x6e4f45,
      shore: 0x4a4448,
      path: 0xdcc59c,
      summit: 0xa8614a,
      shallow: 0x49c2c9,
      deep: 0x1c6fa8,
    },
    patches: [[17, -10, 10, 0x3c363b]],
  },
  start: { at: [3, 20], turn: 180 },
  props: [
    { kind: "dragonTree", at: [-4, 9.6], size: 1.1 },
    { kind: "whiteHouse", at: [12.5, 3], turn: -70 },
    { kind: "whiteHouse", at: [12, 11], turn: -105, accent: 0x2f6f9f },
    {
      kind: "whiteHouse",
      at: [19, 6.5],
      turn: -90,
      accent: 0x3f7f5f,
      size: 0.9,
    },
    { kind: "railing", at: [-19, 8.3], turn: 62 },
    { kind: "signpost", at: [5.9, 9], turn: -20 },
    { kind: "rowboat", at: [-1.5, 20.6], turn: 28, color: 0x2f7fb0 },
    { kind: "rowboat", at: [-4.4, 20], turn: 12, color: 0xd1604a },
    { kind: "palm", at: [7.6, 13.4], size: 1.1 },
    { kind: "palm", at: [9, 15.2], size: 0.9 },
    { kind: "palm", at: [15.4, 13.8], size: 1.15 },
    { kind: "palm", at: [17, 1.2], size: 1 },
    { kind: "palm", at: [-9.5, 16.4], size: 1.05 },
    ...VINES.map(([x, z]) => ({
      kind: "vinePit" as const,
      at: [x, z] as [number, number],
      turn: 20,
      size: 0.95,
    })),
  ],
  scatter: [
    { kind: "pricklyPear", count: 13, size: [0.9, 1.3], heights: [1.2, 6] },
    { kind: "pine", count: 15, heights: [3, 7.5], area: [-8, -8, 16] },
    { kind: "palm", count: 4, heights: [1, 2.6] },
    { kind: "bush", count: 20, color: 0x8fa75a, heights: [1, 8] },
    { kind: "agave", count: 7, color: 0x8dad7d, heights: [1, 4] },
    { kind: "rock", count: 24, color: 0x4b4145, heights: [0.3, 12] },
    {
      kind: "boulder",
      count: 7,
      color: 0x54464a,
      size: [0.5, 0.9],
      heights: [0.2, 9],
    },
    { kind: "flowers", count: 16, color: 0xe4467c, accent: 0xf2c14e },
    { kind: "grass", count: 70, color: 0xa9a75c, heights: [1, 6] },
  ],
  creatures: [
    { kind: "goat", at: [-13.5, 15.6], turn: 150 },
    { kind: "goat", at: [-12, 9.4], turn: 40, size: 0.85 },
  ],
  birds: { count: 5, color: 0xffffff },
  cloudRing: { at: [-8, -10], radius: 8.5, height: 9 },
  spots: [
    {
      title: "The dragon tree",
      text: "Modeled on El Drago Milenario in Icod de los Vinos, on Tenerife. It is said to be a thousand years old, but its real age is disputed.",
      source: "https://en.wikipedia.org/wiki/El_Drago_Milenario",
      at: [-1.6, 12.2],
    },
    {
      title: "Vines in the ash",
      text: "Eruptions in the 1730s buried part of Lanzarote. Farmers plant in pits in the ash, which keeps the soil moist, behind low walls that stop the wind.",
      source:
        "https://www.fao.org/newsroom/story/lanzarotes-volcanic-miracle/en",
      at: [11.8, -5.4],
    },
    {
      title: "Whistling across a ravine",
      text: "On La Gomera, people can whistle Spanish to each other over kilometers. The language is called Silbo Gomero, and has been on UNESCO's heritage list since 2009.",
      source: "https://en.wikipedia.org/wiki/Silbo_Gomero",
      at: [-16.6, 9.2],
    },
  ],
  sounds: ["waves", "wind", "gulls"],
};
