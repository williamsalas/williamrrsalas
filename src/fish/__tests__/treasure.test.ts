import { describe, expect, it } from "vitest";
import { reef } from "../reef.ts";
import { treasure } from "../treasure.ts";

describe("the treasure", () => {
  it.each([
    ["a phone", 188, 406],
    ["a sideways phone", 330, 150],
    ["a desktop", 320, 200],
    ["a tiny window", 12, 12],
  ])("is on the rocks of %s, and in the same places", (_, width, height) => {
    const { ledges } = reef(width, height);
    const { back, front, glints } = treasure(width, height, ledges);
    expect(treasure(width, height, ledges)).toEqual({ back, front, glints });
    if (width > 12) {
      expect(back.data.some((color) => color >= 0)).toBe(true);
      expect(front.data.some((color) => color >= 0)).toBe(true);
    }
  });
});
