export interface Place {
  id: string;
  lat: number;
  lon: number;
}

export interface Cell {
  /** Null is open sea, which fills up the board. */
  id: string | null;
  col: number;
  row: number;
}

/**
 * Squashes the map into a square: north at the top, west on the left. The same
 * regions always give the same board, in whatever order they were picked.
 */
export function arrange(places: readonly Place[]): Cell[] {
  const count = places.length;
  if (count === 0) return [];
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const byName = (a: Place, b: Place) => (a.id < b.id ? -1 : 1);
  const north = [...places].sort((a, b) => b.lat - a.lat || byName(a, b));
  const cells: Cell[] = [];
  let taken = 0;
  for (let row = 0; row < rows; row++) {
    const size = Math.ceil((count - taken) / (rows - row));
    const line: (Place | null)[] = north
      .slice(taken, taken + size)
      .sort((a, b) => a.lon - b.lon || byName(a, b));
    taken += size;
    // The sea goes where the map has its widest gap, often the Atlantic
    const gap = widestGap(line as Place[]);
    while (line.length < cols) line.splice(gap, 0, null);
    line.forEach((place, col) =>
      cells.push({ id: place?.id ?? null, col, row }),
    );
  }
  return cells;
}

function widestGap(line: readonly Place[]): number {
  let widest = 0;
  let at = line.length;
  for (let i = 1; i < line.length; i++) {
    const gap = line[i].lon - line[i - 1].lon;
    if (gap > widest) {
      widest = gap;
      at = i;
    }
  }
  return at;
}
