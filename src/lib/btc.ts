import type {
  BtcPrices,
  EtfKey,
  FundConfig,
  FundEntry,
  PriceData,
  Total,
} from "./types.ts";

// Only used when neither the worker nor the cached file can be loaded
export const DEFAULT_PRICES: PriceData = {
  btc: 48_368.51,
  fbtc: 40.88,
  ibit: 26.61,
  gbtc: 36.2,
  ts: "2026-12-22T23:25:25Z",
};

// Measured during market hours in December 2026. Fund fees lower these very
// slowly, by 0.25% a year for FBTC and IBIT and 1.5% for GBTC.
const DEFAULT_BTC_PER_SHARE: Record<EtfKey, number> = {
  fbtc: 0.00086835,
  ibit: 0.00056515,
  gbtc: 0.00076914,
};

// BTC never moves this much while the stock market is closed. A bigger gap
// means that the fund changed, for example with a share split.
const MAX_RATIO_GAP = 0.3;

/**
 * How much BTC a share of each ETF holds.
 *
 * Share price / BTC price is off by up to 12% while the stock market is
 * closed, because only BTC keeps moving. So this uses the ratio that
 * tools/update_btc_prices.py measured while it was open.
 */
export function btcPerShare(
  prices: PriceData,
  measured?: Partial<Record<EtfKey, number>>,
): Record<EtfKey, number> {
  const ratio = (key: EtfKey) => {
    const fromPrices = prices[key] / prices.btc;
    const known = measured?.[key] ?? DEFAULT_BTC_PER_SHARE[key];
    return Math.abs(known / fromPrices - 1) < MAX_RATIO_GAP
      ? known
      : fromPrices;
  };
  return { fbtc: ratio("fbtc"), ibit: ratio("ibit"), gbtc: ratio("gbtc") };
}

export const WHAT_IF_PRICES = [100_000, 126_200, 200_000, 500_000, 1_000_000];

export function sanitizeNumericInput(raw: string): string {
  // Allow only digits and a single decimal point
  let result = "";
  let hasDot = false;
  for (const ch of raw) {
    if (ch >= "0" && ch <= "9") {
      result += ch;
    } else if (ch === "." && !hasDot) {
      hasDot = true;
      result += ch;
    }
  }
  if (result.startsWith(".")) result = "0" + result;
  return result;
}

/**
 * Reads a typed or pasted number that can have a decimal comma or thousands
 * separators, and returns it with only a decimal point. "1,234" could be both,
 * and counts as thousands.
 */
export function readNumber(text: string): string {
  const number = text.replace(/[^\d.,]/g, "");
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(number)) {
    return number.replaceAll(",", "");
  }
  if (/^[1-9]\d{0,2}(\.\d{3})+,\d*$/.test(number)) {
    return number.replaceAll(".", "").replace(",", ".");
  }
  return sanitizeNumericInput(number.replaceAll(",", "."));
}

/** Whether the comma could be a decimal one as well as a thousands separator. */
export function isAmbiguousNumber(text: string): boolean {
  return /^[1-9]\d{0,2},\d{3}$/.test(text);
}

export function formatWithCommas(value: string): string {
  if (!value) return "";
  const [int, dec] = value.split(".");
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec !== undefined ? `${withCommas}.${dec}` : withCommas;
}

/** The number as text for an amount field, without exponents or extra zeros. */
export function toAmount(value: number, decimals: number): string {
  const text = value.toFixed(decimals);
  return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
}

export function sumHoldings(
  entries: FundEntry[],
  fund: FundConfig,
  prices: BtcPrices,
): Total {
  const amount = entries.reduce((sum, entry) => {
    const n = parseFloat(entry.amount);
    return n > 0 ? sum + n : sum;
  }, 0);
  return {
    btc:
      fund.priceKey === "btc"
        ? amount
        : amount * prices.btcPerShare[fund.priceKey],
    usd: amount * prices[fund.priceKey],
  };
}

export function formatUsd(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatBtc(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 8,
    maximumFractionDigits: 8,
  });
}

function readAmount(value: unknown): string {
  if (typeof value !== "string" && typeof value !== "number") return "";
  const text = String(value);
  // Tiny amounts used to be saved like "6.9e-7", which turns into 6.97 when
  // it goes through an amount field
  return /^[\d.]+e-?\d+$/.test(text) ? toAmount(Number(text), 12) : text;
}

export function toEntry(value: unknown): FundEntry {
  // Legacy format: just the amount
  if (typeof value !== "object" || value === null) {
    return { amount: readAmount(value) };
  }
  const { amount, buyPrice, description, retirement } = value as Record<
    string,
    unknown
  >;
  return {
    amount: readAmount(amount),
    ...(typeof buyPrice === "number" ? { buyPrice } : {}),
    ...(typeof description === "string" && description ? { description } : {}),
    ...(retirement === true ? { retirement } : {}),
  };
}

export function parseStoredEntries(raw: string | null): FundEntry[] {
  if (!raw) return [{ amount: "" }];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.length > 0 ? parsed.map(toEntry) : [{ amount: "" }];
    }
  } catch {
    // Fall through to the legacy format
  }
  return [{ amount: raw }];
}

/**
 * Whether the entries can be merged. An entry is in a retirement account or it
 * isn't, so a mix would count part of it in the wrong place.
 */
export function canConsolidate(entries: FundEntry[]): boolean {
  return entries.every((e) => e.retirement === entries[0].retirement);
}

/** Merges the entries into one. Its buy price is the average that was paid. */
export function consolidateEntries(entries: FundEntry[]): FundEntry {
  let total = 0;
  let cost: number | undefined = 0;
  for (const { amount, buyPrice } of entries) {
    const n = parseFloat(amount) || 0;
    total += n;
    if (n === 0) continue;
    // Without the price of every part, an average would be wrong
    cost =
      cost === undefined || buyPrice === undefined
        ? undefined
        : cost + n * buyPrice;
  }
  const description = entries
    .map((e) => e.description)
    .filter(Boolean)
    .join(" · ");
  return {
    amount: toAmount(total, 8),
    ...(cost !== undefined && total > 0 ? { buyPrice: cost / total } : {}),
    ...(description ? { description } : {}),
    ...(entries.every((e) => e.retirement) ? { retirement: true } : {}),
  };
}

function etf(ticker: string, priceKey: EtfKey): FundConfig {
  return {
    ticker,
    label: `${ticker} Holdings`,
    lsKey: `btc-holdings-${priceKey}-shares`,
    cssModifier: priceKey,
    priceKey,
    unit: "share",
    decimals: 6,
    nativePrefix: "Shares",
    nativePlaceholder: "0",
    nativeAriaLabel: `${ticker} shares`,
  };
}

export const ALL_FUNDS: FundConfig[] = [
  {
    ticker: "BTC",
    label: "BTC Holdings",
    lsKey: "btc-holdings-btc",
    cssModifier: "btc",
    priceKey: "btc",
    unit: "BTC",
    decimals: 8,
    nativePrefix: "BTC",
    nativePlaceholder: "0.00000000",
    nativeAriaLabel: "BTC amount",
  },
  etf("FBTC", "fbtc"),
  etf("IBIT", "ibit"),
  etf("GBTC", "gbtc"),
];
