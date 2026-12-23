import { memo } from "react";
import { ALL_FUNDS } from "../../lib/btc.ts";
import type { BtcPrices } from "../../lib/types.ts";

interface SharesPerBtcProps {
  prices: BtcPrices;
  visibleTickers: Set<string>;
}

export const SharesPerBtc = memo(function SharesPerBtc({
  prices,
  visibleTickers,
}: SharesPerBtcProps) {
  const visibleEtfs = ALL_FUNDS.filter((f) => visibleTickers.has(f.ticker));

  if (!visibleEtfs.some((f) => f.priceKey !== "btc")) return null;

  return (
    <div className="btc-shares-per-btc">
      <h3 className="btc-shares-per-btc-heading">
        How many ETF shares are in a Bitcoin?
      </h3>
      <table className="btc-shares-per-btc-table">
        <thead>
          <tr>
            <th>Fund</th>
            <th>Share Price</th>
            <th>Shares / BTC</th>
          </tr>
        </thead>
        <tbody>
          {visibleEtfs.map(({ ticker, priceKey }) => {
            if (priceKey === "btc") return null;
            const etfPrice = prices[priceKey];
            const sharesPerBtc = 1 / prices.btcPerShare[priceKey];
            return (
              <tr
                className={`shares-row--${ticker.toLowerCase()}`}
                key={ticker}
              >
                <td>{ticker}</td>
                <td>
                  $
                  {etfPrice.toLocaleString("en-US", {
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td>
                  {sharesPerBtc.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="btc-shares-per-btc-note">
        Measured while the stock market is open. ETF prices stop when it closes,
        but BTC doesn't.
      </p>
    </div>
  );
});
