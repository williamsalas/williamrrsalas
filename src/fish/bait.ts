import type { Game } from "./game.ts";
import type { Save } from "./save.ts";

/** How many catches earn one throw. */
export const BAIT_CATCHES = 3;

export function isBaitReady({ bait }: Save): boolean {
  return bait >= BAIT_CATCHES;
}

/** Every landed fish counts, but the visitor holds one throw at most. */
export function earnBait(save: Save) {
  save.bait = Math.min(BAIT_CATCHES, save.bait + 1);
}

/** For the button. A count next to "bait" would read as having that many. */
export function baitLabel(save: Save): string {
  if (isBaitReady(save)) return "Throw bait";
  return `Catch ${BAIT_CATCHES - save.bait} more`;
}

/** Why the bait can't be thrown now, or nothing if it can. */
export function baitProblem(save: Save, game: Game): string | undefined {
  if (!isBaitReady(save)) {
    const left = BAIT_CATCHES - save.bait;
    return `${left} more ${left === 1 ? "catch" : "catches"} for bait`;
  }
  if (game.phase.name !== "idle") return "Not while the line is out";
  if (game.hasSpecial) return "Something special is already here";
}

/** Uses up the bait, and says whether it was thrown. */
export function throwBait(save: Save, game: Game): boolean {
  if (baitProblem(save, game) || !game.bait()) return false;
  save.bait = 0;
  return true;
}
