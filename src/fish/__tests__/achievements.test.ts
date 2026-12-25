import { describe, expect, it } from "vitest";
import {
  chancesFor,
  showsShinyBoat,
  updateAchievements,
} from "../achievements.ts";
import { addResident, removeResident } from "../aquarium.ts";
import { CHANCES } from "../game.ts";
import { addCatch, emptySave, fillNext, parseSave } from "../save.ts";
import { SPECIES } from "../species.ts";

const goldens = SPECIES.map(({ id }) => ({ id, variant: "golden" as const }));

describe("achievements", () => {
  it("come with the last species, each with its own reward", () => {
    const save = emptySave();
    const { golden, shiny } = CHANCES;
    for (const species of SPECIES) {
      expect(save.achievements).toEqual([]);
      expect(chancesFor(save)).toEqual(CHANCES);
      addCatch(save, { species, weight: 1 });
    }
    expect(save.achievements).toEqual(["compendium"]);
    expect(chancesFor(save)).toEqual({ golden: golden * 2, shiny });
    fillNext(save);
    fillNext(save);
    expect(save.achievements).toEqual(["compendium", "golden"]);
    expect(chancesFor(save)).toEqual({ golden: golden * 2, shiny: shiny * 2 });
    expect(showsShinyBoat(save)).toBe(false);
    fillNext(save);
    expect(save.achievements).toEqual(["compendium", "golden", "shiny"]);
    expect(showsShinyBoat(save)).toBe(true);
  });

  it("stay after a golden fish leaves the aquarium", () => {
    const save = emptySave();
    fillNext(save);
    fillNext(save);
    for (const look of goldens) {
      expect(updateAchievements(save)).toEqual([]);
      addResident(save, look);
    }
    expect(updateAchievements(save)).toEqual(["golden-aquarium"]);
    removeResident(save, goldens[0]);
    expect(updateAchievements(save)).toEqual([]);
    expect(save.achievements).toContain("golden-aquarium");
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });

  it("are given to saves from before there were any", () => {
    const save = emptySave();
    fillNext(save);
    fillNext(save);
    for (const look of goldens) addResident(save, look);
    const { achievements: _, shinyBoat: __, ...old } = save;
    expect(parseSave(JSON.stringify(old)).achievements).toEqual([
      "compendium",
      "golden",
      "golden-aquarium",
    ]);
  });

  it.each(["yes", 3, null, ["nope", 1, null]])(
    "are ignored in a save when they are %j",
    (achievements) => {
      expect(parseSave(JSON.stringify({ achievements }))).toEqual(emptySave());
    },
  );
});
