import { describe, it, expect } from "vitest";
import { SHINY_COLORS } from "../shiny.ts";
import { FISH_SPRITES } from "../sprites.ts";
import type { Sprite } from "../sprites.ts";

function colorsOf(sprite: Sprite): Set<string> {
  const colors = new Set<string>();
  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const color = sprite.get(x, y);
      if (color) colors.add(color);
    }
  }
  return colors;
}

describe("the shiny colors", () => {
  it.each(Object.entries(FISH_SPRITES))("fit the %s", (id, sprite) => {
    const old = Object.keys(SHINY_COLORS[id]);
    expect(old.length).toBeGreaterThan(0);
    // A sprite that gets another color needs a new shiny one too
    expect([...colorsOf(sprite)]).toEqual(expect.arrayContaining(old));
  });
});
