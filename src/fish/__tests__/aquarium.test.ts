import { describe, expect, it } from "vitest";
import {
  AQUARIUM_LIMIT,
  addResident,
  canAdd,
  caughtLooks,
  countOf,
  removeResident,
} from "../aquarium.ts";
import { addCatch, emptySave, parseSave } from "../save.ts";
import { SPECIES } from "../species.ts";
import type { Species, Variant } from "../species.ts";

const [first, second] = SPECIES;

function saveWith(...catches: [Species, number, Variant?][]) {
  const save = emptySave();
  for (const [species, count, variant] of catches) {
    for (let i = 0; i < count; i++) {
      addCatch(save, { species, variant, weight: 1 });
    }
  }
  return save;
}

describe("the looks to choose from", () => {
  it("count golden fish apart from normal ones", () => {
    const save = saveWith([first, 3], [first, 2, "golden"]);
    expect(caughtLooks(save.records)).toEqual([
      { species: first, caught: 3 },
      { species: first, variant: "golden", caught: 2 },
    ]);
  });

  it("leave out the normal one when only a golden one was caught", () => {
    const save = saveWith([first, 1, "golden"]);
    expect(caughtLooks(save.records)).toEqual([
      { species: first, variant: "golden", caught: 1 },
    ]);
  });
});

describe("adding to the aquarium", () => {
  it("stops at the number that was caught", () => {
    const save = saveWith([first, 2], [first, 1, "golden"]);
    for (let i = 0; i < 5; i++) addResident(save, { id: first.id });
    expect(save.aquarium).toEqual([{ id: first.id }, { id: first.id }]);
    expect(canAdd(save, { id: first.id, variant: "golden" })).toBe(true);
    expect(canAdd(save, { id: second.id })).toBe(false);
  });

  it("stops when the aquarium is full", () => {
    const save = saveWith([first, 50], [second, 1]);
    for (let i = 0; i < 50; i++) addResident(save, { id: first.id });
    expect(save.aquarium).toHaveLength(AQUARIUM_LIMIT);
    addResident(save, { id: second.id });
    expect(countOf(save.aquarium, { id: second.id })).toBe(0);
    // Room for one again
    removeResident(save, { id: first.id });
    addResident(save, { id: second.id });
    expect(countOf(save.aquarium, { id: second.id })).toBe(1);
  });
});

describe("removing from the aquarium", () => {
  it("takes out only the chosen look", () => {
    const save = saveWith([first, 1], [first, 1, "golden"]);
    addResident(save, { id: first.id });
    addResident(save, { id: first.id, variant: "golden" });
    removeResident(save, { id: first.id });
    removeResident(save, { id: first.id });
    expect(save.aquarium).toEqual([{ id: first.id, variant: "golden" }]);
  });
});

describe("the stored aquarium", () => {
  it("comes back as it was", () => {
    const save = saveWith([first, 2], [second, 1, "golden"]);
    addResident(save, { id: second.id, variant: "golden" });
    addResident(save, { id: first.id });
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });

  it("is empty in a save from before there was one", () => {
    const { aquarium, ...old } = saveWith([first, 2]);
    const save = parseSave(JSON.stringify(old));
    expect(aquarium).toEqual([]);
    expect(save.aquarium).toEqual([]);
    expect(save.records).toEqual(old.records);
  });

  it("drops fish that weren't caught, or that make no sense", () => {
    const save = {
      ...saveWith([first, 1]),
      aquarium: [
        null,
        7,
        { id: second.id },
        { id: "__proto__" },
        { id: first.id, variant: "plaid" },
        { id: first.id, variant: "golden" },
        { id: first.id },
        { id: first.id },
      ],
    };
    expect(parseSave(JSON.stringify(save)).aquarium).toEqual([
      { id: first.id },
    ]);
    const broken = { ...save, aquarium: "lots" };
    expect(parseSave(JSON.stringify(broken)).aquarium).toEqual([]);
  });
});
