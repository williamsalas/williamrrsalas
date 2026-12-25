import { capitalize } from "./text.ts";

export type Rarity = "common" | "rare" | "legendary" | "glitch";

/** A rare look that any species can have. */
export type Variant = "golden" | "shiny";
export const VARIANTS: readonly Variant[] = ["golden", "shiny"];

export interface Species {
  id: string;
  name: string;
  rarity: Rarity;
  /** Lightest and heaviest possible catch, in pounds. */
  weight: [min: number, max: number];
  /** A joke about the fish, shown in the compendium. */
  note: string;
  /** What the fish has to do with William, in his own voice. */
  aside?: string;
}

export const SPECIES: readonly Species[] = [
  {
    id: "red-snapper",
    name: "Red Snapper",
    rarity: "common",
    weight: [1, 12],
    note: "Turns red when you look at it. It was already red.",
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
    aside:
      "The masked Raider is the mascot of Moorpark College, where I took my first programming class.",
  },
  {
    id: "tutor-tuna",
    name: "Tutor Tuna",
    rarity: "common",
    weight: [1, 10],
    note: "Won't give you the answer. Will ask what you've tried so far.",
    aside:
      "I tutored computer science at CSU Channel Islands, then got promoted to lead tutor, where I coached the other tutors.",
  },
  {
    id: "dolphin-fish",
    name: "Dolphin Fish",
    rarity: "rare",
    weight: [12, 40],
    note: "Not a dolphin. Not quite a fish. Did very well in school.",
    aside:
      "The dolphin is the mascot of CSU Channel Islands, where I graduated with a Bachelor of Science in Computer Science, cum laude.",
  },
  {
    id: "goldfin-sacks",
    name: "Goldfin Sacks",
    rarity: "rare",
    weight: [8, 30],
    note: "Brings its own sack and won't say what is in it.",
    aside:
      "I spent the summer of 2021 as a software engineering intern in the Global Markets division at Goldman Sachs.",
  },
  {
    id: "rocket-fish",
    name: "Rocket Fish",
    rarity: "rare",
    weight: [10, 35],
    note: "Already pre-approved for a bigger lake.",
    aside:
      "Redfin, where I work, was acquired in 2025 by Rocket Companies, best known for Rocket Mortgage.",
  },
  {
    id: "rabid-squirrel-fish",
    name: "Rabid Squirrel Fish",
    rarity: "legendary",
    weight: [45, 99],
    note: "Nobody knows how it got into the lake. Hide your acorns.",
    aside:
      "The Rabid Squirrel is Redfin's mascot. I've worked there since January 2022, on the search and home details pages.",
  },
];

/**
 * Hidden: it isn't in the compendium until it is caught, and completion doesn't
 * need it. See Game for how it is found.
 */
export const BONUS_SPECIES: Species = {
  id: "missingno-fish",
  name: "MissingNo Fish",
  rarity: "glitch",
  weight: [128, 128],
  note: "It shouldn't be in this lake, or in any lake. Your progress is fine. Probably.",
};

/** "Golden Bluegill", or only the species without a variant. */
export function fullName({ name }: Species, variant?: Variant): string {
  if (!variant) return name;
  return `${capitalize(variant)} ${name}`;
}

export function formatWeight(pounds: number): string {
  return `${pounds.toFixed(1)} lb`;
}
