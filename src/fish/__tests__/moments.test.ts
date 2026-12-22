import { describe, it, expect } from "vitest";
import { ZONE } from "../game.ts";
import { landing, parade, PARADE_EDGE, paradeFish } from "../moments.ts";
import { SPECIES } from "../species.ts";

describe("landing", () => {
  it("doesn't keep anyone waiting for the card", () => {
    expect(
      landing({ species: SPECIES[0], weight: 1 }, 20, true).length,
    ).toBeLessThan(2);
  });
});

describe("the parade", () => {
  it("has every species swim past the boat", () => {
    const passed = new Set<string>();
    for (let time = 0; time < parade().length; time += 0.05) {
      for (const { species, x } of paradeFish(time)) {
        if (Math.abs(x) < 5) passed.add(species.id);
      }
    }
    expect(passed).toEqual(new Set(SPECIES.map(({ id }) => id)));
  });

  it("starts and ends with an empty lake", () => {
    for (const time of [0, parade().length]) {
      for (const { x } of paradeFish(time)) {
        expect(Math.abs(x)).toBeGreaterThanOrEqual(PARADE_EDGE);
      }
    }
  });

  it("stays in the water that every screen shows", () => {
    for (let time = 0; time < parade().length; time += 0.1) {
      for (const { depth } of paradeFish(time)) {
        expect(depth).toBeGreaterThan(0);
        expect(depth).toBeLessThan(ZONE.depth);
      }
    }
  });
});
