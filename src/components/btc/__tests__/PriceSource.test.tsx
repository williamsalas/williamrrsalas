import { describe, it, expect, afterEach, vi, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import {
  PriceNotice,
  PriceSource,
  formatRelativeTime,
} from "../PriceSource.tsx";
import type { BtcPrices } from "../../../lib/types.ts";

const btcPerShare = { fbtc: 0.00086835, ibit: 0.00056515, gbtc: 0.00076914 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("formatRelativeTime", () => {
  it("shows seconds only for short durations", () => {
    const ts = "2026-03-01T12:00:00Z";
    const now = new Date("2026-03-01T12:00:45Z").getTime();
    expect(formatRelativeTime(ts, now)).toBe("45 seconds ago");
  });

  it("shows minutes and seconds", () => {
    const ts = "2026-03-01T12:00:00Z";
    const now = new Date("2026-03-01T12:02:30Z").getTime();
    expect(formatRelativeTime(ts, now)).toBe("2 min and 30 seconds ago");
  });

  it("shows hours, minutes, and seconds", () => {
    const ts = "2026-03-01T12:00:00Z";
    const now = new Date("2026-03-01T15:12:05Z").getTime();
    expect(formatRelativeTime(ts, now)).toBe(
      "3 hours, 12 min and 5 seconds ago",
    );
  });

  it("shows days, hours, minutes, and seconds", () => {
    const ts = "2026-03-01T12:00:00Z";
    const now = new Date("2026-03-02T15:12:05Z").getTime();
    expect(formatRelativeTime(ts, now)).toBe(
      "1 day, 3 hours, 12 min and 5 seconds ago",
    );
  });

  it("handles singular units", () => {
    const ts = "2026-03-01T12:00:00Z";
    const now = new Date("2026-03-01T13:01:01Z").getTime();
    expect(formatRelativeTime(ts, now)).toBe("1 hour, 1 min and 1 second ago");
  });

  it("returns 0 seconds for identical timestamps", () => {
    const ts = "2026-03-01T12:00:00Z";
    const now = new Date("2026-03-01T12:00:00Z").getTime();
    expect(formatRelativeTime(ts, now)).toBe("0 seconds ago");
  });

  it("omits zero-value segments except seconds", () => {
    const ts = "2026-03-01T12:00:00Z";
    const now = new Date("2026-03-02T12:00:07Z").getTime();
    expect(formatRelativeTime(ts, now)).toBe("1 day and 7 seconds ago");
  });
});

describe("PriceSource", () => {
  it("shows relative time and Twelve Data link", () => {
    vi.setSystemTime(new Date("2026-03-01T14:32:30Z"));
    const prices: BtcPrices = {
      btc: 97432.15,
      fbtc: 84.23,
      ibit: 55.12,
      gbtc: 76.45,
      btcPerShare,
      ts: "2026-03-01T14:30:00Z",
      source: "live",
    };
    render(<PriceSource prices={prices} />);
    expect(
      screen.getByText(/Pricing information accurate as of/),
    ).toBeInTheDocument();
    expect(screen.getByText(/2 min and 30 seconds ago/)).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "https://twelvedata.com",
    );
    expect(screen.getByText(/Not financial advice/)).toBeInTheDocument();
  });

  it("shows relative time for cached source", () => {
    vi.setSystemTime(new Date("2026-03-01T12:05:00Z"));
    const prices: BtcPrices = {
      btc: 72508.44,
      fbtc: 63.68,
      ibit: 41.45,
      gbtc: 56.975,
      btcPerShare,
      ts: "2026-03-01T12:00:00Z",
      source: "cached",
    };
    render(<PriceSource prices={prices} />);
    expect(screen.getByText(/5 min and 0 seconds ago/)).toBeInTheDocument();
  });

  it("shows relative time for default source", () => {
    vi.setSystemTime(new Date("2026-03-01T01:00:00Z"));
    const prices: BtcPrices = {
      btc: 72508.44,
      fbtc: 63.68,
      ibit: 41.45,
      gbtc: 56.975,
      btcPerShare,
      ts: "2026-03-01T00:00:00Z",
      source: "default",
    };
    render(<PriceSource prices={prices} />);
    expect(screen.getByText(/1 hour and 0 seconds ago/)).toBeInTheDocument();
  });
});

describe("PriceNotice", () => {
  const prices: BtcPrices = {
    btc: 48368.51,
    fbtc: 40.88,
    ibit: 26.61,
    gbtc: 36.2,
    btcPerShare,
    ts: "2026-12-22T12:00:00Z",
    source: "live",
  };

  it("says nothing about recent prices", () => {
    vi.setSystemTime(new Date("2026-12-22T12:59:00Z"));
    render(<PriceNotice prices={{ ...prices, source: "cached" }} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("says how old the prices are, even if the worker sent them", () => {
    vi.setSystemTime(new Date("2026-12-22T15:00:00Z"));
    render(<PriceNotice prices={prices} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "These are from 3 hours and 0 seconds ago",
    );
  });

  it("warns about the built-in prices", () => {
    vi.setSystemTime(new Date("2026-12-22T12:00:00Z"));
    render(<PriceNotice prices={{ ...prices, source: "default" }} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Dollar amounts use $48,368.51 per BTC from December 22, 2026",
    );
  });
});
