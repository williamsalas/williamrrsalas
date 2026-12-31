import { describe, it, expect } from "vitest";
import {
  ALL_FUNDS,
  DEFAULT_PRICES,
  btcPerShare,
  consolidateEntries,
  isAmbiguousNumber,
  readNumber,
  sanitizeNumericInput,
  sumHoldings,
  toAmount,
  formatUsd,
  formatBtc,
  parseStoredEntries,
  formatWithCommas,
} from "../btc.ts";
import type { BtcPrices } from "../types.ts";

describe("sanitizeNumericInput", () => {
  it("allows digits and a single decimal point", () => {
    expect(sanitizeNumericInput("123.45")).toBe("123.45");
  });

  it("strips non-numeric characters", () => {
    expect(sanitizeNumericInput("$1,234.56")).toBe("1234.56");
  });

  it("allows only one decimal point", () => {
    expect(sanitizeNumericInput("1.2.3")).toBe("1.23");
  });

  it("returns empty string for empty input", () => {
    expect(sanitizeNumericInput("")).toBe("");
  });

  it("prepends 0 for leading decimal point", () => {
    expect(sanitizeNumericInput(".5")).toBe("0.5");
  });
});

describe("readNumber", () => {
  it.each([
    ["0.5", "0.5"],
    ["0,5", "0.5"],
    [",5", "0.5"],
    ["1,", "1."],
    ["1,5", "1.5"],
    ["0,125", "0.125"],
    ["0,12345678", "0.12345678"],
    ["1234,567", "1234.567"],
    ["0.5,", "0.5"],
    ["0,5.", "0.5"],
    ["1,234", "1234"],
    ["1,234,567", "1234567"],
    ["$1,234.56", "1234.56"],
    ["1.234,56 €", "1234.56"],
    ["1 234,56", "1234.56"],
    ["1.234", "1.234"],
    ["", ""],
  ])("reads %j as %j", (text, number) => {
    expect(readNumber(text)).toBe(number);
  });

  it("knows which numbers could mean two things", () => {
    expect(isAmbiguousNumber("1,234")).toBe(true);
    expect(isAmbiguousNumber("0,123")).toBe(false);
    expect(isAmbiguousNumber("1,234,567")).toBe(false);
  });
});

// Saturday, December 5, 2026: BTC had dropped 12% since the ETFs last traded
const weekend = {
  btc: 42_687.77,
  fbtc: 42.34,
  ibit: 27.56,
  gbtc: 37.48,
  ts: "2026-12-05T23:32:55Z",
};
const measured = { fbtc: 0.00086688, ibit: 0.00056463, gbtc: 0.00076866 };

describe("btcPerShare", () => {
  it("uses the measured ratio instead of prices from different times", () => {
    expect(btcPerShare(weekend, measured)).toEqual(measured);
  });

  it("has a ratio for when none was measured yet", () => {
    const ratio = btcPerShare(weekend);
    expect(ratio.fbtc / measured.fbtc).toBeCloseTo(1, 2);
    expect(ratio.ibit / measured.ibit).toBeCloseTo(1, 2);
    expect(ratio.gbtc / measured.gbtc).toBeCloseTo(1, 2);
  });

  it("goes by the prices after a share split", () => {
    const split = { ...weekend, fbtc: weekend.fbtc / 3 };
    const ratio = btcPerShare(split, measured);
    expect(ratio.fbtc).toBe(split.fbtc / split.btc);
    expect(ratio.ibit).toBe(measured.ibit);
  });
});

describe("sumHoldings", () => {
  const prices: BtcPrices = {
    ...weekend,
    btcPerShare: measured,
    source: "live",
  };
  const [btc, fbtc] = ALL_FUNDS;

  it("adds up BTC", () => {
    const sum = sumHoldings([{ amount: "1" }, { amount: "0.5" }], btc, prices);
    expect(sum).toEqual({ btc: 1.5, usd: 1.5 * weekend.btc });
  });

  it("values shares at their own price and measured BTC", () => {
    const sum = sumHoldings([{ amount: "100" }], fbtc, prices);
    expect(sum.usd).toBeCloseTo(4234, 6);
    expect(sum.btc).toBeCloseTo(0.086688, 10);
  });

  it("skips blank and unreadable amounts", () => {
    const entries = [{ amount: "" }, { amount: "{bad" }, { amount: "-1" }];
    expect(sumHoldings(entries, btc, prices)).toEqual({ btc: 0, usd: 0 });
  });
});

