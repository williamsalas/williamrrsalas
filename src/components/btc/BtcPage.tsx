import { useState, useEffect, useMemo, useCallback } from "react";
import { BitcoinPile } from "./BitcoinPile.tsx";
import { FundInput } from "./FundInput.tsx";
import { FundSelector } from "./FundSelector.tsx";
import { AddEntryDialog } from "./AddEntryDialog.tsx";
import { HoldingsBackup } from "./HoldingsBackup.tsx";
import { HoldingsSummary } from "./HoldingsSummary.tsx";
import { UndoBar } from "./UndoBar.tsx";
import { WhatIfTable } from "./WhatIfTable.tsx";
import { SharesPerBtc } from "./SharesPerBtc.tsx";
import { PriceNotice, PriceSource } from "./PriceSource.tsx";
import { ALL_FUNDS, sumHoldings, formatUsd } from "../../lib/btc.ts";
import { readStorage, writeStorage } from "../../lib/btc-storage.ts";
import { useBtcHoldings } from "../../hooks/useBtcHoldings.ts";
import { useBtcPrices } from "../../hooks/useBtcPrices.ts";
import { Footer } from "../Footer.tsx";

const LS_VISIBLE_KEY = "btc-visible-tickers";
const DEFAULT_VISIBLE = ["BTC", "FBTC"];

function loadVisibleTickers(): Set<string> {
  try {
    const parsed: unknown = JSON.parse(readStorage(LS_VISIBLE_KEY) ?? "[]");
    if (Array.isArray(parsed)) {
      const known = ALL_FUNDS.map((f) => f.ticker).filter((ticker) =>
        parsed.includes(ticker),
      );
      if (known.length > 0) return new Set(known);
    }
  } catch {
    // fall through
  }
  return new Set(DEFAULT_VISIBLE);
}

export function BtcPage() {
  const { prices, loading } = useBtcPrices();
  const { holdings, undoMessage, saveFailed, actions } = useBtcHoldings();

  const [visibleTickers, setVisibleTickers] =
    useState<Set<string>>(loadVisibleTickers);

  const [dialogTicker, setDialogTicker] = useState<string | null>(null);
  const [customPrice, setCustomPrice] = useState("");

  const handleToggleFund = useCallback((ticker: string) => {
    setVisibleTickers((prev) => {
      const next = new Set(prev);
      if (next.has(ticker)) {
        next.delete(ticker);
        if (next.size === 0) next.add("BTC");
      } else {
        next.add(ticker);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    writeStorage(LS_VISIBLE_KEY, JSON.stringify([...visibleTickers]));
  }, [visibleTickers]);

  const allFunds = useMemo(
    () =>
      ALL_FUNDS.map((fund) => ({
        fund,
        label: fund.ticker,
        ...sumHoldings(holdings[fund.ticker], fund, prices),
      })),
    [holdings, prices],
  );
  const visibleFunds = useMemo(
    () => allFunds.filter((f) => visibleTickers.has(f.label)),
    [allFunds, visibleTickers],
  );
  const hiddenFunds = allFunds.filter(
    (f) => f.btc > 0 && !visibleTickers.has(f.label),
  );
  const totalBtc = visibleFunds.reduce((sum, f) => sum + f.btc, 0);
  const totalUsd = visibleFunds.reduce((sum, f) => sum + f.usd, 0);

  const dialogFund = ALL_FUNDS.find((f) => f.ticker === dialogTicker);

  if (loading) {
    return (
      <div className="btc-page">
        <h2 className="btc-heading">BTC Holdings Visualizer</h2>
        <p className="btc-loading">Loading prices...</p>
      </div>
    );
  }

  return (
    <div className="btc-page">
      <h2 className="btc-heading">BTC Holdings Visualizer</h2>
      <PriceNotice prices={prices} />
      {saveFailed && (
        <p className="btc-notice" role="alert">
          Your browser isn't saving your changes. They will be gone when you
          close this page, so download a backup below.
        </p>
      )}
      <div className="btc-total-banner" data-testid="total-banner">
        <BitcoinPile btc={totalBtc} />
        <span className="btc-total-banner-btc">
          {totalBtc.toLocaleString("en-US", { maximumFractionDigits: 8 })}{" "}
          bitcoin
        </span>
        <span className="btc-total-banner-value">{formatUsd(totalUsd)}</span>
        {hiddenFunds.length > 0 && (
          <span className="btc-total-banner-hidden">
            Not counting {hiddenFunds.map((f) => f.label).join(" and ")}, which{" "}
            {hiddenFunds.length > 1 ? "are" : "is"} turned off below
          </span>
        )}
      </div>
      <FundSelector
        funds={ALL_FUNDS}
        visibleTickers={visibleTickers}
        onToggle={handleToggleFund}
      />
      <div className="btc-inputs">
        {visibleFunds.map(({ fund }) => (
          <FundInput
            key={fund.ticker}
            fund={fund}
            entries={holdings[fund.ticker]}
            actions={actions}
            onOpenAddDialog={setDialogTicker}
          />
        ))}
      </div>
      {dialogFund && (
        <AddEntryDialog
          fund={dialogFund}
          currentPrice={prices[dialogFund.priceKey]}
          onAdd={(entry) => actions.add(dialogFund.ticker, entry)}
          onClose={() => setDialogTicker(null)}
        />
      )}
      <HoldingsSummary
        holdings={visibleFunds}
        totalBtc={totalBtc}
        totalUsd={totalUsd}
        btcPrice={prices.btc}
      />
      <WhatIfTable
        totalBtc={totalBtc}
        customPrice={customPrice}
        onCustomPriceChange={setCustomPrice}
      />
      <SharesPerBtc prices={prices} visibleTickers={visibleTickers} />
      <HoldingsBackup holdings={holdings} onRestore={actions.restore} />
      <PriceSource prices={prices} />
      <Footer />
      {undoMessage && (
        <UndoBar
          key={undoMessage}
          message={undoMessage}
          onUndo={actions.undo}
          onDismiss={actions.dismissUndo}
        />
      )}
    </div>
  );
}
