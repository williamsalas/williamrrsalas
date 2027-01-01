import { describe, it, expect } from "vitest";
import { createBackup, parseBackup, serializeEntries } from "../btc-storage.ts";

const blank = [{ amount: "" }];

describe("serializeEntries", () => {
  it("leaves out blank and zero entries", () => {
    expect(
      serializeEntries([{ amount: "" }, { amount: "0" }, { amount: "2" }]),
    ).toBe('[{"amount":"2"}]');
    expect(serializeEntries(blank)).toBeNull();
  });
});

describe("backup", () => {
  const holdings = {
    BTC: [{ amount: "1.5", buyPrice: 30_000, description: "Coinbase" }],
    FBTC: [{ amount: "10", retirement: true as const }, { amount: "" }],
    IBIT: blank,
    GBTC: blank,
  };

  it("restores what was backed up", () => {
    expect(parseBackup(createBackup(holdings))).toEqual({
      ...holdings,
      FBTC: [{ amount: "10", retirement: true }],
    });
  });

  it.each([
    ["other text", "hello"],
    ["other JSON", '{"btc":1}'],
    ["null", "null"],
    ["no holdings", createBackup({ ...holdings, BTC: blank, FBTC: blank })],
    ["a bad amount", '{"holdings":{"BTC":[{"amount":"1,5"}]}}'],
    ["a fund that isn't a list", '{"holdings":{"BTC":{"amount":"1"}}}'],
  ])("rejects %s", (_name, text) => {
    expect(parseBackup(text)).toBeNull();
  });
});
