import { beforeEach, describe, expect, it } from "vitest";
import {
  emptySave,
  loadSave,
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
    });
    expect(parseSave(text)).toEqual({
      picks: [
        { id: "sweden", percent: null },
        { id: "spain", percent: 13 },
      ],
      mascot: "bear",
      sound: false,
    });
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
