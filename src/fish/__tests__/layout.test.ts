import { describe, expect, it, vi } from "vitest";
import { ZONE } from "../game.ts";

// The scene paints its sprites as soon as it loads, which jsdom can't do
vi.mock("../sprites.ts", async (original) => {
  const sprites = await original<typeof import("../sprites.ts")>();
  sprites.Sprite.prototype.toCanvas = () => document.createElement("canvas");
  return sprites;
});
const { layout, pickScale } = await import("../scene.ts");

/** What the lake looks like in a window of this many CSS pixels. */
function lake(width: number, height: number, ratio = 1) {
  const scale = pickScale(width * ratio, height * ratio, ratio);
  const view = layout(
    Math.round((width * ratio) / scale),
    Math.round((height * ratio) / scale),
  );
  return { ...view, pixel: scale / ratio };
}

const SCREENS: [string, number, number, number][] = [
  ["a small phone", 320, 568, 2],
  ["a phone", 390, 844, 3],
  ["a phone held sideways", 844, 390, 3],
  ["a tablet", 820, 1180, 2],
  ["a laptop", 1440, 789, 2],
  ["1080p", 1920, 950, 1],
  ["1440p", 2560, 1198, 1],
  ["4K", 3840, 1950, 1],
  ["4K that looks like 1080p", 1920, 950, 2],
  ["4K that looks like 1440p", 2560, 1198, 2],
  ["an ultrawide", 3440, 1250, 1],
];

describe("the lake on every screen", () => {
  it.each(SCREENS)("fits the fishing zone on %s", (_, ...size) => {
    const { width, height, water, zone } = lake(...size);
    expect(width).toBeGreaterThanOrEqual(zone);
    expect(height - water).toBeGreaterThan(ZONE.depth);
    expect(zone).toBeGreaterThanOrEqual(ZONE.width);
    expect(zone).toBeLessThanOrEqual(ZONE.maxWidth);
    // The boat is in the middle, so both sides have to be whole pixels
    expect(zone % 2).toBe(0);
  });

  it("is only wider where there is room for the shores", () => {
    expect(lake(390, 844, 3).zone).toBe(ZONE.width);
    expect(lake(1440, 789, 2).zone).toBe(ZONE.width);
    expect(lake(2560, 1198).zone).toBeGreaterThan(ZONE.width);
    expect(lake(3440, 1250).zone).toBe(ZONE.maxWidth);
  });

  it("shows more on big screens instead of larger pixels", () => {
    expect(lake(2560, 1198).pixel).toBe(5);
    for (const [width, height, ratio] of [
      [2560, 1198, 1],
      [2560, 1198, 2],
      [3840, 1950, 1],
    ]) {
      expect(lake(width, height, ratio).height).toBeGreaterThanOrEqual(236);
    }
  });

  it("keeps the pixels as large as they were on small screens", () => {
    expect(lake(390, 844, 3).pixel).toBe(2);
    expect(lake(1440, 789, 2).pixel).toBe(4);
    expect(lake(1920, 950).pixel).toBe(4);
  });
});
