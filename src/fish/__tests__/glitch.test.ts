import { describe, it, expect } from "vitest";
import { scramble, showScrambled } from "../glitch.ts";

describe("scramble", () => {
  it("keeps the length and the spaces, but no letters", () => {
    for (let seed = 0; seed < 50; seed++) {
      const broken = scramble("wait for a bite...", seed);
      expect(broken).toHaveLength(18);
      expect(broken.split(" ").map((word) => word.length)).toEqual([
        4, 3, 1, 7,
      ]);
      expect(broken).not.toMatch(/[a-z]/);
    }
  });

  it("can leave the start readable", () => {
    expect(scramble("MissingNo Fish", 4, 7).startsWith("Missing")).toBe(true);
  });
});

describe("showScrambled", () => {
  it("still tells screen readers the truth", () => {
    const hint = document.createElement("p");
    showScrambled(hint, "tap now!", 1);
    showScrambled(hint, "tap now!", 2);
    const [broken, real] = hint.children;
    expect(broken.getAttribute("aria-hidden")).toBe("true");
    expect(broken.textContent).toBe(scramble("tap now!", 2));
    expect(real.textContent).toBe("tap now!");
  });
});
