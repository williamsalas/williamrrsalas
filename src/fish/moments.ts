import { ZONE } from "./game.ts";
import type { Catch } from "./game.ts";
import { SPECIES } from "./species.ts";
import type { Species, Variant } from "./species.ts";
import { FISH_SPRITES } from "./sprites.ts";

/** A short scene between the game and a card. The visitor can skip it. */
export type Moment = {
  /** Seconds since it started. */
  time: number;
  /** Seconds until it ends. */
  length: number;
} & (
  | {
      name: "landing";
      species: Species;
      variant?: Variant;
      isNew: boolean;
      /** Where the fish leaves the water, from the middle of the zone. */
      from: number;
    }
  | {
      name: "parade";
      variant?: Variant;
      /** Where it starts and ends, from the middle of the lake. */
      edge: number;
    }
);

/** How long a landed fish is in the air before the fisherman has it. */
export const LEAP_SECONDS = 0.5;
const HOLD_SECONDS = 1.1;

export function landing(
  { species, variant }: Catch,
  from: number,
  isNew: boolean,
): Moment {
  const length = LEAP_SECONDS + HOLD_SECONDS;
  return { name: "landing", time: 0, length, species, variant, from, isNew };
}

/** How far outside the fishing zone the parade starts and ends. */
const PARADE_MARGIN = 16;
const PARADE_SPEED = 75;
const PARADE_GAP = 16;
/** Two rows that pass each other, so the parade stays short. */
const PARADE_ROWS = [
  { depth: 26, direction: -1, species: SPECIES.filter((_, i) => i % 2 === 0) },
  { depth: 66, direction: 1, species: SPECIES.filter((_, i) => i % 2 === 1) },
] as const;

/**
 * Every species swims past the boat once, all in the same colors. `zoneEdge` is
 * how far the fishing zone reaches to each side.
 */
export function parade(
  variant?: Variant,
  zoneEdge = ZONE.width / 2,
): Extract<Moment, { name: "parade" }> {
  const edge = zoneEdge + PARADE_MARGIN;
  const longest = Math.max(
    ...PARADE_ROWS.map(({ species }) =>
      species.reduce(
        (sum, { id }) => sum + FISH_SPRITES[id].width + PARADE_GAP,
        0,
      ),
    ),
  );
  const length = (edge * 2 + longest) / PARADE_SPEED;
  return { name: "parade", time: 0, length, variant, edge };
}

/** The middle of each fish in the parade, as a position in the fishing zone. */
export function paradeFish(time: number, edge: number) {
  return PARADE_ROWS.flatMap(({ depth, direction, species }) => {
    let behind = 0;
    return species.map((one, i) => {
      const size = FISH_SPRITES[one.id].width;
      const swum = PARADE_SPEED * time - behind - size / 2;
      behind += size + PARADE_GAP;
      return {
        species: one,
        x: direction * (swum - edge),
        depth: depth + Math.sin(time * 3 + i * 1.3) * 4,
        direction,
      };
    });
  });
}
