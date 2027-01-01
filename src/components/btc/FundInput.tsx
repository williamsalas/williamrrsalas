import { memo, useEffect, useState } from "react";
import { EntryRow } from "./EntryRow.tsx";
import { canConsolidate } from "../../lib/btc.ts";
import type { HoldingsActions } from "../../hooks/useBtcHoldings.ts";
import type { FundConfig, FundEntry } from "../../lib/types.ts";

interface FundInputProps {
  fund: FundConfig;
  entries: FundEntry[];
  actions: HoldingsActions;
  onOpenAddDialog: (ticker: string) => void;
}

export const FundInput = memo(function FundInput({
  fund,
  entries,
  actions,
  onOpenAddDialog,
}: FundInputProps) {
  const { ticker } = fund;
  // The entries picked for merging, or null while not merging
  const [selected, setSelected] = useState<Set<number> | null>(null);
  const [detailsOpen, setDetailsOpen] = useState<
    Record<number, boolean | undefined>
  >({});

  // Both go by the position of an entry
  useEffect(() => {
    setSelected(null);
    setDetailsOpen({});
  }, [entries.length]);

  const toggleSelected = (index: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  };

  const picked = entries.filter((_, i) => selected?.has(i));
  let mergeLabel = `Merge ${picked.length} entries`;
  if (!canConsolidate(picked)) mergeLabel = "Can't mix in retirement";
  else if (picked.length < 2) mergeLabel = "Pick 2 or more";

  return (
    <div className={`btc-input-group btc-input-group--${fund.cssModifier}`}>
      <div className="btc-label">{fund.label}</div>
      {entries.map((entry, i) => (
        <EntryRow
          key={i}
          fund={fund}
          entry={entry}
          index={i}
          selected={selected && selected.has(i)}
          onToggleSelected={() => toggleSelected(i)}
          open={detailsOpen[i]}
          onOpenChange={(open) =>
            setDetailsOpen((prev) => ({ ...prev, [i]: open }))
          }
          onChange={(patch) => actions.change(ticker, i, patch)}
          onRemove={() => actions.remove(ticker, i)}
        />
      ))}
      <div className="btc-entry-actions">
        {selected ? (
          <>
            <button
              className="btc-entry-action btc-entry-action--main"
              disabled={picked.length < 2 || !canConsolidate(picked)}
              onClick={() => actions.consolidate(ticker, [...selected])}
            >
              {mergeLabel}
            </button>
            <button
              className="btc-entry-action"
              onClick={() => setSelected(null)}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              className="btc-entry-action"
              onClick={() => onOpenAddDialog(ticker)}
            >
              Add {ticker}
            </button>
            {entries.length >= 2 && (
              <button
                className="btc-entry-action"
                onClick={() => setSelected(new Set())}
                aria-label={`Merge ${ticker} entries`}
              >
                Merge entries
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
});