describe("toAmount", () => {
  it.each([
    [100, 8, "100"],
    [0.002067460833505105, 8, "0.00206746"],
    [0.0000005, 8, "0.0000005"],
    [1.5, 0, "2"],
    [0, 8, "0"],
  ])("formats %s with up to %s decimals", (value, decimals, expected) => {
    expect(toAmount(value, decimals)).toBe(expected);
  });
});

describe("consolidateEntries", () => {
  it("averages the buy price by amount", () => {
    expect(
      consolidateEntries([
        { amount: "1", buyPrice: 30_000 },
        { amount: "3", buyPrice: 50_000 },
      ]),
    ).toEqual({ amount: "4", buyPrice: 45_000 });
  });

  it("has no buy price when one of the entries doesn't", () => {
    expect(
      consolidateEntries([{ amount: "1", buyPrice: 30_000 }, { amount: "3" }]),
    ).toEqual({ amount: "4" });
  });

  it("joins the notes", () => {
    expect(
      consolidateEntries([
        { amount: "1", description: "Coinbase" },
        { amount: "1" },
        { amount: "1", description: "Kraken" },
      ]).description,
    ).toBe("Coinbase · Kraken");
  });
});

describe("formatUsd", () => {
  it("formats a number as USD currency", () => {
    expect(formatUsd(1234.5)).toBe("$1,234.50");
  });

  it("formats zero", () => {
    expect(formatUsd(0)).toBe("$0.00");
  });

  it("formats large numbers", () => {
    expect(formatUsd(1_000_000)).toBe("$1,000,000.00");
  });
});

describe("formatBtc", () => {
  it("formats with 8 decimal places", () => {
    expect(formatBtc(1.5)).toBe("1.50000000");
  });

  it("formats zero", () => {
    expect(formatBtc(0)).toBe("0.00000000");
  });
});

describe("parseStoredEntries", () => {
  it("returns [{amount: ''}] for null", () => {
    expect(parseStoredEntries(null)).toEqual([{ amount: "" }]);
  });

  it("returns [{amount: ''}] for empty string", () => {
    expect(parseStoredEntries("")).toEqual([{ amount: "" }]);
  });

  it("wraps a legacy single value in a FundEntry", () => {
    expect(parseStoredEntries("2.5")).toEqual([{ amount: "2.5" }]);
  });

  it("migrates legacy string array to FundEntry array", () => {
    expect(parseStoredEntries('["1","2.5"]')).toEqual([
      { amount: "1" },
      { amount: "2.5" },
    ]);
  });

  it("parses new FundEntry array format", () => {
    expect(
      parseStoredEntries('[{"amount":"1","buyPrice":100000},{"amount":"2.5"}]'),
    ).toEqual([{ amount: "1", buyPrice: 100000 }, { amount: "2.5" }]);
  });

  it("returns [{amount: ''}] for an empty JSON array", () => {
    expect(parseStoredEntries("[]")).toEqual([{ amount: "" }]);
  });

  it("keeps long notes whole", () => {
    const description = "a".repeat(300);
    const raw = JSON.stringify([{ amount: "1", description }]);
    expect(parseStoredEntries(raw)).toEqual([{ amount: "1", description }]);
  });

  it("reads amounts that were saved with an exponent", () => {
    expect(parseStoredEntries('[{"amount":"6.9e-7"}]')).toEqual([
      { amount: "0.00000069" },
    ]);
  });

  it("returns legacy value as FundEntry for invalid JSON", () => {
    expect(parseStoredEntries("{bad")).toEqual([{ amount: "{bad" }]);
  });
});

describe("formatWithCommas", () => {
  it("returns empty string for empty input", () => {
    expect(formatWithCommas("")).toBe("");
  });

  it("adds commas to large integers", () => {
    expect(formatWithCommas("1000000")).toBe("1,000,000");
  });

  it("does not add commas to small numbers", () => {
    expect(formatWithCommas("999")).toBe("999");
  });

  it("preserves decimal portion", () => {
    expect(formatWithCommas("1234567.89")).toBe("1,234,567.89");
  });

  it("handles number with trailing dot", () => {
    expect(formatWithCommas("1000.")).toBe("1,000.");
  });
});

describe("default prices", () => {
  it("have a price for every fund", () => {
    for (const fund of ALL_FUNDS) {
      expect(DEFAULT_PRICES[fund.priceKey]).toBeGreaterThan(0);
    }
  });
});
