import { describe, it, expect } from "vitest";
import { ZONE } from "../game.ts";
import { landing, parade, paradeFish } from "../moments.ts";
import { SPECIES } from "../species.ts";

describe("landing", () => {
  it("doesn't keep anyone waiting for the card", () => {
    expect(
      landing({ species: SPECIES[0], weight: 1 }, 20, true).length,
    ).toBeLessThan(2);
  });
});

describe.each([ZONE.width, ZONE.maxWidth])("the parade, %i wide", (width) => {
  const { edge, length } = parade(undefined, width / 2);

  it("has every species swim past the boat", () => {
    const passed = new Set<string>();
    for (let time = 0; time < length; time += 0.05) {
      for (const { species, x } of paradeFish(time, edge)) {
        if (Math.abs(x) < 5) passed.add(species.id);
      }
    }
    expect(passed).toEqual(new Set(SPECIES.map(({ id }) => id)));
  });

  it("starts and ends with an empty lake", () => {
    expect(edge).toBeGreaterThan(width / 2);
    for (const time of [0, length]) {
      for (const { x } of paradeFish(time, edge)) {
        expect(Math.abs(x)).toBeGreaterThanOrEqual(edge);
      }
    }
  });

  it("stays in the water that every screen shows", () => {
    for (let time = 0; time < length; time += 0.1) {
      for (const { depth } of paradeFish(time, edge)) {
        expect(depth).toBeGreaterThan(0);
        expect(depth).toBeLessThan(ZONE.depth);
      }
    }
  });
});
