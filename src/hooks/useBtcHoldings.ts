import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ALL_FUNDS,
  consolidateEntries,
  parseStoredEntries,
} from "../lib/btc.ts";
import {
  readStorage,
  serializeEntries,
  writeStorage,
} from "../lib/btc-storage.ts";
import type { FundEntry, Holdings } from "../lib/types.ts";

interface State {
  holdings: Holdings;
  /** What to go back to after the last change, if that change lost something */
  undo: { message: string; holdings: Holdings } | null;
}

export interface HoldingsActions {
  change: (ticker: string, index: number, patch: Partial<FundEntry>) => void;
  add: (ticker: string, entry: FundEntry) => void;
  remove: (ticker: string, index: number) => void;
  consolidate: (ticker: string, indices: number[]) => void;
  restore: (holdings: Holdings) => void;
  undo: () => void;
  dismissUndo: () => void;
}

const isBlank = (e: FundEntry) => !e.amount && !e.description;

/**
 * The visitor's holdings, kept in localStorage.
 *
 * Several tabs can be open, so a tab only writes the funds that changed in it,
 * and picks up what the others wrote.
 */
export function useBtcHoldings() {
  // The text in storage for each fund, as this tab last saw it
  const [stored] = useState(
    () => new Map(ALL_FUNDS.map((f) => [f.ticker, readStorage(f.lsKey)])),
  );
  const [{ holdings, undo }, setState] = useState<State>(() => ({
    holdings: Object.fromEntries(
      ALL_FUNDS.map((f) => [
        f.ticker,
        parseStoredEntries(stored.get(f.ticker)!),
      ]),
    ),
    undo: null,
  }));
  const saved = useRef(holdings);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    let failed = false;
    for (const { ticker, lsKey } of ALL_FUNDS) {
      if (holdings[ticker] === saved.current[ticker]) continue;
      const text = serializeEntries(holdings[ticker]);
      if (writeStorage(lsKey, text)) {
        saved.current = { ...saved.current, [ticker]: holdings[ticker] };
        stored.set(ticker, text);
      } else {
        failed = true;
      }
    }
    setSaveFailed(failed);
  }, [holdings, stored]);

  useEffect(() => {
    const readOtherTabs = () => {
      const changed: Holdings = {};
      for (const { ticker, lsKey } of ALL_FUNDS) {
        const text = readStorage(lsKey);
        if (text === stored.get(ticker)) continue;
        stored.set(ticker, text);
        changed[ticker] = parseStoredEntries(text);
      }
      if (Object.keys(changed).length === 0) return;
      saved.current = { ...saved.current, ...changed };
      setState((s) => ({
        holdings: { ...s.holdings, ...changed },
        undo: null,
      }));
    };
    window.addEventListener("storage", readOtherTabs);
    // Browsers can freeze a tab in the background, and it misses the event
    document.addEventListener("visibilitychange", readOtherTabs);
    return () => {
      window.removeEventListener("storage", readOtherTabs);
      document.removeEventListener("visibilitychange", readOtherTabs);
    };
  }, [stored]);

  const edit = useCallback(
    (
      ticker: string,
      update: (entries: FundEntry[]) => FundEntry[],
      undoMessage?: string,
    ) =>
      setState((s) => {
        const before = s.holdings[ticker];
        const after = update(before);
        // Removing a blank row loses nothing
        const lost = serializeEntries(before) !== serializeEntries(after);
        return {
          holdings: { ...s.holdings, [ticker]: after },
          undo:
            undoMessage && lost
              ? { message: undoMessage, holdings: s.holdings }
              : null,
        };
      }),
    [],
  );

  const actions = useMemo<HoldingsActions>(
    () => ({
      change: (ticker, index, patch) =>
        edit(ticker, (entries) =>
          entries.map((e, i) => (i === index ? { ...e, ...patch } : e)),
        ),
      add: (ticker, entry) =>
        edit(ticker, (entries) => [
          ...entries.filter((e) => !isBlank(e)),
          entry,
        ]),
      remove: (ticker, index) =>
        edit(
          ticker,
          (entries) =>
            entries.length > 1
              ? entries.filter((_, i) => i !== index)
              : [{ amount: "" }],
          `Removed a ${ticker} entry`,
        ),
      consolidate: (ticker, indices) =>
        edit(
          ticker,
          (entries) => [
            consolidateEntries(indices.map((i) => entries[i])),
            ...entries.filter((_, i) => !indices.includes(i)),
          ],
          `Consolidated ${indices.length} ${ticker} entries`,
        ),
      restore: (restored) =>
        setState((s) => ({
          holdings: restored,
          undo: { message: "Restored the backup", holdings: s.holdings },
        })),
      undo: () =>
        setState((s) =>
          s.undo ? { holdings: s.undo.holdings, undo: null } : s,
        ),
      dismissUndo: () => setState((s) => ({ ...s, undo: null })),
    }),
    [edit],
  );

  return { holdings, undoMessage: undo?.message, saveFailed, actions };
}
