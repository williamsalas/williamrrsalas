import type { World } from "../world.ts";

/** Southern Sierra & Tehuantepec (Mexico) */
export const SOUTHERN_SIERRA: World = {
  place: "The valleys of Oaxaca",
  note: "Dry mountains run through southern Mexico, down to the Isthmus of Tehuantepec, where the country is at its narrowest. This is a valley between the peaks, late on a warm afternoon.",
  sources: ["https://en.wikipedia.org/wiki/Isthmus_of_Tehuantepec"],
  mood: {
    zenith: 0x5aa7d6,
    horizon: 0xfbdcae,
    sun: 0xffd9a0,
    sunStrength: 2.9,
    sunFrom: [248, 34],
    sky: 0xcfe4ff,
    ground: 0xc9986a,
    glow: 1.25,
    fog: [55, 210],
    clouds: 7,
    cloudColor: 0xfff0dc,
  },
  land: {
    base: 1.6,
    rough: 0.7,
    hills: [
      [17, -18, 17, 3.4],
      [-25, -24, 15, 4],
      [27, 8, 10, 2.2],
      [-27, 14, 8, 1.6],
    ],
    flats: [
      [14, -13, 11, 4.2],
      [-12, -11, 9, 2],
      [-13, 9, 8, 1.7],
      [12, 11, 8, 1.8],
    ],
    paths: [
      {
        width: 2.3,
        points: [
          [0, 27],
          [0.5, 15],
          [-1, 7],
          [-4, 0],
          [-9, -5],
        ],
      },
      {
        width: 2,
        points: [
          [-1, 7],
          [5, 2],
          [11, -2],
          [14, -6.5],
        ],
      },
      {
        width: 1.8,
        points: [
          [0.3, 13],
          [-6, 12.5],
          [-10, 12.5],
        ],
      },
    ],
    edge: { hills: 30 },
    colors: {
      low: 0xd3b06c,
      high: 0xa9ad5c,
      steep: 0xb08f5e,
      shore: 0xe0c58d,
      path: 0xe9cfa0,
      far: 0x8d9a63,
      shallow: 0x7cc4c0,
      deep: 0x3f8f9c,
    },
    patches: [[12, 11, 7.2, 0xb87f52]],
  },
  start: { at: [0, 23], turn: 180 },
  props: [
    { kind: "tuleTree", at: [-13.5, -12.5], turn: 20 },
    { kind: "chapel", at: [-21.5, -7], turn: 62, size: 1.05 },
    { kind: "platform", at: [14, -13.5] },
    { kind: "adobe", at: [-14, 7], turn: 0, color: 0xe7a03c, accent: 0x2f7f8f },
    {
      kind: "adobe",
      at: [-20, 9],
      turn: 35,
      color: 0xd9637a,
      accent: 0xf4e3c1,
    },
    {
      kind: "adobe",
      at: [-9, 17.5],
      turn: 200,
      color: 0x4f9fa8,
      accent: 0xf2c14e,
    },
    { kind: "bunting", at: [-12, 12.4], turn: 0 },
    { kind: "jacaranda", at: [-4.5, 9], size: 1.15 },
    { kind: "jacaranda", at: [5.5, -5.5] },
    { kind: "signpost", at: [1.9, 9.2], turn: 10 },
    ...[7, 9.6, 12.2, 14.8, 17.4].flatMap((x) =>
      [7, 9.4, 11.8, 14.2].map((z) => ({
        kind: "agave" as const,
        at: [x + ((z * 7) % 3) * 0.12, z] as [number, number],
        size: 1 + ((x * 13 + z * 7) % 5) * 0.07,
        turn: (x * 57 + z * 31) % 360,
      })),
    ),
  ],
  scatter: [
    { kind: "organPipe", count: 13, size: [0.9, 1.35], beyond: 34 },
    { kind: "pricklyPear", count: 14, size: [0.9, 1.3], beyond: 14 },
    { kind: "agave", count: 8, color: 0x8fae8a },
    { kind: "olive", count: 7, size: [0.9, 1.25], beyond: 46 },
    { kind: "boulder", count: 5, color: 0xb59a78, size: [0.6, 1], beyond: 12 },
    { kind: "rock", count: 14, color: 0xbfa17c },
    { kind: "bush", count: 16, color: 0x98a552, beyond: 40 },
    { kind: "flowers", count: 16, color: 0xf08a24, accent: 0xf7c948 },
    { kind: "grass", count: 90, color: 0xc9b35e },
  ],
  creatures: [
    { kind: "donkey", at: [-5.5, 15.2], turn: 100 },
    { kind: "donkey", at: [5, -13], turn: 215, size: 0.85 },
  ],
  birds: { count: 3, color: 0x3a3230 },
  spots: [
    {
      title: "The Tule tree",
      text: "A Montezuma cypress in Santa María del Tule. Guinness lists it as the living tree with the greatest girth: 36.18 meters around when it was measured in 2005.",
      source:
        "https://www.guinnessworldrecords.com/world-records/living-tree-with-greatest-girth",
      at: [-10.2, -7.2],
    },
    {
      title: "Platforms of Monte Albán",
      text: "This one is modeled on Monte Albán, a Zapotec city on a mountain above the valley. People lived there for some 1,500 years, and cut its terraces out of the mountain itself.",
      source: "https://whc.unesco.org/en/list/415/",
      at: [14, -5.2],
    },
    {
      title: "A field of espadín",
      text: "The agave behind most mezcal. It takes five to nine years to ripen and would flower only once, so it is harvested just before that.",
      source: "https://www.diffordsguide.com/bws/1264/mezcal/agave-varieties",
      at: [5, 10.6],
    },
  ],
  sounds: ["wind", "birds", "crickets"],
};
