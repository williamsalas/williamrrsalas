import { describe, it, expect } from "vitest";
import {
  addCatch,
  caughtCount,
  emptySave,
  fillCompendium,
  fillNext,
  isRegistered,
  formatDuration,
  parseSave,
} from "../save.ts";
import { BAIT_CATCHES } from "../bait.ts";
import { BONUS_SPECIES, SPECIES, VARIANTS } from "../species.ts";

describe("addCatch", () => {
  it("tells a new species from a new record", () => {
    const save = emptySave();
    const [species] = SPECIES;
    expect(addCatch(save, { species, weight: 2 })).toMatchObject({
      isNew: true,
      isRecord: false,
    });
    expect(addCatch(save, { species, weight: 1 })).toMatchObject({
      isNew: false,
      isRecord: false,
    });
    expect(addCatch(save, { species, weight: 3 })).toMatchObject({
      isNew: false,
      isRecord: true,
    });
    expect(save.records[species.id]).toEqual({ count: 3, best: 3 });
  });

  it("completes once, on the last species", () => {
    const save = emptySave();
    save.seconds = 61;
    const results = SPECIES.map((species) =>
      addCatch(save, { species, weight: 1 }),
    );
    expect(results.map((r) => r.justCompleted).indexOf(true)).toBe(
      SPECIES.length - 1,
    );
    expect(save.completed).toEqual({ seconds: 61, catches: SPECIES.length });
    expect(
      addCatch(save, { species: SPECIES[0], weight: 1 }).justCompleted,
    ).toBe(false);
  });
});

describe.each(VARIANTS)("a %s catch", (variant) => {
  const [species] = SPECIES;

  it("counts as a normal catch, and is new only once", () => {
    const save = emptySave();
    expect(addCatch(save, { species, weight: 2 }).isNewVariant).toBe(false);
    const special = { species, variant, weight: 1 };
    expect(addCatch(save, special)).toMatchObject({
      isNew: false,
      isNewVariant: true,
    });
    expect(addCatch(save, special).isNewVariant).toBe(false);
    // The sticker stays after a plain catch
    addCatch(save, { species, weight: 1 });
    expect(save.records[species.id]).toEqual({
      count: 4,
      best: 2,
      [variant]: 2,
    });
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });

  it("completes the variant once, on the last species", () => {
    const save = emptySave();
    const catchAll = () =>
      SPECIES.map(
        (one) =>
          addCatch(save, { species: one, variant, weight: 1 })
            .justCompletedVariant,
      );
    const last = SPECIES.map((_, i) => i === SPECIES.length - 1);
    expect(catchAll()).toEqual(last);
    expect(catchAll()).not.toContain(true);
  });

  it("can complete the variant and the compendium at once", () => {
    const save = emptySave();
    const results = SPECIES.map((one) =>
      addCatch(save, { species: one, variant, weight: 1 }),
    );
    expect(results.at(-1)).toMatchObject({
      justCompleted: true,
      justCompletedVariant: true,
    });
  });

  it("doesn't need the bonus species, which can't complete it again", () => {
    const save = emptySave();
    const bonus = { species: BONUS_SPECIES, variant, weight: 128 };
    for (const one of SPECIES) {
      addCatch(save, { species: one, variant, weight: 1 });
    }
    expect(addCatch(save, bonus)).toMatchObject({
      isNewVariant: true,
      justCompletedVariant: false,
    });
  });

  it("is ignored in a save when it makes no sense", () => {
    const records = { [species.id]: { count: 2, best: 1, [variant]: "yes" } };
    expect(parseSave(JSON.stringify({ records })).records).toEqual({
      [species.id]: { count: 2, best: 1 },
    });
  });
});

describe("the bonus species", () => {
  it("is saved, but doesn't count towards completion", () => {
    const save = emptySave();
    addCatch(save, { species: BONUS_SPECIES, weight: 128 });
    for (const species of SPECIES.slice(1)) {
      expect(addCatch(save, { species, weight: 1 }).justCompleted).toBe(false);
    }
    expect(caughtCount(save)).toBe(SPECIES.length - 1);
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });
});

