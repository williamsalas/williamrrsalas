import { memo } from "react";
import { formatBtc, formatUsd } from "../../lib/btc.ts";

interface FundHolding {
  label: string;
  btc: number;
  usd: number;
}

interface HoldingsSummaryProps {
  holdings: FundHolding[];
  totalBtc: number;
  totalUsd: number;
  btcPrice: number;
}

function SummaryRow({
  label,
  btc,
  usd,
  testIdBtc,
  testIdUsd,
}: FundHolding & { testIdBtc: string; testIdUsd: string }) {
  return (
    <div className="btc-summary-row">
      <span
        className={`btc-summary-label${label === "Combined" ? "" : ` summary-label--${label.toLowerCase()}`}`}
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
  totalBtc,
  totalUsd,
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
          testIdBtc={`${h.label.toLowerCase()}-holdings-btc`}
          testIdUsd={`${h.label.toLowerCase()}-holdings-usd`}
        />
      ))}
      <div className="btc-summary-divider" />
      <SummaryRow
        label="Combined"
        btc={totalBtc}
        usd={totalUsd}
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
