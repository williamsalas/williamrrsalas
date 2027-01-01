import { regionById } from "./regions.ts";

const SAVE_KEY = "tiny-atlas";

export const MASCOTS = ["bear", "cat", "collie"] as const;
export type MascotId = (typeof MASCOTS)[number];

export interface Pick {
  id: string;
  /** What Ancestry says, or null if the visitor left it out. */
  percent: number | null;
}

export interface Save {
  picks: Pick[];
  mascot: MascotId;
  sound: boolean;
}

export function emptySave(): Save {
  return { picks: [], mascot: "bear", sound: false };
}

/** Reads "13", "13%" and "0.5". Anything else counts as left out. */
export function parsePercent(text: string): number | null {
  const match = /^\s*(\d{1,3}(?:[.,]\d+)?)\s*%?\s*$/.exec(text);
  if (!match) return null;
  const value = Number(match[1].replace(",", "."));
  return value > 0 && value <= 100 ? value : null;
}

/** Keeps every valid part of a save, because it can hold anything. */
export function parseSave(text: string | null): Save {
  const save = emptySave();
  let data: unknown;
  try {
    data = JSON.parse(text ?? "null");
  } catch {
    return save;
  }
  if (typeof data !== "object" || data === null) return save;
  const { picks, mascot, sound } = data as Record<string, unknown>;
  if (Array.isArray(picks)) {
    const seen = new Set<string>();
    for (const pick of picks as unknown[]) {
      if (typeof pick !== "object" || pick === null) continue;
      const { id, percent } = pick as Record<string, unknown>;
      if (typeof id !== "string" || seen.has(id) || !regionById(id)) continue;
      seen.add(id);
      const valid =
        typeof percent === "number" && percent > 0 && percent <= 100;
      save.picks.push({ id, percent: valid ? percent : null });
    }
  }
  const known = MASCOTS.find((name) => name === mascot);
  if (known) save.mascot = known;
  save.sound = sound === true;
  return save;
}

export function loadSave(): Save {
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    // Some browsers block storage. The atlas works without it.
    return emptySave();
  }
}

export function storeSave(save: Save): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Same here: the board then only lasts for this visit
  }
}
