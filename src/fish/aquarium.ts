import { BONUS_SPECIES, SPECIES, VARIANTS } from "./species.ts";
import type { Species, Variant } from "./species.ts";
import type { Save, SpeciesRecord } from "./save.ts";

/** More than this and the fish hide each other on a phone. */
export const AQUARIUM_LIMIT = 12;

/** One fish that the visitor put in the aquarium. */
export interface Resident {
  id: string;
  variant?: Variant;
}

/** A species in one variant, or in its normal colors. */
export interface CaughtLook {
  species: Species;
  variant?: Variant;
  /** How many were caught, which is also how many can be in the aquarium. */
  caught: number;
}

type Records = Record<string, SpeciesRecord>;

/** Everything the visitor can choose from. A golden fish isn't a normal one. */
export function caughtLooks(records: Records): CaughtLook[] {
  return [...SPECIES, BONUS_SPECIES].flatMap((species) => {
    const record = records[species.id];
    if (!record) return [];
    const variants = VARIANTS.map((variant) => ({
      species,
      variant,
      caught: record[variant] ?? 0,
    }));
    const special = variants.reduce((sum, { caught }) => sum + caught, 0);
    return [{ species, caught: record.count - special }, ...variants].filter(
      ({ caught }) => caught > 0,
    );
  });
}

export function sameLook(a: Resident, b: Resident): boolean {
  return a.id === b.id && a.variant === b.variant;
}

export function countOf(residents: Resident[], look: Resident): number {
  return residents.filter((resident) => sameLook(resident, look)).length;
}

function hasRoomFor(
  residents: Resident[],
  records: Records,
  look: Resident,
): boolean {
  const caught = caughtLooks(records).find(({ species, variant }) =>
    sameLook({ id: species.id, variant }, look),
  );
  return (
    residents.length < AQUARIUM_LIMIT &&
    countOf(residents, look) < (caught?.caught ?? 0)
  );
}

export function canAdd({ aquarium, records }: Save, look: Resident): boolean {
  return hasRoomFor(aquarium, records, look);
}

/** Does nothing when the aquarium is full, or no more of these were caught. */
export function addResident(save: Save, { id, variant }: Resident) {
  if (!canAdd(save, { id, variant })) return;
  save.aquarium.push(variant ? { id, variant } : { id });
}

/** Takes out the one that was added last. */
export function removeResident({ aquarium }: Save, look: Resident) {
  const last = aquarium.map((one) => sameLook(one, look)).lastIndexOf(true);
  if (last >= 0) aquarium.splice(last, 1);
}

/**
 * Whether every species is in the aquarium in gold, which unlocks the
 * treasure. The bonus species isn't needed.
 */
export function hasEveryGolden({ aquarium }: Save): boolean {
  return SPECIES.every(
    ({ id }) => countOf(aquarium, { id, variant: "golden" }) > 0,
  );
}

/** Only while it is both unlocked and turned on. */
export function showsTreasure(save: Save): boolean {
  return save.treasure && hasEveryGolden(save);
}

/** Keeps the fish that make sense, and only as many as were caught. */
export function parseResidents(stored: unknown, records: Records): Resident[] {
  const residents: Resident[] = [];
  if (!Array.isArray(stored)) return residents;
  for (const one of stored) {
    const id = one?.id;
    const variant = VARIANTS.find((known) => known === one?.variant);
    if (one?.variant !== undefined && !variant) continue;
    if (!hasRoomFor(residents, records, { id, variant })) continue;
    residents.push(variant ? { id, variant } : { id });
  }
  return residents;
}
