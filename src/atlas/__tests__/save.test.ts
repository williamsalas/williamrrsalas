import { beforeEach, describe, expect, it } from "vitest";
import {
  emptySave,
  hasSeen,
  loadSave,
  markSeen,
  parsePercent,
  parseSave,
  storeSave,
} from "../save.ts";

beforeEach(() => localStorage.clear());

describe("save", () => {
  it("comes back the way it was stored", () => {
    const save = {
      picks: [
        { id: "sweden", percent: 13 },
        { id: "spain", percent: null },
      ],
      mascot: "collie" as const,
      sound: true,
      seen: { sweden: ["Midsummer"], france: ["Chenonceau", "Wine"] },
    };
    storeSave(save);
    expect(loadSave()).toEqual(save);
  });

  it.each([null, "", "{", "null", "[]", "7", '{"picks":7}'])(
    "starts empty from %s",
    (text) => {
      expect(parseSave(text)).toEqual(emptySave());
    },
  );

  it("keeps what is valid in a damaged save", () => {
    const text = JSON.stringify({
      picks: [
        { id: "sweden", percent: 400 },
        { id: "atlantis", percent: 5 },
        null,
        { id: "spain", percent: 13 },
        { id: "spain", percent: 2 },
      ],
      mascot: "dragon",
      sound: "yes",
      seen: {
        sweden: ["Midsummer", 7, "Midsummer"],
        atlantis: ["Poseidon"],
        spain: "all",
      },
    });
    expect(parseSave(text)).toEqual({
      picks: [
        { id: "sweden", percent: null },
        { id: "spain", percent: 13 },
      ],
      mascot: "bear",
      sound: false,
      seen: { sweden: ["Midsummer"] },
    });
  });

  it("still opens a save from before spots were remembered", () => {
    const text = '{"picks":[{"id":"spain","percent":13}],"mascot":"cat"}';
    expect(parseSave(text)).toMatchObject({ mascot: "cat", seen: {} });
  });

  it("remembers each spot once", () => {
    const save = emptySave();
    expect(hasSeen(save, "sweden", "Midsummer")).toBe(false);
    expect(markSeen(save, "sweden", "Midsummer")).toBe(true);
    expect(markSeen(save, "sweden", "Midsummer")).toBe(false);
    expect(hasSeen(save, "sweden", "Midsummer")).toBe(true);
    expect(hasSeen(save, "spain", "Midsummer")).toBe(false);
  });
});

describe("parsePercent", () => {
  it.each([
    ["13", 13],
    [" 13 % ", 13],
    ["0,5", 0.5],
    ["100", 100],
    ["0", null],
    ["101", null],
    ["", null],
    [".", null],
    ["-3", null],
    ["1e2", null],
  ])("reads %j as %s", (text, value) => {
    expect(parsePercent(text)).toBe(value);
  });
});
