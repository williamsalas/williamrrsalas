import type { PILE_ART } from "../components/btc/pile-art.ts";

export interface PilePart {
  art: keyof typeof PILE_ART;
  count: number;
  /** How much of it is there, from 0 to 1. Only a single coin can be partial. */
  filled: number;
}

const SATS = 100_000_000;
const MAX_BTC = 21_000_000;
/** With more of them, the art would be too small on a phone. */
const MAX_PARTS = 3;
const MAX_COUNT = 9;

const LARGE = [
  { art: "vault", btc: 1_000 },
  { art: "chest", btc: 100 },
  { art: "bag", btc: 10 },
] as const;

/**
 * What to draw for an amount: whole coins, and one that is partly filled. From
 * 10 BTC on, there are bags and larger things as well.
 */
export function pileFor(btc: number): PilePart[] {
  // Whole sats, because fractions of BTC don't add up exactly. Any amount above
  // zero is at least one.
  let sats = Math.round(Math.min(btc, MAX_BTC) * SATS);
  if (btc > 0) sats = Math.max(1, sats);
  const parts: PilePart[] = [];
  const add = (art: PilePart["art"], count: number, filled = 1) => {
    if (count > 0) {
      parts.push({ art, count: Math.min(count, MAX_COUNT), filled });
    }
  };
  // Without bags, there is room for a coin with more detail
  const coin = sats < 10 * SATS ? "bigCoin" : "coin";
  for (const { art, btc: worth } of LARGE) {
    add(art, Math.floor(sats / (worth * SATS)));
    sats %= worth * SATS;
  }
  add(coin, Math.floor(sats / SATS));
  sats %= SATS;
  if (sats > 0 || parts.length === 0) add(coin, 1, sats / SATS);
  return parts.slice(0, MAX_PARTS);
}

/**
 * Empties a coin from the right, so that half a coin is its left half. Anything
 * above zero lights up at least one pixel.
 */
export function fillCoin(rows: readonly string[], filled: number): string[] {
  const inside: [x: number, y: number][] = [];
  for (let x = 0; x < rows[0].length; x++) {
    rows.forEach((row, y) => {
      if (row[x] !== "." && row[x] !== "k") inside.push([x, y]);
    });
  }
  const amount = Math.ceil(filled * inside.length);
  // The outline is too dark to count, so it just goes along
  const edge = amount > 0 ? inside[amount - 1][0] : -1;
  const lit = new Set(inside.slice(0, amount).map(([x, y]) => `${x},${y}`));
  return rows.map((row, y) =>
    [...row]
      .map((letter, x) => {
        if (letter === ".") return letter;
        if (letter === "k") return x <= edge ? "k" : "K";
        if (lit.has(`${x},${y}`)) return letter;
        return letter === "w" ? "U" : "u";
      })
      .join(""),
  );
}
