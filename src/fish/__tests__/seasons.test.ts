import { beforeEach, describe, expect, it } from "vitest";
import {
  SEASONS,
  loadSeason,
  nextSeason,
  seasonOn,
  storeSeason,
} from "../seasons.ts";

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

  it("follow the calendar", () => {
    const byMonth = Array.from({ length: 12 }, (_, month) =>
      seasonOn(new Date(2026, month, 1)),
    );
    expect(byMonth).toEqual([
      ...["winter", "winter"],
      ...["spring", "spring", "spring"],
      ...["summer", "summer", "summer"],
      ...["fall", "fall", "fall"],
      "winter",
    ]);
  });

  it("start with today's, until the visitor picks one", () => {
    const july = new Date(2026, 6, 15);
    expect(loadSeason(july)).toBe("summer");
    storeSeason("winter");
    expect(loadSeason(july)).toBe("winter");
  });

  it("ignore a stored value that is unknown", () => {
    localStorage.setItem("gone-fishing-season", "monsoon");
    expect(loadSeason(new Date(2026, 3, 1))).toBe("spring");
  });
});
