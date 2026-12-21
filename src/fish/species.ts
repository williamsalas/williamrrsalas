export type Rarity = "common" | "rare" | "legendary";

export interface Species {
  id: string;
  name: string;
  rarity: Rarity;
  /** Lightest and heaviest possible catch, in pounds. */
  weight: [min: number, max: number];
  /** Shown in the compendium. Can later tell a piece of William's story. */
  note: string;
}

export const SPECIES: readonly Species[] = [
  {
    id: "rainbow-trout",
    name: "Rainbow Trout",
    rarity: "common",
    weight: [0.5, 6],
    note: "Falls for the first hook it sees, every single time.",
  },
  {
    id: "bluegill",
    name: "Bluegill",
    rarity: "common",
    weight: [0.2, 2.5],
    note: "Small, round and sure it could take you.",
  },
  {
    id: "raider-swordfish",
    name: "Raider Swordfish",
    rarity: "common",
    weight: [2, 11],
    note: "Masked, dashing and two years ahead on its credits.",
  },
  {
    id: "tutor-tuna",
    name: "Tutor Tuna",
    rarity: "common",
    weight: [1, 10],
    note: "Won't give you the answer. Will ask what you've tried so far.",
  },
  {
    id: "dolphin-fish",
    name: "Dolphin Fish",
    rarity: "rare",
    weight: [12, 40],
    note: "Not a dolphin. Not quite a fish. Did very well in school.",
  },
  {
    id: "goldfin-sacks",
    name: "Goldfin Sacks",
    rarity: "rare",
    weight: [8, 30],
    note: "Brings its own sack and won't say what is in it.",
  },
  {
    id: "rocket-fish",
    name: "Rocket Fish",
    rarity: "rare",
    weight: [10, 35],
    note: "Leaves the lake faster than it came in.",
  },
  {
    id: "rabid-squirrel-fish",
    name: "Rabid Squirrel Fish",
    rarity: "legendary",
    weight: [45, 99],
    note: "Nobody knows how it got into the lake. Hide your acorns.",
  },
];

export function formatWeight(pounds: number): string {
  return `${pounds.toFixed(1)} lb`;
}
