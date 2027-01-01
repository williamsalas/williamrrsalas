import { toAmount } from "../../lib/btc.ts";
import { useNumberInput } from "../../hooks/useNumberInput.ts";
import { NumberHint } from "./NumberHint.tsx";
import type { FundConfig, FundEntry } from "../../lib/types.ts";

interface EntryRowProps {
  fund: FundConfig;
  entry: FundEntry;
  index: number;
  /** Null while the visitor isn't merging entries */
  selected: boolean | null;
  onToggleSelected: () => void;
  /** Undefined until the details are shown or hidden by hand */
  open: boolean | undefined;
  onOpenChange: (open: boolean | undefined) => void;
  onChange: (patch: Partial<FundEntry>) => void;
  onRemove: () => void;
}

export function EntryRow({
  fund,
  entry,
  index,
  selected,
  onToggleSelected,
  open,
  onOpenChange,
  onChange,
  onRemove,
}: EntryRowProps) {
  const { buyPrice, description, retirement } = entry;
  const name = `${fund.ticker} entry ${index + 1}`;
  const hasDetails = buyPrice !== undefined || Boolean(description);
  const showDetails = open ?? hasDetails;

  const amountInput = useNumberInput(entry.amount, (amount) =>
    onChange({ amount }),
  );
  const priceInput = useNumberInput(
    buyPrice === undefined ? "" : toAmount(buyPrice, 2),
    (text) => {
      const price = parseFloat(text);
      onChange({ buyPrice: isNaN(price) ? undefined : price });
    },
  );

  return (
    <div className="btc-entry-wrap">
      <div className="btc-input-row">
        {selected !== null && (
          <label className="btc-entry-select">
            <input
              type="checkbox"
              className="btc-entry-checkbox"
              checked={selected}
              onChange={onToggleSelected}
              aria-label={`Select ${name}`}
            />
          </label>
        )}
        <span className="btc-input-prefix">{fund.nativePrefix}</span>
        <input
          className="btc-input"
          name={`${fund.cssModifier}-${index}`}
          {...amountInput.inputProps}
          placeholder={fund.nativePlaceholder}
          aria-label={`${fund.nativeAriaLabel} ${index + 1}`}
        />
        {/* On a narrow phone, there is no room for it next to the checkbox */}
        {selected === null && (
          <button
            className={`btc-note-toggle${retirement ? " btc-note-toggle--active" : ""}`}
            onClick={() =>
              onChange({ retirement: retirement ? undefined : true })
            }
            aria-pressed={Boolean(retirement)}
            aria-label={`${name} is in a retirement account`}
            title="In a retirement account"
          >
            <i className="fa-solid fa-piggy-bank" />
          </button>
        )}
        <button
          className={`btc-note-toggle${showDetails || hasDetails ? " btc-note-toggle--active" : ""}`}
          // Otherwise the details lose the focus first, and that closes them
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onOpenChange(!showDetails)}
          aria-expanded={showDetails}
          aria-label={`Price and note for ${name}`}
          title={showDetails ? "Hide price and note" : "Show price and note"}
        >
          <i className="fa-regular fa-note-sticky" />
        </button>
        <button
          className="btc-entry-remove"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
        >
          ×
        </button>
      </div>
      <NumberHint text={amountInput.hint} />
      {retirement && (
        <span className="btc-entry-retirement">Retirement account</span>
      )}
      {showDetails && (
        <div
          className="btc-entry-details"
          // Keeps them there while the last one is cleared to type a new one
          onFocus={() => onOpenChange(true)}
          onBlur={(e) => {
            if (!hasDetails && !e.currentTarget.contains(e.relatedTarget)) {
              onOpenChange(undefined);
            }
          }}
        >
          <label className="btc-entry-price">
            Bought at $
            <input
              className="btc-entry-detail"
              {...priceInput.inputProps}
              placeholder={`Price per ${fund.unit}`}
              aria-label={`Buy price for ${name}`}
            />
          </label>
          <NumberHint text={priceInput.hint} />
          <input
            className="btc-entry-detail"
            type="text"
            value={description ?? ""}
            onChange={(e) =>
              onChange({ description: e.target.value || undefined })
            }
            placeholder="Add note..."
            maxLength={200}
            autoFocus={open === true && !hasDetails}
            aria-label={`Note for ${name}`}
          />
        </div>
      )}
    </div>
  );
}
