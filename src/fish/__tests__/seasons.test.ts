import { beforeEach, describe, expect, it } from "vitest";
import { SEASONS, loadSeason, nextSeason, storeSeason } from "../seasons.ts";

beforeEach(() => localStorage.clear());

describe("seasons", () => {
  it("go around in order", () => {
    expect(SEASONS.map(nextSeason)).toEqual([
      "summer",
      "fall",
      "winter",
      "spring",
    ]);
  });

  it("start in fall, and are remembered", () => {
    expect(loadSeason()).toBe("fall");
    storeSeason("winter");
    expect(loadSeason()).toBe("winter");
  });

  it("go back to fall when the stored value is unknown", () => {
    localStorage.setItem("gone-fishing-season", "monsoon");
    expect(loadSeason()).toBe("fall");
  });
});
