import { memo } from "react";
import { formatBtc, formatUsd } from "../../lib/btc.ts";
import type { Total } from "../../lib/types.ts";

interface FundHolding extends Total {
  label: string;
}

interface HoldingsSummaryProps {
  holdings: FundHolding[];
  total: Total;
  outsideRetirement: Total;
  /** Null when there is no split to show */
  retirement: Total | null;
  btcPrice: number;
}

function SummaryRow({
  label,
  btc,
  usd,
  color,
  testIdBtc,
  testIdUsd,
}: FundHolding & { color?: string; testIdBtc: string; testIdUsd: string }) {
  return (
    <div className="btc-summary-row">
      <span
        className={`btc-summary-label${color ? ` summary-label--${color}` : ""}`}
      >
        {label}
      </span>
      <span className="btc-summary-amounts">
        <span className="btc-summary-value" data-testid={testIdBtc}>
          {formatBtc(btc)} BTC
        </span>
        <span className="btc-summary-sep">/</span>
        <span className="btc-summary-value" data-testid={testIdUsd}>
          {formatUsd(usd)}
        </span>
      </span>
    </div>
  );
}

export const HoldingsSummary = memo(function HoldingsSummary({
  holdings,
  total,
  outsideRetirement,
  retirement,
  btcPrice,
}: HoldingsSummaryProps) {
  const hasEtf = holdings.some((h) => h.label !== "BTC" && h.btc > 0);

  return (
    <div className="btc-summary">
      <h3 className="btc-summary-heading">Total Holdings</h3>
      {holdings.map((h) => (
        <SummaryRow
          key={h.label}
          label={h.label}
          btc={h.btc}
          usd={h.usd}
          color={h.label.toLowerCase()}
          testIdBtc={`${h.label.toLowerCase()}-holdings-btc`}
          testIdUsd={`${h.label.toLowerCase()}-holdings-usd`}
        />
      ))}
      <div className="btc-summary-divider" />
      {retirement && (
        <>
          <SummaryRow
            label="Outside retirement"
            {...outsideRetirement}
            testIdBtc="outside-retirement-btc"
            testIdUsd="outside-retirement-usd"
          />
          <SummaryRow
            label="Retirement"
            {...retirement}
            testIdBtc="retirement-btc"
            testIdUsd="retirement-usd"
          />
        </>
      )}
      <SummaryRow
        label="Combined"
        {...total}
        testIdBtc="total-btc"
        testIdUsd="current-value"
      />
      <div className="btc-summary-note">
        @ {formatUsd(btcPrice)} per BTC
        {hasEtf && ". ETFs are valued at their last share price."}
      </div>
    </div>
  );
});
