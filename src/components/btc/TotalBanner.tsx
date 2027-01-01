import { memo } from "react";
import { BitcoinPile } from "./BitcoinPile.tsx";
import { formatUsd } from "../../lib/btc.ts";
import type { Total } from "../../lib/types.ts";

interface TotalBannerProps {
  total: Total;
  /** Whether all of the total is in retirement accounts */
  onlyRetirement: boolean;
  /** Null when there is nothing to keep apart */
  retirement: Total | null;
  /** Whether the total has the retirement accounts in it */
  combined: boolean;
  onCombinedChange: (combined: boolean) => void;
  /** The funds with holdings that are turned off */
  hiddenFunds: string[];
}

function Amount({ total }: { total: Total }) {
  return (
    <>
      <span className="btc-total-banner-btc">
        {total.btc.toLocaleString("en-US", { maximumFractionDigits: 8 })}{" "}
        bitcoin
      </span>
      <span className="btc-total-banner-value">{formatUsd(total.usd)}</span>
    </>
  );
}

export const TotalBanner = memo(function TotalBanner({
  total,
  onlyRetirement,
  retirement,
  combined,
  onCombinedChange,
  hiddenFunds,
}: TotalBannerProps) {
  const separate = retirement !== null && !combined;

  return (
    <div className="btc-total-banner" data-testid="total-banner">
      <div data-testid="headline-total">
        <BitcoinPile btc={total.btc} />
        {(separate || onlyRetirement) && (
          <span className="btc-total-banner-label">
            {onlyRetirement ? "Retirement" : "Outside retirement"}
          </span>
        )}
        <Amount total={total} />
      </div>
      {separate && (
        <div className="btc-retirement" data-testid="retirement-banner">
          <BitcoinPile btc={retirement.btc} small />
          <div>
            <span className="btc-total-banner-label">Retirement</span>
            <Amount total={retirement} />
          </div>
        </div>
      )}
      {retirement && (
        <button
          className="btc-retirement-combine"
          onClick={() => onCombinedChange(!combined)}
        >
          {combined ? "Show retirement separately" : "Add retirement to total"}
        </button>
      )}
      {hiddenFunds.length > 0 && (
        <span className="btc-total-banner-hidden">
          Not counting {hiddenFunds.join(" and ")}, which{" "}
          {hiddenFunds.length > 1 ? "are" : "is"} turned off below
        </span>
      )}
    </div>
  );
});
