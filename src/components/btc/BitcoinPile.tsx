import { memo } from "react";
import type { CSSProperties } from "react";
import { fillCoin, pileFor } from "../../lib/btc-pile.ts";
import type { PilePart } from "../../lib/btc-pile.ts";
import { PILE_ART, PILE_COLORS } from "./pile-art.ts";

/** The rest goes behind the first row, a bit higher. */
const PER_ROW = 5;

/** The room for all of it, in screen pixels. */
const PHONE_ROOM = 287;
const DESKTOP_ROOM = 520;
const MAX_HEIGHT = 170;
const SMALL_MAX_HEIGHT = 70;
const MAX_SCALE = 7;

/** One path per color, with a line for every run of pixels. */
function toPaths(rows: string[]) {
  const paths = new Map<string, string>();
  rows.forEach((row, y) => {
    for (const { 0: run, index } of row.matchAll(/([^.])\1*/g)) {
      const line = `M${index} ${y}h${run.length}v1h-${run.length}z`;
      paths.set(run[0], (paths.get(run[0]) ?? "") + line);
    }
  });
  return [...paths].map(([letter, d]) => (
    <path key={letter} fill={PILE_COLORS[letter]} d={d} />
  ));
}

const SPRITES = Object.fromEntries(
  Object.entries(PILE_ART).map(([name, rows]) => [
    name,
    { width: rows[0].length, height: rows.length, paths: toPaths(rows) },
  ]),
);

function arrange({ art, count, filled }: PilePart) {
  const { width, height, paths } = SPRITES[art];
  const perRow = Math.min(count, PER_ROW);
  // They overlap, so that a full row is less than twice as wide as one
  const step =
    perRow > 1
      ? Math.round(Math.min(width * 0.4, (width * 0.86) / (perRow - 1)))
      : 0;
  const rise = Math.round(height * 0.3);
  const rows = Math.ceil(count / PER_ROW);
  const items = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / PER_ROW);
    return {
      key: i,
      row,
      // Every other row is shifted, so that it shows between those in front
      x: (i % PER_ROW) * step + (row % 2) * Math.floor(step / 2),
      y: (rows - 1 - row) * rise,
    };
  });
  // The last one drawn is in front
  items.sort((a, b) => b.row - a.row || a.key - b.key);
  return {
    key: filled < 1 ? "partial" : art,
    items,
    paths: filled < 1 ? toPaths(fillCoin(PILE_ART[art], filled)) : paths,
    width: width + step * (perRow - 1),
    height: height + rise * (rows - 1),
  };
}

/** The amount as coins, and as bags and larger things from 10 BTC on. */
export const BitcoinPile = memo(function BitcoinPile({
  btc,
  small = false,
}: {
  btc: number;
  small?: boolean;
}) {
  const parts = pileFor(btc).map(arrange);
  const width = parts.reduce((sum, part) => sum + part.width, 0);
  const height = Math.max(...parts.map((part) => part.height));
  // Whole numbers keep the pixels square
  const scaleFor = (room: number) =>
    Math.max(
      2,
      Math.min(
        MAX_SCALE,
        Math.floor(room / width),
        Math.floor((small ? SMALL_MAX_HEIGHT : MAX_HEIGHT) / height),
      ),
    );
  const scales = {
    "--phone-scale": scaleFor(PHONE_ROOM),
    "--desktop-scale": scaleFor(DESKTOP_ROOM),
  } as CSSProperties;

  return (
    <div className="btc-pile" style={scales} aria-hidden="true">
      {parts.map((part) => (
        <svg
          key={part.key}
          className="btc-pile-part"
          style={{ "--width": part.width } as CSSProperties}
          viewBox={`0 0 ${part.width} ${part.height}`}
        >
          {part.items.map(({ key, x, y }) => (
            <g key={key} transform={`translate(${x} ${y})`}>
              <g className="btc-pile-item">{part.paths}</g>
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
});
