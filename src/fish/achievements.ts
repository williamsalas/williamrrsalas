import { countOf } from "./aquarium.ts";
import { CHANCES } from "./game.ts";
import type { Chances } from "./game.ts";
import { SPECIES } from "./species.ts";
import type { Species, Variant } from "./species.ts";
import type { Save } from "./save.ts";

export type AchievementId = "compendium" | Variant | "golden-aquarium";

export interface Achievement {
  id: AchievementId;
  name: string;
  /** What the visitor has to do. */
  goal: string;
  /** Follows "Unlocked:". */
  reward: string;
  /** Doesn't show up anywhere until it is earned. */
  hidden?: boolean;
  /** Whether this species is done. The bonus species is never needed. */
  has: (save: Save, species: Species) => boolean;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: "compendium",
    name: "Compendium complete",
    goal: "Catch every species.",
    reward: "golden fish show up twice as often",
    has: ({ records }, { id }) => !!records[id],
  },
  {
    id: "golden",
    name: "Golden compendium complete",
    goal: "Catch every species in gold.",
    reward: "shiny fish show up twice as often",
    has: ({ records }, { id }) => !!records[id]?.golden,
  },
  {
    id: "shiny",
    name: "Shiny compendium complete",
    goal: "Catch every species in its shiny colors.",
    reward: "a shiny coat of paint for the boat",
    has: ({ records }, { id }) => !!records[id]?.shiny,
  },
  {
    id: "golden-aquarium",
    name: "Golden aquarium",
    goal: "Bring every species together in the aquarium, all in gold.",
    reward: "treasure for the aquarium",
    hidden: true,
    has: ({ aquarium }, { id }) =>
      countOf(aquarium, { id, variant: "golden" }) > 0,
  },
];

export function achievement(id: AchievementId): Achievement {
  return ACHIEVEMENTS.find((one) => one.id === id)!;
}

/** How many species are done, out of all of them. */
export function progressOf(save: Save, { has }: Achievement): number {
  return SPECIES.filter((species) => has(save, species)).length;
}

/**
 * Adds what the visitor has earned by now, and returns only what is new. An
 * achievement stays, even if a fish leaves the aquarium or the lake gets
 * another species.
 */
export function updateAchievements(save: Save): AchievementId[] {
  const before = save.achievements;
  save.achievements = ACHIEVEMENTS.filter(
    (one) =>
      before.includes(one.id) || progressOf(save, one) === SPECIES.length,
  ).map(({ id }) => id);
  return save.achievements.filter((id) => !before.includes(id));
}

/** The chances of a golden or shiny fish, with the rewards. */
export function chancesFor({ achievements }: Save): Chances {
  return {
    golden: CHANCES.golden * (achievements.includes("compendium") ? 2 : 1),
    shiny: CHANCES.shiny * (achievements.includes("golden") ? 2 : 1),
  };
}

/** Only while it is both earned and turned on. */
export function showsShinyBoat({ achievements, shinyBoat }: Save): boolean {
  return shinyBoat && achievements.includes("shiny");
}
