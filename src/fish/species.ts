export type Rarity = "common" | "rare" | "legendary" | "glitch";

/** A piece of William's story, unlocked by catching the fish. */
export interface Story {
  title: string;
  /** What and when, like a line on a resume. */
  detail: string;
  text: string;
}

export interface Species {
  id: string;
  name: string;
  rarity: Rarity;
  /** Lightest and heaviest possible catch, in pounds. */
  weight: [min: number, max: number];
  /** A joke about the fish, shown in the compendium. */
  note: string;
  story?: Story;
}

/** The stories run from the oldest to the newest, apart from the first. */
export const SPECIES: readonly Species[] = [
  {
    id: "red-snapper",
    name: "Red Snapper",
    rarity: "common",
    weight: [1, 12],
    note: "Turns red when you look at it. It was already red.",
    story: {
      title: "My favorite fish",
      detail: "Animal Crossing",
      text: "The red snapper is my favorite fish in the whole series.",
    },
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
    story: {
      title: "Moorpark College",
      detail: "AA in Natural Sciences, 2019",
      text: "I took my first programming classes here, then transferred to CSU Channel Islands to study computer science.",
    },
  },
  {
    id: "tutor-tuna",
    name: "Tutor Tuna",
    rarity: "common",
    weight: [1, 10],
    note: "Won't give you the answer. Will ask what you've tried so far.",
    story: {
      title: "Computer science tutor",
      detail: "CSU Channel Islands, 2020 to 2021",
      text: "I tutored more than 70 students, in courses from Introduction to Programming to Operating Systems. In my last semester I was the lead tutor, for a team of 7.",
    },
  },
  {
    id: "dolphin-fish",
    name: "Dolphin Fish",
    rarity: "rare",
    weight: [12, 40],
    note: "Not a dolphin. Not quite a fish. Did very well in school.",
    story: {
      title: "CSU Channel Islands",
      detail: "BS in Computer Science, 2020 to 2021",
      text: "I transferred here from Moorpark College and graduated cum laude, with a minor in mathematics. The school's mascot is a dolphin.",
    },
  },
  {
    id: "goldfin-sacks",
    name: "Goldfin Sacks",
    rarity: "rare",
    weight: [8, 30],
    note: "Brings its own sack and won't say what is in it.",
    story: {
      title: "Goldman Sachs",
      detail: "Software engineering intern, summer 2021",
      text: "I interned in the Global Markets division. I built a tool with Java and React that finds and fixes outdated dependencies in GitLab repositories, and improved how foreign exchange clients are onboarded.",
    },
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
    story: {
      title: "Redfin",
      detail: "Software Developer II",
      text: "I'm a full stack developer on the Search Foundations team, working with Java, React, Postgres and AWS. I also work with AI coding tools such as Claude and Cursor. I joined in January 2022.",
    },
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

export function formatWeight(pounds: number): string {
  return `${pounds.toFixed(1)} lb`;
}
