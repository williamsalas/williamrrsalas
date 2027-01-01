export interface GitHubEvent {
  id: string;
  type: string;
  created_at: string;
  repo?: {
    name?: string;
  };
  payload?: {
    action?: string;
    pull_request?: {
      number: number;
      html_url: string;
      title: string;
      merged?: boolean;
    };
  };
}

export interface TransformedEvent {
  id: string;
  type: string;
  created_at: string;
  repo: string | null;
  pr_number: number;
  url: string;
  title: string;
  merged: boolean;
  action: string | null;
}

export type EtfKey = "fbtc" | "ibit" | "gbtc";
export type PriceKey = "btc" | EtfKey;

export interface PriceData extends Record<PriceKey, number> {
  ts: string;
}

export interface BtcPrices extends PriceData {
  btcPerShare: Record<EtfKey, number>;
  source: "live" | "cached" | "default";
}

export interface FundEntry {
  amount: string;
  buyPrice?: number;
  description?: string;
  /** Whether it is in a retirement account, such as an IRA or a 401(k) */
  retirement?: true;
}

/** What some of the holdings add up to */
export interface Total {
  btc: number;
  usd: number;
}

/** The entries of each fund, by ticker */
export type Holdings = Record<string, FundEntry[]>;

export interface FundConfig {
  ticker: string;
  label: string;
  lsKey: string;
  cssModifier: string;
  priceKey: PriceKey;
  unit: "BTC" | "share";
  decimals: number;
  nativePrefix: string;
  nativePlaceholder: string;
  nativeAriaLabel: string;
}
