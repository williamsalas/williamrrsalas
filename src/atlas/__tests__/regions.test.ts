import { describe, expect, it } from "vitest";
import { GROUP_COLORS, tileHeight } from "../board.ts";
import { EXAMPLE } from "../example.ts";
import { arrange } from "../layout.ts";
import { REGIONS, regionById, searchRegions } from "../regions.ts";

describe("regions", () => {
  it("has all 302 regions of the 2026 update, each with its own id", () => {
    expect(REGIONS).toHaveLength(302);
    expect(new Set(REGIONS.map(({ id }) => id)).size).toBe(302);
  });

  it("has a position and a color for every region", () => {
    for (const { lat, lon, group } of REGIONS) {
      expect(Math.abs(lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
      expect(GROUP_COLORS).toHaveProperty([group]);
    }
  });

  it.each([
    ["sweden", "Sweden"],
    ["chugoku", "Chūgoku Chihō, Japan"],
    ["hawaii", "Hawai‘i"],
    ["tehuantepec southern", "Southern Sierra & Tehuantepec (Mexico)"],
  ])("finds %s", (query, name) => {
    expect(searchRegions(query).map((region) => region.name)).toContain(name);
  });

  it("finds nothing for nonsense, and everything for nothing", () => {
    expect(searchRegions("xyzzy")).toEqual([]);
    expect(searchRegions("  ")).toHaveLength(302);
  });
});

describe("the example", () => {
  it("has 23 known regions that add up to 100%", () => {
    expect(EXAMPLE).toHaveLength(23);
    for (const { id } of EXAMPLE) expect(regionById(id)).toBeDefined();
    expect(EXAMPLE.reduce((sum, { percent }) => sum + percent!, 0)).toBe(100);
  });
});

describe("arrange", () => {
  const places = EXAMPLE.map(({ id }) => regionById(id)!);

  it.each([1, 2, 3, 5, 10, 23])("fills a board for %i regions", (count) => {
    const cells = arrange(places.slice(0, count));
    const spots = new Set(cells.map(({ col, row }) => `${col},${row}`));
    expect(spots.size).toBe(cells.length);
    expect(cells.filter(({ id }) => id !== null)).toHaveLength(count);
    const cols = Math.max(...cells.map(({ col }) => col + 1));
    const rows = Math.max(...cells.map(({ row }) => row + 1));
    expect(cells).toHaveLength(cols * rows);
  });

  it("gives the same board in whatever order regions were picked", () => {
    expect(arrange([...places].reverse())).toEqual(arrange(places));
  });

  it("puts Sweden at the top right and Mexico at the bottom left", () => {
    const at = (id: string) => arrange(places).find((cell) => cell.id === id)!;
    const sweden = at("sweden");
    const mexico = at("southern-sierra-tehuantepec-mexico");
    expect(sweden.row).toBeLessThan(mexico.row);
    expect(sweden.col).toBeGreaterThan(mexico.col);
  });

  it("handles an empty board", () => {
    expect(arrange([])).toEqual([]);
  });
});

describe("tileHeight", () => {
  it("grows with the percentage, and is the same without one", () => {
    expect(tileHeight(16, 16)).toBeGreaterThan(tileHeight(4, 16));
    expect(tileHeight(null, 16)).toBe(tileHeight(null, 0));
  });
});
