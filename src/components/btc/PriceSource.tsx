import { memo, useState, useEffect } from "react";
import { formatUsd } from "../../lib/btc.ts";
import type { BtcPrices } from "../../lib/types.ts";

const OLD_AFTER_MS = 60 * 60_000;

interface PriceSourceProps {
  prices: BtcPrices;
}

export function formatRelativeTime(isoString: string, now: number): string {
  const then = new Date(isoString).getTime();
  let diff = Math.max(0, Math.floor((now - then) / 1000));

  const days = Math.floor(diff / 86400);
  diff %= 86400;
  const hours = Math.floor(diff / 3600);
  diff %= 3600;
  const min = Math.floor(diff / 60);
  const sec = diff % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} day${days !== 1 ? "s" : ""}`);
  if (hours > 0) parts.push(`${hours} hour${hours !== 1 ? "s" : ""}`);
  if (min > 0) parts.push(`${min} min`);
  parts.push(`${sec} second${sec !== 1 ? "s" : ""}`);

  if (parts.length === 1) return `${parts[0]} ago`;
  const last = parts.pop()!;
  return `${parts.join(", ")} and ${last} ago`;
}

export function PriceNotice({ prices }: PriceSourceProps) {
  const now = Date.now();
  if (prices.source === "default") {
    const date = new Date(prices.ts).toLocaleDateString("en-US", {
      dateStyle: "long",
    });
    return (
      <p className="btc-notice" role="status">
        Current prices couldn't be loaded. Dollar amounts use{" "}
        {formatUsd(prices.btc)} per BTC from {date}, so they may be far off.
      </p>
    );
  }
  if (now - Date.parse(prices.ts) > OLD_AFTER_MS) {
    return (
      <p className="btc-notice" role="status">
        Live prices aren't available right now. These are from{" "}
        {formatRelativeTime(prices.ts, now)}.
      </p>
    );
  }
  return null;
}

export const PriceSource = memo(function PriceSource({
  prices,
}: PriceSourceProps) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const relative = formatRelativeTime(prices.ts, now);

  return (
    <p className="btc-price-source">
      Pricing information accurate as of {relative} via{" "}
      <a
        href="https://twelvedata.com"
        target="_blank"
        rel="noopener noreferrer"
      >
        Twelve Data
      </a>
      <br />
      Not affiliated with or endorsed by BlackRock, Fidelity, or Grayscale. Fund
      names and logos are property of their respective owners.
      <br />
      Not financial advice
    </p>
  );
});