describe("fillCompendium", () => {
  it("adds the missing species and keeps real catches", () => {
    const save = emptySave();
    addCatch(save, { species: SPECIES[0], weight: 5 });
    addCatch(save, { species: SPECIES[0], weight: 2 });
    fillCompendium(save);
    expect(caughtCount(save)).toBe(SPECIES.length);
    expect(save.records[SPECIES[0].id]).toEqual({ count: 2, best: 5 });
    expect(save.completed?.catches).toBe(SPECIES.length + 1);
  });

  it("changes nothing when everything was already caught", () => {
    const save = emptySave();
    fillCompendium(save);
    const before = structuredClone(save);
    save.seconds += 60;
    fillCompendium(save);
    expect(save).toEqual({ ...before, seconds: before.seconds + 60 });
  });
});

describe("fillNext", () => {
  const all = [...SPECIES, BONUS_SPECIES];

  it("adds the normal fish, then the golden ones, then the shiny ones", () => {
    const save = emptySave();
    expect(fillNext(save)).toBeUndefined();
    expect(all.every(({ id }) => save.records[id]?.count === 1)).toBe(true);
    for (const variant of VARIANTS) {
      expect(all.some(({ id }) => save.records[id][variant])).toBe(false);
      expect(fillNext(save)).toBe(variant);
      expect(all.every(({ id }) => save.records[id][variant] === 1)).toBe(true);
    }
    // Nothing is left to add, but the parade can be seen again
    const before = structuredClone(save);
    expect(fillNext(save)).toBe(VARIANTS.at(-1));
    expect(save).toEqual(before);
  });

  it("keeps real catches", () => {
    const save = emptySave();
    const [species] = SPECIES;
    addCatch(save, { species, variant: "shiny", weight: 500 });
    for (let i = 0; i < 3; i++) fillNext(save);
    expect(save.records[species.id]).toEqual({
      count: 2,
      best: 500,
      golden: 1,
      shiny: 1,
    });
  });
});

describe("parseSave", () => {
  it("reads back what was stored", () => {
    const save = emptySave();
    addCatch(save, { species: SPECIES[0], weight: 2 });
    save.seconds = 12;
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });

  it.each([null, "", "nope", "null", "[]", "3", '{"records":null}'])(
    "starts over from %j",
    (raw) => {
      expect(parseSave(raw)).toEqual(emptySave());
    },
  );

  it.each([
    [3, 3],
    [2.5, 2],
    [99, BAIT_CATCHES],
    [-1, 0],
    ["5", 0],
    [undefined, 0],
  ])("reads bait %j as %j", (bait, expected) => {
    expect(parseSave(JSON.stringify({ bait })).bait).toBe(expected);
  });

  it("keeps good records next to bad ones", () => {
    const save = parseSave(
      JSON.stringify({
        records: {
          bluegill: { count: 2, best: 1.5 },
          "tutor-tuna": { count: "2", best: 1 },
          "not-a-fish": { count: 1, best: 1 },
        },
        seconds: -4,
      }),
    );
    expect(caughtCount(save)).toBe(1);
    expect(save.records.bluegill).toEqual({ count: 2, best: 1.5 });
    expect(save.seconds).toBe(0);
  });
});

describe("formatDuration", () => {
  it("pads the seconds", () => {
    expect(formatDuration(0)).toBe("0m 00s");
    expect(formatDuration(425.9)).toBe("7m 05s");
  });
});

describe("isRegistered", () => {
  it("counts every look of a species apart", () => {
    const save = emptySave();
    const species = SPECIES[0];
    addCatch(save, { species, weight: 1 });
    const has = (variant?: "golden" | "shiny") =>
      isRegistered(save.records, species.id, variant);
    expect([has(), has("golden"), has("shiny")]).toEqual([true, false, false]);
    addCatch(save, { species, variant: "golden", weight: 1 });
    expect([has(), has("golden"), has("shiny")]).toEqual([true, true, false]);
    expect(isRegistered(save.records, SPECIES[1].id)).toBe(false);
  });
});
