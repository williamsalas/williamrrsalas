import { ALL_FUNDS, parseStoredEntries, toEntry } from "./btc.ts";
import type { FundEntry, Holdings } from "./types.ts";

// Browsers can block localStorage or run out of space, and then every call
// throws. The page has to keep working without it.
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Saves the text, or removes the key for null. Returns whether it worked. */
export function writeStorage(key: string, text: string | null): boolean {
  try {
    if (text === null) localStorage.removeItem(key);
    else localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

function worthSaving(entry: FundEntry): boolean {
  return (
    parseFloat(entry.amount) > 0 ||
    entry.buyPrice !== undefined ||
    Boolean(entry.description)
  );
}

export function serializeEntries(entries: FundEntry[]): string | null {
  const kept = entries.filter(worthSaving);
  return kept.length > 0 ? JSON.stringify(kept) : null;
}

export function createBackup(holdings: Holdings): string {
  const funds = ALL_FUNDS.map((fund) => [
    fund.ticker,
    holdings[fund.ticker].filter(worthSaving),
  ]);
  return JSON.stringify(
    { version: 1, holdings: Object.fromEntries(funds) },
    null,
    2,
  );
}

/** Returns null when the text isn't a backup with holdings in it. */
export function parseBackup(text: string): Holdings | null {
  let funds: Record<string, unknown> | undefined;
  try {
    funds = JSON.parse(text)?.holdings;
  } catch {
    return null;
  }
  if (typeof funds !== "object" || funds === null) return null;

  const result: Holdings = {};
  let count = 0;
  for (const { ticker } of ALL_FUNDS) {
    const saved = funds[ticker] ?? [];
    if (!Array.isArray(saved)) return null;
    const entries = saved.map(toEntry);
    if (!entries.every((e) => /^\d*\.?\d*$/.test(e.amount) && worthSaving(e))) {
      return null;
    }
    count += entries.length;
    result[ticker] = entries.length > 0 ? entries : parseStoredEntries(null);
  }
  return count > 0 ? result : null;
}
