import { useState, useEffect, useMemo, useCallback } from "react";
import { FundInput } from "./FundInput.tsx";
import { FundSelector } from "./FundSelector.tsx";
import { AddEntryDialog } from "./AddEntryDialog.tsx";
import { HoldingsBackup } from "./HoldingsBackup.tsx";
import { HoldingsSummary } from "./HoldingsSummary.tsx";
import { TotalBanner } from "./TotalBanner.tsx";
import { UndoBar } from "./UndoBar.tsx";
import { WhatIfTable } from "./WhatIfTable.tsx";
import { SharesPerBtc } from "./SharesPerBtc.tsx";
import { PriceNotice, PriceSource } from "./PriceSource.tsx";
import { ALL_FUNDS, sumHoldings } from "../../lib/btc.ts";
import { readStorage, writeStorage } from "../../lib/btc-storage.ts";
import { useBtcHoldings } from "../../hooks/useBtcHoldings.ts";
import { useBtcPrices } from "../../hooks/useBtcPrices.ts";
import { Footer } from "../Footer.tsx";
import type { Total } from "../../lib/types.ts";

const LS_VISIBLE_KEY = "btc-visible-tickers";
const LS_COMBINED_KEY = "btc-combine-retirement";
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

function addUp(totals: Total[]): Total {
  return {
    btc: totals.reduce((sum, t) => sum + t.btc, 0),
    usd: totals.reduce((sum, t) => sum + t.usd, 0),
  };
}

export function BtcPage() {
  const { prices, loading } = useBtcPrices();
  const { holdings, undoMessage, saveFailed, actions } = useBtcHoldings();

  const [visibleTickers, setVisibleTickers] =
    useState<Set<string>>(loadVisibleTickers);

  const [dialogTicker, setDialogTicker] = useState<string | null>(null);
  const [customPrice, setCustomPrice] = useState("");

  // Whether the visitor wants retirement accounts in the total
  const [combined, setCombined] = useState(
    () => readStorage(LS_COMBINED_KEY) === "true",
  );
  const handleCombinedChange = useCallback((next: boolean) => {
    setCombined(next);
    writeStorage(LS_COMBINED_KEY, next ? "true" : null);
  }, []);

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
      ALL_FUNDS.map((fund) => {
        const entries = holdings[fund.ticker];
        const sum = (some: typeof entries) => sumHoldings(some, fund, prices);
        return {
          fund,
          label: fund.ticker,
          ...sum(entries),
          retirement: sum(entries.filter((e) => e.retirement)),
          outside: sum(entries.filter((e) => !e.retirement)),
        };
      }),
    [holdings, prices],
  );
  const visibleFunds = useMemo(
    () => allFunds.filter((f) => visibleTickers.has(f.label)),
    [allFunds, visibleTickers],
  );
  const hiddenFunds = useMemo(
    () =>
      allFunds
        .filter((f) => f.btc > 0 && !visibleTickers.has(f.label))
        .map((f) => f.label),
    [allFunds, visibleTickers],
  );
  const { total, outside, retirement, onlyRetirement } = useMemo(() => {
    const inRetirement = addUp(visibleFunds.map((f) => f.retirement));
    const outside = addUp(visibleFunds.map((f) => f.outside));
    return {
      total: addUp(visibleFunds),
      outside,
      // Null unless there is something on both sides to keep apart
      retirement: inRetirement.btc > 0 && outside.btc > 0 ? inRetirement : null,
      onlyRetirement: inRetirement.btc > 0 && outside.btc === 0,
    };
  }, [visibleFunds]);
  const headline = retirement && !combined ? outside : total;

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
      <TotalBanner
        total={headline}
        onlyRetirement={onlyRetirement}
        retirement={retirement}
        combined={combined}
        onCombinedChange={handleCombinedChange}
        hiddenFunds={hiddenFunds}
      />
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
        total={total}
        outsideRetirement={outside}
        retirement={retirement}
        btcPrice={prices.btc}
      />
      <WhatIfTable
        totalBtc={headline.btc}
        retirementBtc={combined ? 0 : (retirement?.btc ?? 0)}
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
