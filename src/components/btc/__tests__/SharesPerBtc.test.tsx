import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { SharesPerBtc } from "../SharesPerBtc.tsx";
import type { BtcPrices } from "../../../lib/types.ts";

afterEach(cleanup);

const prices: BtcPrices = {
  btc: 72_508.44,
  fbtc: 63.68,
  ibit: 41.45,
  gbtc: 56.975,
  ts: "2025-01-01T00:00:00Z",
  btcPerShare: { fbtc: 0.00086835, ibit: 0.00056515, gbtc: 0.00076914 },
  source: "default",
};

describe("SharesPerBtc", () => {
  it("renders nothing when no ETF funds are visible", () => {
    const { container } = render(
      <SharesPerBtc prices={prices} visibleTickers={new Set()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("shows ratio for a single visible ETF fund", () => {
    render(<SharesPerBtc prices={prices} visibleTickers={new Set(["FBTC"])} />);
    expect(screen.getByText("FBTC")).toBeInTheDocument();
    expect(screen.queryByText("IBIT")).not.toBeInTheDocument();
  });

  it("shows ratios for multiple visible ETF funds", () => {
    render(
      <SharesPerBtc
        prices={prices}
        visibleTickers={new Set(["FBTC", "IBIT"])}
      />,
    );
    expect(screen.getByText("FBTC")).toBeInTheDocument();
    expect(screen.getByText("IBIT")).toBeInTheDocument();
  });

  it("doesn't change with the BTC price while the ETFs aren't trading", () => {
    render(
      <SharesPerBtc
        prices={{ ...prices, btc: 60_000 }}
        visibleTickers={new Set(["FBTC"])}
      />,
    );
    expect(screen.getByText("1,151.61")).toBeInTheDocument();
  });
});
