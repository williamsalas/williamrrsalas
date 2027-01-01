import type { Rng } from "./random.ts";
import type { Sculpt, Vec3 } from "./sculpt.ts";

/** Something to bump into, or to stand on if its top is low enough. */
export type Solid = { x: number; z: number; top: number } & (
  | { radius: number }
  | { width: number; depth: number; turn: number }
);

export interface Look {
  /** The main color, for props that come in several. */
  color?: number;
  accent?: number;
}

/** A part that turns, such as the sails of a windmill. It faces the front. */
export interface Spin {
  at: Vec3;
  /** In turns per minute. */
  speed: number;
  draw(s: Sculpt, rng: Rng, look: Look): void;
}

export interface Prop {
  draw(s: Sculpt, rng: Rng, look: Look): void;
  spin?: Spin;
  solids?: Solid[];
  /** Left out of the small tiles on the board, where nobody can see it. */
  tiny?: boolean;
}

export const round = (radius: number, top: number, x = 0, z = 0): Solid => ({
  x,
  z,
  radius,
  top,
});
export const block = (
  width: number,
  depth: number,
  top: number,
  x = 0,
  z = 0,
): Solid => ({ x, z, width, depth, top, turn: 0 });

export const pick = <T>(rng: Rng, list: readonly T[]): T =>
  list[Math.floor(rng() * list.length)];
export const between = (rng: Rng, low: number, high: number) =>
  low + rng() * (high - low);

export const WOOD = 0x8a6244;
export const DARK_WOOD = 0x5f4432;
export const STONE = 0x9b978d;

/** Blobs of leaves around a center. */
export function crown(
  s: Sculpt,
  rng: Rng,
  colors: readonly number[],
  y: number,
  radius: number,
  blobs: number,
) {
  s.add("ball", colors[0], [0, y, 0], [radius * 2, radius * 1.6, radius * 2]);
  for (let i = 0; i < blobs; i++) {
    const turn = (i / blobs) * Math.PI * 2 + rng();
    const size = radius * between(rng, 0.9, 1.35);
    s.add(
      "ball",
      pick(rng, colors),
      [
        Math.cos(turn) * radius * 0.72,
        y + between(rng, -0.35, 0.3) * radius,
        Math.sin(turn) * radius * 0.72,
      ],
      [size, size * 0.8, size],
      [rng(), rng() * 6, 0],
    );
  }
}

export function window_(s: Sculpt, at: Vec3, turn: number, trim: number) {
  s.within(at, [0, turn, 0], [1, 1, 1], () => {
    s.add("box", trim, [0, 0, 0], [0.86, 0.96, 0.1]);
    s.add("box", 0x34495a, [0, 0.1, 0.03], [0.64, 0.74, 0.1]);
    s.add("box", trim, [0, 0.1, 0.05], [0.07, 0.74, 0.1]);
    s.add("box", trim, [0, 0.44, 0.05], [0.64, 0.07, 0.1]);
  });
}

/** A flat-roofed house, for dry places. */
export function cube(
  s: Sculpt,
  wall: number,
  accent: number,
  size: Vec3,
  at: Vec3 = [0, 0, 0],
) {
  const [w, h, d] = size;
  s.at(at, 0, 1, () => {
    s.add("box", wall, [0, -1, 0], [w, h + 1, d]);
    s.add("box", wall, [0, h, d / 2 - 0.12], [w, 0.28, 0.24]);
    s.add("box", wall, [0, h, -d / 2 + 0.12], [w, 0.28, 0.24]);
    s.add("box", wall, [w / 2 - 0.12, h, 0], [0.24, 0.28, d - 0.4]);
    s.add("box", wall, [-w / 2 + 0.12, h, 0], [0.24, 0.28, d - 0.4]);
    s.add("box", accent, [-w * 0.18, 0, d / 2], [0.95, 1.85, 0.12]);
    s.add("box", accent, [w * 0.26, 0.95, d / 2], [0.72, 0.8, 0.12]);
    s.add("box", 0x3a4a52, [w * 0.26, 1.03, d / 2 + 0.03], [0.5, 0.62, 0.1]);
    for (const side of [-1, 1]) {
      s.add("box", accent, [(side * w) / 2, 0.95, 0], [0.12, 0.8, 0.72]);
      s.add(
        "box",
        0x3a4a52,
        [side * (w / 2 + 0.03), 1.03, 0],
        [0.1, 0.62, 0.5],
      );
    }
    s.add("box", accent, [0, 0.95, -d / 2], [0.72, 0.8, 0.12]);
  });
}

/** Lays a tube or a ring on its side, so that it points to the front. */
export const TUBE_TURN: Vec3 = [Math.PI / 2, 0, 0];

/** A roof with its ridge from left to right, and its eaves sticking out. */
export function roof(
  s: Sculpt,
  hex: number,
  at: Vec3,
  [width, height, depth]: Vec3,
  wall?: number,
) {
  const slope = Math.atan2(height, depth / 2);
  const long = Math.hypot(height, depth / 2) + 0.35;
  s.at(at, 0, 1, () => {
    if (wall !== undefined) {
      s.add(
        "gable",
        wall,
        [0, 0, 0],
        [depth, height, width],
        [0, Math.PI / 2, 0],
      );
    }
    for (const side of [-1, 1]) {
      s.add(
        "box",
        hex,
        [
          0,
          height - (long / 2) * Math.sin(slope) + 0.02,
          side * (long / 2) * Math.cos(slope),
        ],
        [width + 0.5, 0.16, long],
        [side * slope, 0, 0],
      );
    }
  });
}

/** Steps or a bridge: the height of the floor at even distances along z. */
export function steps(
  width: number,
  length: number,
  tops: readonly number[],
): Solid[] {
  const run = length / tops.length;
  return tops.map((top, i) =>
    block(width, run + 0.02, top, 0, -length / 2 + run * (i + 0.5)),
  );
}

/** The floor of a bridge with an arch, from `low` at both ends to `high`. */
export function arch(low: number, high: number, count: number): number[] {
  return Array.from(
    { length: count },
    (_, i) => low + (high - low) * Math.sin(((i + 0.5) / count) * Math.PI),
  );
}
