import { useRef, useEffect, useState } from "react";
import {
  sanitizeNumericInput,
  formatWithCommas,
  toAmount,
} from "../../lib/btc.ts";
import type { FundConfig, FundEntry } from "../../lib/types.ts";

const DISMISS_THRESHOLD = 100;

const ACCENT_COLORS: Record<string, string> = {
  btc: "#f7931a",
  fbtc: "#76a923",
  ibit: "#ffffff",
  gbtc: "#9481c4",
};

interface AddEntryDialogProps {
  fund: FundConfig;
  currentPrice: number;
  onAdd: (entry: FundEntry) => void;
  onClose: () => void;
}

export function AddEntryDialog({
  fund,
  currentPrice,
  onAdd,
  onClose,
}: AddEntryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const dragY = useRef<number | null>(null);
  const offsetYRef = useRef(0);
  const [offsetY, setOffsetY] = useState(0);
  const [mode, setMode] = useState<"native" | "usd">("native");
  const [amount, setAmount] = useState("");
  const [buyPrice, setBuyPrice] = useState(currentPrice.toString());
  const [description, setDescription] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
    // showModal focuses the first button, even with autoFocus on the input
    amountRef.current?.focus();
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      dragY.current = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (dragY.current === null) return;
      const dy = Math.max(0, e.touches[0].clientY - dragY.current);
      if (dy > 0) e.preventDefault();
      offsetYRef.current = dy;
      setOffsetY(dy);
    };

    const handleTouchEnd = () => {
      if (offsetYRef.current > DISMISS_THRESHOLD) {
        el.close();
      } else {
        setOffsetY(0);
      }
      offsetYRef.current = 0;
      dragY.current = null;
    };

    el.addEventListener("touchstart", handleTouchStart);
    el.addEventListener("touchmove", handleTouchMove, { passive: false });
    el.addEventListener("touchend", handleTouchEnd);
    return () => {
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
    };
  }, []);

  // Rounded to what the row can show, such as 8 decimals for BTC
  const converted = toAmount(
    parseFloat(amount) / parseFloat(buyPrice),
    fund.decimals,
  );
  const newAmount = mode === "native" ? amount : converted;
  const isValid = parseFloat(newAmount) > 0 && isFinite(parseFloat(newAmount));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    const desc = description.trim();
    onAdd({
      amount: newAmount,
      ...(mode === "usd" ? { buyPrice: parseFloat(buyPrice) } : {}),
      ...(desc ? { description: desc } : {}),
    });
    // Closing it, instead of only removing it, puts the focus back on "+"
    dialogRef.current?.close();
  };

  const style: React.CSSProperties & Record<string, string> = {
    "--accent": ACCENT_COLORS[fund.cssModifier] ?? ACCENT_COLORS.btc,
  };
  if (offsetY > 0) {
    style.transform = `translateY(${offsetY}px)`;
    style.transition = "none";
  }

  return (
    <dialog
      ref={dialogRef}
      className="add-entry-dialog"
      style={style}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
    >
      <div className="add-entry-dialog-handle" />
      <form className="add-entry-dialog-content" onSubmit={handleSubmit}>
        <h3 className="add-entry-dialog-title">Add {fund.ticker} Entry</h3>
        <div className="add-entry-dialog-toggle">
          <button
            className={`add-entry-dialog-toggle-btn${mode === "native" ? " add-entry-dialog-toggle-btn--active" : ""}`}
            onClick={() => setMode("native")}
            type="button"
          >
            {fund.nativePrefix}
          </button>
          <button
            className={`add-entry-dialog-toggle-btn${mode === "usd" ? " add-entry-dialog-toggle-btn--active" : ""}`}
            onClick={() => setMode("usd")}
            type="button"
          >
            USD
          </button>
        </div>
        <label className="add-entry-dialog-label">
          {mode === "native" ? fund.nativePrefix : "USD Amount"}
          <input
            ref={amountRef}
            className="add-entry-dialog-input"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(sanitizeNumericInput(e.target.value))}
            placeholder={mode === "native" ? fund.nativePlaceholder : "0.00"}
            aria-label={
              mode === "native"
                ? `${fund.ticker} amount`
                : `USD amount for ${fund.ticker}`
            }
          />
        </label>
        <label className="add-entry-dialog-label">
          Note (optional)
          <input
            className="add-entry-dialog-input"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Coinbase purchase"
            maxLength={200}
            aria-label="Note for this entry"
          />
        </label>
        <div
          className={`add-entry-dialog-usd-fields${mode === "usd" ? " add-entry-dialog-usd-fields--open" : ""}`}
          inert={mode !== "usd"}
        >
          <div className="add-entry-dialog-usd-fields-inner">
            <label className="add-entry-dialog-label">
              Price per {fund.unit}
              <input
                className="add-entry-dialog-input"
                type="text"
                inputMode="decimal"
                value={buyPrice}
                onChange={(e) =>
                  setBuyPrice(sanitizeNumericInput(e.target.value))
                }
                aria-label={`Buy price per ${fund.unit}`}
              />
            </label>
            {mode === "usd" && isValid && (
              <div className="add-entry-dialog-preview">
                = {formatWithCommas(converted)} {fund.nativePrefix}
              </div>
            )}
          </div>
        </div>
        <div className="add-entry-dialog-actions">
          <button
            className="add-entry-dialog-cancel"
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            Cancel
          </button>
          <button
            className="add-entry-dialog-add"
            disabled={!isValid}
            type="submit"
          >
            Add
          </button>
        </div>
      </form>
    </dialog>
  );
}
