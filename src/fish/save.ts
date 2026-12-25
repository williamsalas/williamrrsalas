import { ACHIEVEMENTS, updateAchievements } from "./achievements.ts";
import type { AchievementId } from "./achievements.ts";
import { parseResidents } from "./aquarium.ts";
import type { Resident } from "./aquarium.ts";
import { BAIT_CATCHES } from "./bait.ts";
import { BONUS_SPECIES, SPECIES, VARIANTS } from "./species.ts";
import type { Variant } from "./species.ts";
import { rollWeight } from "./game.ts";
import type { Catch, Rng } from "./game.ts";

const SAVE_KEY = "gone-fishing";

/** Also counts each variant, once there is one to count. */
export interface SpeciesRecord extends Partial<Record<Variant, number>> {
  /** Every catch, with the variants. */
  count: number;
  /** Heaviest catch, in pounds. */
  best: number;
}

export type Records = Record<string, SpeciesRecord>;

export interface Save {
  records: Records;
  /** Time spent playing, not counting open menus or a hidden tab. */
  seconds: number;
  /** Totals at the moment of completion, or null until then. */
  completed: { seconds: number; catches: number } | null;
  /** The fish that the visitor put in the aquarium, in that order. */
  aquarium: Resident[];
  /** Whether they want treasure in there, for when it is unlocked. */
  treasure: boolean;
  /** Everything earned so far. An achievement is never taken away. */
  achievements: AchievementId[];
  /** Whether they want the shiny boat, for when it is unlocked. */
  shinyBoat: boolean;
  /** Catches since the last bait, up to what one throw costs. */
  bait: number;
}

export function emptySave(): Save {
  return {
    records: {},
    seconds: 0,
    completed: null,
    aquarium: [],
    treasure: false,
    achievements: [],
    shinyBoat: true,
    bait: 0,
  };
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
      for (const variant of VARIANTS) {
        const caught = record[variant];
        if (isAmount(caught) && caught > 0) save.records[id][variant] = caught;
      }
    }
  }
  if (isAmount(data?.seconds)) save.seconds = data.seconds;
  const { seconds, catches } = data?.completed ?? {};
  if (isAmount(seconds) && isAmount(catches)) {
    save.completed = { seconds, catches };
  }
  save.aquarium = parseResidents(data?.aquarium, save.records);
  save.treasure = data?.treasure === true;
  save.shinyBoat = data?.shinyBoat !== false;
  if (isAmount(data?.bait)) {
    save.bait = Math.min(BAIT_CATCHES, Math.floor(data.bait));
  }
  const stored = data?.achievements;
  if (Array.isArray(stored)) {
    save.achievements = ACHIEVEMENTS.map(({ id }) => id).filter((id) =>
      stored.includes(id),
    );
  }
  // Older saves don't have what was already earned
  updateAchievements(save);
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

/** Whether the compendium has this look of a species, which every catch adds. */
export function isRegistered(
  records: Records,
  speciesId: string,
  variant?: Variant,
): boolean {
  const record = records[speciesId];
  return variant ? !!record?.[variant] : !!record;
}

/** Records a catch, and says what was special about it. */
export function addCatch(
  save: Save,
  { species, variant, weight }: Catch,
): {
  isNew: boolean;
  /** Whether it is the first of its variant, which earns a sticker. */
  isNewVariant: boolean;
  isRecord: boolean;
  justCompleted: boolean;
  /** Whether every species has now been caught in this variant. */
  justCompletedVariant: boolean;
} {
  const previous = save.records[species.id];
  save.records[species.id] = {
    ...previous,
    count: (previous?.count ?? 0) + 1,
    best: Math.max(previous?.best ?? 0, weight),
  };
  if (variant) {
    save.records[species.id][variant] = (previous?.[variant] ?? 0) + 1;
  }
  const isNewVariant = !!variant && !previous?.[variant];
  const justCompleted = !save.completed && caughtCount(save) === SPECIES.length;
  if (justCompleted) {
    save.completed = { seconds: save.seconds, catches: totalCatches(save) };
  }
  updateAchievements(save);
  return {
    isNew: !previous,
    isNewVariant,
    isRecord: !!previous && weight > previous.best,
    justCompleted,
    // The bonus species isn't needed, so it can't be the last one either
    justCompletedVariant:
      isNewVariant &&
      species !== BONUS_SPECIES &&
      SPECIES.every(({ id }) => save.records[id]?.[variant]),
  };
}

/** One catch of every missing species, even the bonus one. */
export function fillCompendium(save: Save, rng: Rng = Math.random) {
  for (const species of [...SPECIES, BONUS_SPECIES]) {
    if (save.records[species.id]) continue;
    addCatch(save, { species, weight: rollWeight(species, rng) });
  }
  save.completed ??= { seconds: save.seconds, catches: totalCatches(save) };
}

/** One in this variant of every species that has none yet. */
export function fillVariant(
  save: Save,
  variant: Variant,
  rng: Rng = Math.random,
) {
  for (const species of [...SPECIES, BONUS_SPECIES]) {
    if (save.records[species.id]?.[variant]) continue;
    const weight = rollWeight(species, rng);
    addCatch(save, { species, variant, weight });
  }
}

/**
 * The cheat: first the normal fish, and one more variant each time after that.
 * Says which variant it was, if any.
 */
export function fillNext(save: Save, rng?: Rng): Variant | undefined {
  const all = [...SPECIES, BONUS_SPECIES].map(({ id }) => save.records[id]);
  if (!all.every(Boolean)) {
    fillCompendium(save, rng);
    return undefined;
  }
  const variant =
    VARIANTS.find((one) => all.some((record) => !record[one])) ??
    VARIANTS[VARIANTS.length - 1];
  fillVariant(save, variant, rng);
  return variant;
}

export function formatDuration(seconds: number): string {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  return `${minutes}m ${String(whole % 60).padStart(2, "0")}s`;
}
