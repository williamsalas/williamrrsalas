import { useState, useEffect } from "react";
import type { BtcPrices, EtfKey, PriceData } from "../lib/types.ts";
import { btcPerShare, DEFAULT_PRICES } from "../lib/btc.ts";

const WORKER_URL = "https://wrrs.williamsalas24.workers.dev/prices";
const FALLBACK_URL = "data/btc-prices.json";

const REQUEST_TIMEOUT = 10_000;
// How long to wait for both responses before showing just the first one
const WAIT_FOR_BOTH = 2_500;
// The worker gets new prices every 10 minutes, so asking sooner is no use
const REFRESH_EVERY = 10 * 60_000;
const RETRY_EVERY = 60_000;

type PriceResponse = PriceData & {
  // Only the cached file has these
  btcPerShare?: Partial<Record<EtfKey, number>>;
};

function isValidResponse(data: unknown): data is PriceResponse {
  if (typeof data !== "object" || data === null) return false;
  const d = data as PriceResponse;
  return (
    [d.btc, d.fbtc, d.ibit, d.gbtc].every(
      (price) => typeof price === "number" && price > 0,
    ) &&
    typeof d.ts === "string" &&
    !isNaN(Date.parse(d.ts))
  );
}

async function load(url: string): Promise<PriceResponse | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    const data: unknown = res.ok ? await res.json() : null;
    return isValidResponse(data) ? data : null;
  } catch {
    return null;
  }
}

function pickPrices(
  live: PriceResponse | null,
  cached: PriceResponse | null,
): BtcPrices {
  // The worker can send old prices when it can't get new ones
  const useLive =
    live && (!cached || Date.parse(live.ts) >= Date.parse(cached.ts));
  const { btc, fbtc, ibit, gbtc, ts } =
    (useLive ? live : cached) ?? DEFAULT_PRICES;
  const prices = { btc, fbtc, ibit, gbtc, ts };
  return {
    ...prices,
    btcPerShare: btcPerShare(prices, cached?.btcPerShare),
    source: useLive ? "live" : cached ? "cached" : "default",
  };
}

interface UseBtcPricesResult {
  prices: BtcPrices;
  loading: boolean;
}

export function useBtcPrices(): UseBtcPricesResult {
  const [prices, setPrices] = useState<BtcPrices | null>(null);

  useEffect(() => {
    let cancelled = false;
    let live: PriceResponse | null = null;
    let cached: PriceResponse | null = null;
    let nextRefresh = Infinity;
    let waiting = true;

    const show = () => {
      if (!cancelled) setPrices(pickPrices(live, cached));
    };
    const showFirst = () => {
      if (!waiting && (live || cached)) show();
    };

    async function refresh() {
      nextRefresh = Infinity;
      let liveFailed = false;
      await Promise.all([
        load(WORKER_URL).then((data) => {
          liveFailed = !data;
          live = data ?? live;
          showFirst();
        }),
        load(FALLBACK_URL).then((data) => {
          cached = data ?? cached;
          showFirst();
        }),
      ]);
      nextRefresh = Date.now() + (liveFailed ? RETRY_EVERY : REFRESH_EVERY);
      show();
    }

    const refreshIfDue = () => {
      if (document.visibilityState === "visible" && Date.now() >= nextRefresh) {
        refresh();
      }
    };

    refresh();
    const waitForBoth = setTimeout(() => {
      waiting = false;
      showFirst();
    }, WAIT_FOR_BOTH);
    const interval = setInterval(refreshIfDue, RETRY_EVERY);
    document.addEventListener("visibilitychange", refreshIfDue);
    return () => {
      cancelled = true;
      clearTimeout(waitForBoth);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshIfDue);
    };
  }, []);

  return { prices: prices ?? pickPrices(null, null), loading: prices === null };
}
