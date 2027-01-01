import type { LandSpec } from "../land.ts";
import type { PropKind } from "../props.ts";
import type { Mood, Placed } from "../world.ts";

/** A clear day, for worlds to change a little. */
export const DAY: Mood = {
  zenith: 0x4d9bd6,
  horizon: 0xe3f1f5,
  sun: 0xfff0d2,
  sunStrength: 2.8,
  sunFrom: [225, 42],
  sky: 0xdceaff,
  ground: 0x9c8f70,
  glow: 1.35,
  fog: [60, 220],
  clouds: 8,
};

/** Meadows, for everywhere with enough rain. */
export const GREEN: LandSpec["colors"] = {
  low: 0x86b457,
  high: 0x6ea14c,
  steep: 0x7f8f5c,
  shore: 0xc9bd93,
  path: 0xd8c49a,
  far: 0x6a9455,
  shallow: 0x74b3bf,
  deep: 0x35708f,
};

/** The same part a few times in a row, such as houses along a street. */
export function row(
  kind: PropKind,
  from: readonly [x: number, z: number],
  step: readonly [x: number, z: number],
  looks: readonly Partial<Placed>[],
): Placed[] {
  return looks.map((look, i) => ({
    kind,
    at: [from[0] + step[0] * i, from[1] + step[1] * i],
    ...look,
  }));
}

/** `count` times the same look, for `row`. */
export const times = (
  count: number,
  look: Partial<Placed> = {},
): Partial<Placed>[] => Array.from({ length: count }, () => look);
