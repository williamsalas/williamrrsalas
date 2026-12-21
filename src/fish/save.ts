import { BONUS_SPECIES, SPECIES } from "./species.ts";
import { rollWeight } from "./game.ts";
import type { Catch, Rng } from "./game.ts";

const SAVE_KEY = "gone-fishing";

export interface SpeciesRecord {
  count: number;
  /** Heaviest catch, in pounds. */
  best: number;
}

export interface Save {
  records: Record<string, SpeciesRecord>;
  /** Time spent playing, not counting open menus or a hidden tab. */
  seconds: number;
  /** Totals at the moment of completion, or null until then. */
  completed: { seconds: number; catches: number } | null;
}

export function emptySave(): Save {
  return { records: {}, seconds: 0, completed: null };
}

function isAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/** Keeps whatever is valid, so one bad value doesn't cost the whole save. */
export function parseSave(raw: string | null): Save {
  const save = emptySave();
  if (!raw) return save;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return save;
  }
  for (const { id } of [...SPECIES, BONUS_SPECIES]) {
    const record = data?.records?.[id];
    if (isAmount(record?.count) && record.count > 0 && isAmount(record?.best)) {
      save.records[id] = { count: record.count, best: record.best };
    }
  }
  if (isAmount(data?.seconds)) save.seconds = data.seconds;
  const { seconds, catches } = data?.completed ?? {};
  if (isAmount(seconds) && isAmount(catches)) {
    save.completed = { seconds, catches };
  }
  return save;
}

export function loadSave(): Save {
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return emptySave();
  }
}

/** Progress is lost on reload if storage is blocked, but the game still works. */
export function storeSave(save: Save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Nothing useful to do
  }
}

/** How many species count towards completion, so without the bonus species. */
export function caughtCount(save: Save): number {
  return SPECIES.filter(({ id }) => save.records[id]).length;
}

export function totalCatches(save: Save): number {
  return Object.values(save.records).reduce((sum, r) => sum + r.count, 0);
}

/** Records a catch, and says what was special about it. */
export function addCatch(
  save: Save,
  { species, weight }: Catch,
): { isNew: boolean; isRecord: boolean; justCompleted: boolean } {
  const previous = save.records[species.id];
  save.records[species.id] = {
    count: (previous?.count ?? 0) + 1,
    best: Math.max(previous?.best ?? 0, weight),
  };
  const justCompleted = !save.completed && caughtCount(save) === SPECIES.length;
  if (justCompleted) {
    save.completed = { seconds: save.seconds, catches: totalCatches(save) };
  }
  return {
    isNew: !previous,
    isRecord: !!previous && weight > previous.best,
    justCompleted,
  };
}

/** The cheat: one catch of every missing species, even the bonus one. */
export function fillCompendium(save: Save, rng: Rng = Math.random) {
  for (const species of [...SPECIES, BONUS_SPECIES]) {
    if (save.records[species.id]) continue;
    addCatch(save, { species, weight: rollWeight(species, rng) });
  }
  save.completed ??= { seconds: save.seconds, catches: totalCatches(save) };
}

export function formatDuration(seconds: number): string {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  return `${minutes}m ${String(whole % 60).padStart(2, "0")}s`;
}
