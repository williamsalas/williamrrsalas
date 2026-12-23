import { memo, useState, useEffect } from "react";
import { sanitizeNumericInput, formatUsd } from "../../lib/btc.ts";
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
  const [selected, setSelected] = useState<Set<number>>(new Set());
  // Only the notes that were shown or hidden by hand. The others are shown
  // when there is something in them.
  const [noteOpen, setNoteOpen] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setSelected((prev) => (prev.size === 0 ? prev : new Set()));
    setNoteOpen({});
  }, [entries.length]);

  const toggleSelected = (index: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleConsolidate = () => {
    actions.consolidate(ticker, [...selected]);
    setSelected(new Set());
  };

  const showCheckboxes = entries.length >= 2;
  const canConsolidate = selected.size >= 2;

  return (
    <div className={`btc-input-group btc-input-group--${fund.cssModifier}`}>
      <div className="btc-label">{fund.label}</div>
      {entries.map((entry, i) => {
        const showNote = noteOpen[i] ?? Boolean(entry.description);
        return (
          <div className="btc-entry-wrap" key={i}>
            <div className="btc-input-row">
              {showCheckboxes && (
                <input
                  type="checkbox"
                  className="btc-entry-checkbox"
                  checked={selected.has(i)}
                  onChange={() => toggleSelected(i)}
                  aria-label={`Select ${ticker} entry ${i + 1}`}
                />
              )}
              <span className="btc-input-prefix">{fund.nativePrefix}</span>
              <input
                className="btc-input"
                type="text"
                inputMode="decimal"
                name={`${fund.cssModifier}-${i}`}
                value={entry.amount}
                onChange={(e) =>
                  actions.change(ticker, i, {
                    amount: sanitizeNumericInput(e.target.value),
                  })
                }
                placeholder={fund.nativePlaceholder}
                aria-label={`${fund.nativeAriaLabel} ${i + 1}`}
              />
              {entry.buyPrice != null && (
                <span className="btc-entry-buy-price">
                  @ {formatUsd(entry.buyPrice)}
                </span>
              )}
              <button
                className={`btc-note-toggle${showNote || entry.description ? " btc-note-toggle--active" : ""}`}
                // Otherwise the note loses the focus first, and that closes it
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  setNoteOpen((prev) => ({ ...prev, [i]: !showNote }))
                }
                aria-label={`${showNote ? "Hide" : "Show"} note for ${ticker} entry ${i + 1}`}
                title={
                  showNote
                    ? "Hide note"
                    : entry.description
                      ? "Show note"
                      : "Add note"
                }
              >
                <i className="fa-regular fa-note-sticky" />
              </button>
              <button
                className="btc-entry-remove"
                onClick={() => actions.remove(ticker, i)}
                aria-label={`Remove ${ticker} entry ${i + 1}`}
              >
                ×
              </button>
            </div>
            {showNote && (
              <input
                className="btc-entry-description"
                type="text"
                value={entry.description ?? ""}
                onChange={(e) =>
                  actions.change(ticker, i, {
                    description: e.target.value || undefined,
                  })
                }
                onBlur={(e) => {
                  if (!e.target.value)
                    setNoteOpen((prev) => ({ ...prev, [i]: false }));
                }}
                placeholder="Add note..."
                maxLength={200}
                autoFocus={noteOpen[i] && !entry.description}
                aria-label={`Note for ${ticker} entry ${i + 1}`}
              />
            )}
          </div>
        );
      })}
      {canConsolidate && (
        <button
          className="btc-entry-consolidate"
          onClick={handleConsolidate}
          aria-label={`Consolidate ${selected.size} selected ${ticker} entries`}
        >
          Consolidate {selected.size} selected
        </button>
      )}
      <button
        className="btc-entry-add"
        onClick={() => onOpenAddDialog(ticker)}
        aria-label={`Add ${ticker} entry`}
      >
        +
      </button>
    </div>
  );
});
