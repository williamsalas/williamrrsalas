import { describe, it, expect } from "vitest";
import { fillCoin, pileFor } from "../btc-pile.ts";

function describePile(btc: number) {
  return pileFor(btc)
    .map(({ art, count, filled }) =>
      filled === 1 ? `${count} ${art}` : `${filled.toFixed(2)} ${art}`,
    )
    .join(", ");
}

describe("pileFor", () => {
  it.each([
    [0, "0.00 bigCoin"],
    [0.04, "0.04 bigCoin"],
    [1, "1 bigCoin"],
    [0.1 + 0.2 + 0.7, "1 bigCoin"],
    [1.66, "1 bigCoin, 0.66 bigCoin"],
    [9.5, "9 bigCoin, 0.50 bigCoin"],
    [10, "1 bag"],
    [23.75, "2 bag, 3 coin, 0.75 coin"],
    [1234.5, "1 vault, 2 chest, 3 bag"],
    [21_000_000, "9 vault"],
    [1e30, "9 vault"],
  ])("draws %d BTC", (btc, expected) => {
    expect(describePile(btc)).toBe(expected);
  });

  it("doesn't draw a tiny amount as nothing", () => {
    expect(pileFor(1e-12)[0].filled).toBeGreaterThan(0);
  });
});

describe("fillCoin", () => {
  const coin = [".kkkk.", "kYywwk", "kYyyyk", ".kkkk."];

  it("fills it from the left", () => {
    expect(fillCoin(coin, 0)).toEqual([".KKKK.", "KuuUUK", "KuuuuK", ".KKKK."]);
    expect(fillCoin(coin, 0.5)).toEqual([
      ".kkKK.",
      "kYyUUK",
      "kYyuuK",
      ".kkKK.",
    ]);
  });

  it("lights up at least one pixel of a tiny amount", () => {
    expect(fillCoin(coin, 0.00000001)[1]).toBe("kYuUUK");
  });
});
