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

export interface Prop {
  draw(s: Sculpt, rng: Rng, look: Look): void;
  solids?: Solid[];
  /** Left out of the small tiles on the board, where nobody can see it. */
  tiny?: boolean;
}

const round = (radius: number, top: number, x = 0, z = 0): Solid => ({
  x,
  z,
  radius,
  top,
});
const block = (
  width: number,
  depth: number,
  top: number,
  x = 0,
  z = 0,
): Solid => ({ x, z, width, depth, top, turn: 0 });

const pick = <T>(rng: Rng, list: readonly T[]): T =>
  list[Math.floor(rng() * list.length)];
const between = (rng: Rng, low: number, high: number) =>
  low + rng() * (high - low);

const WOOD = 0x8a6244;
const DARK_WOOD = 0x5f4432;
const STONE = 0x9b978d;

/** Blobs of leaves around a center. */
function crown(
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

function window_(s: Sculpt, at: Vec3, turn: number, trim: number) {
  s.within(at, [0, turn, 0], [1, 1, 1], () => {
    s.add("box", trim, [0, 0, 0], [0.86, 0.96, 0.1]);
    s.add("box", 0x34495a, [0, 0.1, 0.03], [0.64, 0.74, 0.1]);
    s.add("box", trim, [0, 0.1, 0.05], [0.07, 0.74, 0.1]);
    s.add("box", trim, [0, 0.44, 0.05], [0.64, 0.07, 0.1]);
  });
}

/** A flat-roofed house, for dry places. */
function cube(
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

/** A stepped pyramid of earth and stone, with its stairs at the front. */
const TIERS = [
  { width: 13, depth: 10.5, top: 0.9 },
  { width: 10.4, depth: 7.9, top: 1.8 },
  { width: 7.8, depth: 5.3, top: 2.7 },
];
const STAIR = { width: 3.6, step: 0.3, run: 0.44 };
const STAIRS = Array.from({ length: 9 }, (_, i) => ({
  top: STAIR.step * (i + 1),
  z: 2.65 + (9 - i - 0.5) * STAIR.run,
}));

const TUBE_TURN: Vec3 = [Math.PI / 2, 0, 0];

export const PROPS = {
  // Trees
  spruce: {
    draw(s, rng) {
      const tall = between(rng, 0.85, 1.2);
      const green = pick(rng, [0x2f5d43, 0x376a4a, 0x2a5340]);
      s.add("trunk", DARK_WOOD, [0, -0.3, 0], [0.42, 1.5, 0.42]);
      [0, 1, 2, 3].forEach((i) =>
        s.add(
          "cone",
          green,
          [0, (0.75 + i * 1.05) * tall, 0],
          [2.7 - i * 0.58, 1.9 * tall, 2.7 - i * 0.58],
          [0, rng() * 3, 0],
        ),
      );
    },
    solids: [round(0.45, 5)],
  },
  pine: {
    draw(s, rng) {
      const tall = between(rng, 3, 4.2);
      s.add("trunk", 0xa0623f, [0, -0.3, 0], [0.42, tall + 0.6, 0.42]);
      s.at([0, tall, 0], 0, 1, () =>
        crown(s, rng, [0x47734a, 0x3d6844, 0x557f50], 0.4, 1.05, 4),
      );
    },
    solids: [round(0.4, 4)],
  },
  birch: {
    draw(s, rng) {
      const tall = between(rng, 2.3, 3.2);
      s.add("trunk", 0xf0ece2, [0, -0.3, 0], [0.3, tall + 0.9, 0.3]);
      for (let i = 0; i < 4; i++) {
        s.add(
          "box",
          0x3b3b3b,
          [0, 0.4 + i * 0.55 + rng() * 0.2, 0.1],
          [0.17, 0.07, 0.07],
          [0, rng() * 6, 0],
        );
      }
      s.at([0, tall, 0], 0, 1, () =>
        crown(s, rng, [0x9cc25b, 0x8ab552, 0xaccd6d], 0.6, 0.95, 4),
      );
    },
    solids: [round(0.35, 4)],
  },
  oak: {
    draw(s, rng) {
      s.add("trunk", WOOD, [0, -0.3, 0], [0.6, 2, 0.6]);
      crown(s, rng, [0x5f9447, 0x6da251, 0x54873f], 2.5, 1.35, 5);
    },
    solids: [round(0.5, 4)],
  },
  olive: {
    draw(s, rng) {
      s.add("trunk", 0x7d6a55, [0, -0.2, 0], [0.55, 1.5, 0.55], [0.1, 0, 0.15]);
      crown(s, rng, [0x8a9a6b, 0x7c8f62, 0x99a87a], 1.75, 0.95, 4);
    },
    solids: [round(0.45, 3)],
  },
  cypress: {
    draw(s, rng) {
      const tall = between(rng, 3.6, 5);
      s.add("trunk", DARK_WOOD, [0, -0.3, 0], [0.3, 1, 0.3]);
      s.add("ball", 0x35603f, [0, tall / 2 + 0.3, 0], [1.1, tall, 1.1]);
    },
    solids: [round(0.45, 4)],
  },
  acacia: {
    draw(s, rng) {
      s.add("trunk", 0x86664a, [0, -0.3, 0], [0.4, 2.7, 0.4], [0, 0, 0.1]);
      s.add("trunk", 0x86664a, [0, 1.3, 0], [0.24, 1.5, 0.24], [0, 0, -0.7]);
      s.add("ball", 0x86a04b, [-0.2, 2.6, 0], [3.6, 0.8, 3.2]);
      s.add("ball", 0x789344, [1, 2.5, rng() - 0.5], [2, 0.6, 2]);
    },
    solids: [round(0.4, 3)],
  },
  jungle: {
    draw(s, rng) {
      const tall = between(rng, 2.8, 4.2);
      s.add("trunk", 0x77604a, [0, -0.3, 0], [0.6, tall + 0.6, 0.6]);
      s.at([0, tall, 0], 0, 1, () =>
        crown(s, rng, [0x2f7d4b, 0x3b8f55, 0x276c42], 0.4, 1.5, 5),
      );
    },
    solids: [round(0.5, 4)],
  },
  jacaranda: {
    draw(s, rng) {
      s.add("trunk", 0x7b6350, [0, -0.3, 0], [0.42, 2, 0.42]);
      s.add("trunk", 0x7b6350, [0, 1, 0], [0.25, 1.5, 0.25], [0.5, 1, 0.3]);
      crown(s, rng, [0x9a7fd1, 0x8b6fc4, 0xae95dd], 2.55, 1.25, 5);
      for (let i = 0; i < 9; i++) {
        s.add(
          "rock",
          0xa58cd8,
          [between(rng, -1.8, 1.8), 0.04, between(rng, -1.8, 1.8)],
          [0.16, 0.06, 0.16],
        );
      }
    },
    solids: [round(0.4, 3)],
  },
  palm: {
    draw(s, rng) {
      const tall = between(rng, 3.4, 4.6);
      s.add("trunk", 0x94745a, [0, -0.3, 0], [0.55, tall + 0.3, 0.55]);
      s.add("ball", 0xb88a4a, [0, tall - 0.25, 0], [0.75, 0.7, 0.75]);
      for (let i = 0; i < 11; i++) {
        const turn = (i / 11) * Math.PI * 2 + rng() * 0.3;
        const lift = i % 2 ? 0.45 : 0.05;
        const green = pick(rng, [0x4f8f4a, 0x5d9d52, 0x458243]);
        s.within([0, tall, 0], [0, turn, 0], [1, 1, 1], () => {
          s.add(
            "spike",
            green,
            [0, 0, 0.1],
            [0.5, 1.5, 0.12],
            [1.35 - lift, 0, 0],
          );
          s.add(
            "spike",
            green,
            [0, Math.cos(1.35 - lift) * 1.05 + 0.04, 1.0],
            [0.46, 1.5, 0.1],
            [2.0 - lift, 0, 0],
          );
        });
      }
    },
    solids: [round(0.4, 4)],
  },
  dragonTree: {
    draw(s, rng) {
      // Many trunks that grew together, each forking into the crown
      for (let i = 0; i < 9; i++) {
        const turn = (i / 9) * Math.PI * 2;
        s.add(
          "trunk",
          pick(rng, [0xa89a86, 0x9a8c79, 0xb3a590]),
          [Math.cos(turn) * 0.6, -0.4, Math.sin(turn) * 0.6],
          [0.95, 3.6, 0.95],
          [Math.sin(turn) * 0.1, 0, -Math.cos(turn) * 0.1],
        );
      }
      for (let i = 0; i < 16; i++) {
        const turn = (i / 16) * Math.PI * 2 + rng() * 0.2;
        const lean = i % 2 ? 1 : 0.6;
        const reach = i % 2 ? 2.5 : 1.35;
        const top = i % 2 ? 4.7 : 5.3;
        s.within([0, 2.7, 0], [0, turn, 0], [1, 1, 1], () => {
          s.add(
            "trunk",
            0xa39580,
            [0, 0, 0.5],
            [0.42, 2.8, 0.42],
            [lean, 0, 0],
          );
          s.at([0, top - 2.7, reach + 0.25], 0, 1, () => {
            s.add("ball", 0x4f7f58, [0, 0, 0], [2.1, 0.75, 2.1]);
            for (let j = 0; j < 7; j++) {
              const at = (j / 7) * Math.PI * 2 + rng();
              s.add(
                "spike",
                pick(rng, [0x6b9a6c, 0x5d8d62, 0x7aa878]),
                [Math.cos(at) * 0.55, 0.15, Math.sin(at) * 0.55],
                [0.3, 0.85, 0.12],
                [Math.sin(at) * 0.8, 0, -Math.cos(at) * 0.8],
              );
            }
          });
        });
      }
    },
    solids: [round(1.5, 6)],
  },
  tuleTree: {
    draw(s, rng) {
      // Wider than it is pretty: the real trunk is a wall of buttresses
      s.add("trunk", 0x8b6c50, [0, -0.5, 0], [4.6, 5.4, 3.9]);
      for (let i = 0; i < 15; i++) {
        const turn = (i / 15) * Math.PI * 2;
        s.add(
          "trunk",
          pick(rng, [0x94755a, 0x7f6148, 0xa08266]),
          [Math.cos(turn) * 2.1, -0.5, Math.sin(turn) * 1.8],
          [1.25, between(rng, 4, 5.8), 1.25],
          [-Math.sin(turn) * 0.16, 0, Math.cos(turn) * 0.16],
        );
      }
      const greens = [0x5f8f4e, 0x6b9c57, 0x527f45, 0x78a862];
      for (let i = 0; i < 9; i++) {
        const turn = (i / 9) * Math.PI * 2;
        s.add(
          "trunk",
          0x85674d,
          [Math.cos(turn) * 1.2, 3.8, Math.sin(turn) * 1.1],
          [0.8, 3.6, 0.8],
          [Math.sin(turn) * 0.85, 0, -Math.cos(turn) * 0.85],
        );
        s.add(
          "ball",
          pick(rng, greens),
          [Math.cos(turn) * 4, between(rng, 5.8, 6.8), Math.sin(turn) * 3.7],
          [4.2, 3.1, 4.2],
          [0, rng() * 6, 0],
        );
      }
      for (let i = 0; i < 6; i++) {
        const turn = (i / 6) * Math.PI * 2 + 0.4;
        s.add(
          "ball",
          pick(rng, greens),
          [Math.cos(turn) * 2.1, 8.6, Math.sin(turn) * 2],
          [4, 3.2, 4],
          [0, rng() * 6, 0],
        );
      }
      s.add("ball", greens[3], [0, 10.3, 0], [3.6, 3, 3.6]);
    },
    solids: [round(2.9, 9)],
  },

  // Plants
  bush: {
    draw(s, rng, { color = 0x6b9350 }) {
      s.add("ball", color, [0, 0.25, 0], [1.1, 0.85, 1]);
      s.add("ball", color, [0.4, 0.2, rng() * 0.5], [0.7, 0.6, 0.7]);
    },
  },
  flowers: {
    draw(s, rng, { color = 0xf2c14e, accent = 0xffffff }) {
      for (let i = 0; i < 6; i++) {
        const at: Vec3 = [between(rng, -0.6, 0.6), 0, between(rng, -0.6, 0.6)];
        const tall = between(rng, 0.18, 0.36);
        s.add("spike", 0x6f9c4f, at, [0.06, tall, 0.06]);
        s.add(
          "rock",
          rng() < 0.7 ? color : accent,
          [at[0], tall, at[2]],
          [0.17, 0.13, 0.17],
        );
      }
    },
    tiny: true,
  },
  grass: {
    draw(s, rng, { color = 0x7fa552 }) {
      for (let i = 0; i < 5; i++) {
        s.add(
          "spike",
          color,
          [between(rng, -0.3, 0.3), -0.03, between(rng, -0.3, 0.3)],
          [0.1, between(rng, 0.25, 0.5), 0.05],
          [between(rng, -0.3, 0.3), rng() * 3, between(rng, -0.3, 0.3)],
        );
      }
    },
    tiny: true,
  },
  reeds: {
    draw(s, rng) {
      for (let i = 0; i < 7; i++) {
        const at: Vec3 = [
          between(rng, -0.5, 0.5),
          -0.3,
          between(rng, -0.5, 0.5),
        ];
        const tall = between(rng, 1, 1.6);
        s.add("spike", 0x8ba65a, at, [0.08, tall, 0.08]);
        if (i % 3 === 0) {
          s.add(
            "tube",
            0x7a5336,
            [at[0], tall - 0.55, at[2]],
            [0.11, 0.3, 0.11],
          );
        }
      }
    },
    tiny: true,
  },
  agave: {
    draw(s, rng, { color = 0x7fa79b }) {
      for (let i = 0; i < 13; i++) {
        const turn = i * 2.4;
        const lean = 0.25 + (i / 13) * 0.95;
        s.within([0, 0.1, 0], [0, turn, 0], [1, 1, 1], () =>
          s.add(
            "spike",
            color,
            [0, 0, 0.06],
            [0.24, between(rng, 0.85, 1.1), 0.1],
            [lean, 0, 0],
          ),
        );
      }
    },
    solids: [round(0.45, 0.9)],
  },
  organPipe: {
    draw(s, rng) {
      for (let i = 0; i < 6; i++) {
        const turn = (i / 6) * Math.PI * 2;
        const out = i === 0 ? 0 : 0.5;
        const tall = between(rng, 1.7, 3.2);
        const at: Vec3 = [Math.cos(turn) * out, -0.2, Math.sin(turn) * out];
        s.add("tube", 0x5d8a5c, at, [0.38, tall, 0.38]);
        s.add("ball", 0x6a9866, [at[0], tall - 0.2, at[2]], [0.38, 0.34, 0.38]);
      }
    },
    solids: [round(0.75, 3)],
  },
  pricklyPear: {
    draw(s, rng) {
      for (let i = 0; i < 4; i++) {
        s.within(
          [between(rng, -0.35, 0.35), 0.35, between(rng, -0.3, 0.3)],
          [0, rng() * 3, between(rng, -0.3, 0.3)],
          [1, 1, 1],
          () => {
            s.add("ball", 0x6c9a58, [0, 0, 0], [0.62, 0.85, 0.2]);
            s.add("ball", 0x78a662, [0.18, 0.62, 0], [0.48, 0.62, 0.17]);
            s.add("rock", 0xd1495b, [0.18, 0.98, 0], [0.13, 0.17, 0.13]);
          },
        );
      }
    },
    solids: [round(0.5, 1)],
  },
  vinePit: {
    draw(s, rng) {
      // A half ring of stones on the windy side, and one low vine inside
      for (let layer = 0; layer < 3; layer++) {
        for (let i = 0; i < 11; i++) {
          const turn = Math.PI + ((i + (layer % 2) / 2) / 10.5) * Math.PI;
          s.add(
            "rock",
            pick(rng, [0x4b4145, 0x574b4c, 0x403a3f]),
            [Math.cos(turn) * 1.65, 0.18 + layer * 0.26, Math.sin(turn) * 1.65],
            [0.6, 0.42, 0.5],
            [rng(), rng() * 6, rng()],
          );
        }
      }
      for (let i = 0; i < 5; i++) {
        s.add(
          "ball",
          pick(rng, [0x7fb34a, 0x6fa441, 0x92c25c]),
          [between(rng, -0.6, 0.6), 0.2, between(rng, -0.5, 0.6)],
          [0.85, 0.5, 0.8],
        );
      }
    },
    solids: [-1.2, -0.6, 0, 0.6, 1.2].map((lean) =>
      round(0.42, 0.9, Math.sin(lean) * 1.65, -Math.cos(lean) * 1.65),
    ),
  },

  // Stones
  rock: {
    draw(s, rng, { color = STONE }) {
      s.add(
        "rock",
        color,
        [0, 0.15, 0],
        [between(rng, 0.7, 1.2), between(rng, 0.5, 0.9), 0.9],
        [rng(), rng() * 6, rng()],
      );
    },
    solids: [round(0.45, 0.42)],
  },
  boulder: {
    draw(s, rng, { color = STONE }) {
      s.add("rock", color, [0, 0.5, 0], [2.4, 1.7, 2], [0.3, rng() * 6, 0.2]);
      s.add("rock", color, [1, 0.2, 0.5], [1.1, 0.8, 1], [rng(), rng(), 0]);
    },
    solids: [round(1.05, 1.15)],
  },
  runestone: {
    draw(s) {
      s.add("box", 0x8d8f92, [0, -0.4, 0], [1.5, 2.3, 0.42]);
      s.add("gable", 0x8d8f92, [0, 1.9, 0], [1.5, 0.75, 0.42]);
      s.add("ring", 0xb5443a, [0, 1.35, 0.2], [0.95, 0.35, 1.2], TUBE_TURN);
      // The snake that carries the runes along its body
      const red = 0xb5443a;
      for (let i = 0; i < 26; i++) {
        const turn = (i / 26) * Math.PI * 1.8 - 0.3;
        s.add(
          "box",
          red,
          [Math.sin(turn) * 0.56, 1.05 - Math.cos(turn) * 0.85, 0.2],
          [0.05, 0.16, 0.05],
          [0, 0, -turn],
        );
      }
      s.add("box", red, [0, 0.85, 0.2], [0.09, 0.95, 0.05]);
      s.add("box", red, [0, 1.35, 0.2], [0.5, 0.09, 0.05]);
      s.add("rock", STONE, [0.9, 0, 0.2], [0.7, 0.5, 0.6]);
      s.add("rock", STONE, [-0.9, 0, 0.1], [0.6, 0.4, 0.6]);
    },
    solids: [block(1.6, 0.6, 2.6)],
  },
  platform: {
    draw(s, rng) {
      for (const [i, { width, depth, top }] of TIERS.entries()) {
        const from = i === 0 ? -1.5 : TIERS[i - 1].top;
        const color = [0xb8a078, 0xc2ab83, 0xccb68e][i];
        s.add("box", color, [0, from, 0], [width, top - from - 0.22, depth]);
        s.add(
          "box",
          0xd6c29b,
          [0, top - 0.24, 0],
          [width + 0.2, 0.24, depth + 0.2],
        );
      }
      for (const { top, z } of STAIRS) {
        s.add(
          "box",
          0xd9c8a5,
          [0, -1, z],
          [STAIR.width, top + 1, STAIR.run + 0.02],
        );
      }
      const side = STAIR.width / 2 + 0.3;
      for (const x of [-side, side]) {
        STAIRS.forEach(({ top, z }) =>
          s.add(
            "box",
            0xb8a078,
            [x, -1, z],
            [0.6, top + 1.18, STAIR.run + 0.02],
          ),
        );
      }
      // What is left of the walls and columns on top
      for (const x of [-2.6, -1.1, 1.1, 2.6]) {
        s.add(
          "tube",
          0xc4af88,
          [x, 2.7, -0.4],
          [0.62, between(rng, 0.5, 1.2), 0.62],
        );
      }
      s.add("box", 0xbda780, [0, 2.7, -1.9], [5.6, 0.75, 0.6]);
      for (let i = 0; i < 12; i++) {
        s.add(
          "spike",
          0x93a35c,
          [between(rng, -6, 6), 0.88, between(rng, -5, -4.2)],
          [0.1, 0.4, 0.1],
        );
      }
    },
    solids: [
      ...TIERS.map(({ width, depth, top }) => block(width, depth, top)),
      ...STAIRS.map(({ top, z }) => block(STAIR.width, STAIR.run, top, 0, z)),
      block(5.6, 0.6, 3.45, 0, -1.9),
      ...[-2.6, -1.1, 1.1, 2.6].map((x) => round(0.33, 3.5, x, -0.4)),
    ],
  },

  // Buildings
  adobe: {
    draw(s, _rng, { color = 0xe0a458, accent = 0x3b7d8c }) {
      cube(s, color, accent, [4.4, 2.6, 3.6]);
      for (const x of [-1.5, -0.5, 0.5, 1.5]) {
        s.add("tube", DARK_WOOD, [x, 2.2, 1.7], [0.16, 0.5, 0.16], TUBE_TURN);
      }
      s.add("trunk", 0xb5583a, [1.9, 0, 2.15], [0.5, 0.45, 0.5]);
      s.add("ball", 0x6f9c4f, [1.9, 0.65, 2.15], [0.55, 0.5, 0.55]);
    },
    solids: [block(4.5, 3.8, 2.9)],
  },
  whiteHouse: {
    draw(s, _rng, { accent = 0x3f7f5f }) {
      cube(s, 0xfaf6ec, accent, [4, 2.5, 3.6]);
      cube(s, 0xf4eee0, accent, [2.6, 2, 2.6], [3, 0, -0.3]);
      cube(s, 0xfaf6ec, accent, [2.4, 1.9, 2.4], [-0.5, 2.5, -0.5]);
      // The onion-shaped chimneys of Lanzarote
      s.add("box", 0xfaf6ec, [3.3, 2, -0.8], [0.4, 0.8, 0.4]);
      s.add("ball", 0xfaf6ec, [3.3, 2.95, -0.8], [0.62, 0.55, 0.62]);
      s.add("cone", 0xfaf6ec, [3.3, 3.1, -0.8], [0.35, 0.45, 0.35]);
    },
    solids: [block(4.1, 3.8, 4.4), block(2.7, 2.8, 2.2, 3, -0.3)],
  },
  cottage: {
    draw(s, _rng, { color = 0x9b2f24 }) {
      const white = 0xf5f0e4;
      s.add("box", STONE, [0, -1, 0], [5.3, 1.25, 4.1]);
      s.add("box", color, [0, 0.25, 0], [5.1, 2.4, 3.9]);
      for (const x of [-2.55, 2.55]) {
        for (const z of [-1.95, 1.95]) {
          s.add("box", white, [x, 0.25, z], [0.22, 2.4, 0.22]);
        }
      }
      s.within([0, 2.65, 0], [0, Math.PI / 2, 0], [1, 1, 1], () => {
        s.add("gable", color, [0, 0, 0], [3.9, 1.7, 5.05]);
        for (const side of [-1, 1]) {
          s.add(
            "box",
            0x4e4a4c,
            [side * 1.12, 0.78, 0],
            [2.85, 0.14, 5.7],
            [0, 0, -side * 0.717],
          );
          s.add(
            "box",
            white,
            [side * 1.1, 0.72, 2.84],
            [2.8, 0.2, 0.1],
            [0, 0, -side * 0.717],
          );
          s.add(
            "box",
            white,
            [side * 1.1, 0.72, -2.84],
            [2.8, 0.2, 0.1],
            [0, 0, -side * 0.717],
          );
        }
      });
      s.add("box", 0x8a4a3c, [1.2, 3.5, -0.3], [0.6, 1.5, 0.6]);
      s.add("box", white, [0, 0.25, 1.95], [1.15, 2, 0.1]);
      s.add("box", 0x3f6b5c, [0, 0.25, 1.99], [0.9, 1.85, 0.1]);
      s.add("box", STONE, [0, -0.6, 2.35], [1.5, 0.78, 0.8]);
      window_(s, [-1.6, 0.95, 1.96], 0, white);
      window_(s, [1.6, 0.95, 1.96], 0, white);
      window_(s, [2.56, 0.95, 0], Math.PI / 2, white);
      window_(s, [-2.56, 0.95, 0], -Math.PI / 2, white);
      window_(s, [2.56, 2.75, 0], Math.PI / 2, white);
      window_(s, [-2.56, 2.75, 0], -Math.PI / 2, white);
      window_(s, [0, 0.95, -1.96], Math.PI, white);
    },
    solids: [block(5.3, 4.1, 4.4), block(1.5, 0.8, 0.18, 0, 2.35)],
  },
  barn: {
    draw(s, _rng, { color = 0x8c2c22 }) {
      s.add("box", STONE, [0, -1, 0], [4.1, 1.2, 3.3]);
      s.add("box", color, [0, 0.2, 0], [4, 2, 3.2]);
      s.within([0, 2.2, 0], [0, Math.PI / 2, 0], [1, 1, 1], () => {
        s.add("gable", color, [0, 0, 0], [3.2, 1.3, 3.95]);
        for (const side of [-1, 1]) {
          s.add(
            "box",
            0x5b5552,
            [side * 0.92, 0.58, 0],
            [2.3, 0.13, 4.4],
            [0, 0, -side * 0.68],
          );
        }
      });
      s.add("box", 0x3c2a24, [0, 0.2, 1.6], [1.7, 1.7, 0.08]);
      s.add("box", 0xf5f0e4, [0, 0.98, 1.64], [1.75, 0.12, 0.08], [0, 0, 0.75]);
      s.add(
        "box",
        0xf5f0e4,
        [0, 0.98, 1.64],
        [1.75, 0.12, 0.08],
        [0, 0, -0.75],
      );
    },
    solids: [block(4.1, 3.3, 3.6)],
  },
  chapel: {
    draw(s, _rng, { color = 0xf3e6cf, accent = 0xb8452f }) {
      s.add("box", color, [0, -1, -1.6], [3.6, 4.2, 5.2]);
      s.add("ball", accent, [0, 3.5, -2.2], [2.5, 2.1, 2.5]);
      s.add("box", color, [0, -1, 1.15], [4.4, 5, 0.6]);
      s.add("gable", accent, [0, 4, 1.15], [2.6, 0.8, 0.6]);
      for (const x of [-2.1, 2.1]) {
        s.add("box", color, [x, -1, 1.1], [1.3, 5.9, 1.3]);
        s.add("box", accent, [x, 3.7, 1.1], [1.42, 0.16, 1.42]);
        s.add("box", 0x4a3b35, [x, 4, 1.72], [0.5, 0.65, 0.08]);
        s.add("ball", accent, [x, 5, 1.1], [1.15, 1.1, 1.15]);
      }
      s.add("box", accent, [0, 0, 1.45], [1.4, 2.25, 0.1]);
      s.add("box", DARK_WOOD, [0, 0, 1.48], [1.1, 2.05, 0.1]);
      s.add("ball", accent, [0, 3.15, 1.43], [0.8, 0.8, 0.16]);
      s.add("ball", 0x34495a, [0, 3.15, 1.47], [0.58, 0.58, 0.16]);
    },
    solids: [block(5.5, 1.3, 6, 0, 1.1), block(3.6, 5.2, 4, 0, -1.6)],
  },
  hut: {
    draw(s, _rng, { color = 0xc9a77c, accent = 0xa98b52 }) {
      s.add("tube", color, [0, -0.5, 0], [3, 2.3, 3]);
      s.add("cone", accent, [0, 1.65, 0], [4.3, 1.9, 4.3]);
      s.add("box", DARK_WOOD, [0, 0, 1.42], [0.85, 1.45, 0.16]);
    },
    solids: [round(1.6, 3)],
  },
  cabin: {
    draw(s, _rng, { color = 0xd9cdb8, accent = 0xa65e44 }) {
      s.add("box", color, [0, -0.8, 0], [3.8, 3, 3]);
      s.within([0, 2.2, 0], [0, Math.PI / 2, 0], [1, 1, 1], () => {
        s.add("gable", color, [0, 0, 0], [3, 1.4, 3.75]);
        for (const side of [-1, 1]) {
          s.add(
            "box",
            accent,
            [side * 0.88, 0.63, 0],
            [2.3, 0.15, 4.2],
            [0, 0, -side * 0.75],
          );
        }
      });
      s.add("box", DARK_WOOD, [-0.5, 0, 1.5], [0.9, 1.7, 0.1]);
      window_(s, [0.95, 0.8, 1.5], 0, 0xf5f0e4);
    },
    solids: [block(3.9, 3.1, 3.6)],
  },

  // Things people leave around
  bunting: {
    // Cut paper flags on a line, 7 meters long
    draw(s, rng) {
      const papers = [
        0xe4467c, 0xf2a93b, 0x3aa6a0, 0x7e57c2, 0xe85d3a, 0x59a14f,
      ];
      for (const x of [-3.5, 3.5]) {
        s.add("tube", WOOD, [x, -0.4, 0], [0.14, 3.9, 0.14]);
      }
      for (let i = 0; i < 12; i++) {
        const x = -3.2 + i * 0.58;
        const sag = (1 - (x / 3.5) ** 2) * 0.55;
        const color = papers[i % papers.length];
        s.add(
          "box",
          color,
          [x, 2.88 - sag, 0],
          [0.48, 0.5, 0.03],
          [between(rng, -0.2, 0.3), 0, 0],
        );
        s.add("box", 0xf5f0e4, [x, 3.38 - sag, 0], [0.6, 0.03, 0.03]);
      }
    },
    solids: [round(0.15, 3, -3.5), round(0.15, 3, 3.5)],
  },
  maypole: {
    draw(s, rng) {
      const leaf = [0x5f9447, 0x6da251, 0x54873f];
      s.add("tube", 0x6b8f4c, [0, -0.4, 0], [0.3, 6.6, 0.3]);
      s.add(
        "tube",
        0x6b8f4c,
        [-1.7, 4.9, 0],
        [0.24, 3.4, 0.24],
        [0, 0, -Math.PI / 2],
      );
      for (let i = 0; i < 22; i++) {
        s.add(
          "ball",
          pick(rng, leaf),
          [between(rng, -0.08, 0.08), i * 0.29, between(rng, -0.08, 0.08)],
          [0.46, 0.4, 0.46],
        );
      }
      for (let i = 0; i < 12; i++) {
        s.add(
          "ball",
          pick(rng, leaf),
          [-1.7 + i * 0.31, 4.9, 0],
          [0.4, 0.38, 0.4],
        );
      }
      for (const x of [-1.35, 1.35]) {
        s.add(
          "ring",
          0x6da251,
          [x, 4.1, 0],
          [1.15, 2, 1.15],
          [Math.PI / 2, 0, 0],
        );
        for (let i = 0; i < 8; i++) {
          const turn = (i / 8) * Math.PI * 2;
          s.add(
            "rock",
            pick(rng, [0xffffff, 0xf2c14e, 0x5b7fd1, 0xe4467c]),
            [x + Math.cos(turn) * 0.58, 4.1 + Math.sin(turn) * 0.58, 0.1],
            [0.2, 0.2, 0.2],
          );
        }
      }
      s.add("ball", 0xf2c14e, [0, 6.3, 0], [0.4, 0.4, 0.4]);
    },
    solids: [round(0.3, 6)],
  },
  tent: {
    draw(s, _rng, { color = 0xe8a13a }) {
      s.add("gable", color, [0, 0, 0], [2.5, 1.65, 2.9]);
      s.add("gable", 0x5b4a3a, [0, 0.02, 1.42], [1.2, 1.15, 0.1]);
      s.add(
        "tube",
        DARK_WOOD,
        [1.9, 0, 1.9],
        [0.14, 0.6, 0.14],
        [1.57, 0.6, 0],
      );
      s.add("tube", DARK_WOOD, [2.3, 0, 2], [0.14, 0.6, 0.14], [1.57, -0.8, 0]);
      for (let i = 0; i < 7; i++) {
        const turn = (i / 7) * Math.PI * 2;
        s.add(
          "rock",
          STONE,
          [2.1 + Math.cos(turn) * 0.62, 0.05, 2.1 + Math.sin(turn) * 0.62],
          [0.3, 0.24, 0.3],
        );
      }
      s.add("cone", 0xf08a3c, [2.1, 0.08, 2.1], [0.4, 0.65, 0.4]);
      s.add("cone", 0xffd166, [2.1, 0.08, 2.1], [0.22, 0.42, 0.26]);
    },
    solids: [block(2, 2.8, 1.5), round(0.75, 0.5, 2.1, 2.1)],
  },
  jetty: {
    draw(s, rng) {
      for (let i = 0; i < 15; i++) {
        s.add(
          "box",
          pick(rng, [0xa98d6d, 0x9c8060, 0xb5997a]),
          [0, 0.4, -3.6 + i * 0.52],
          [1.9, 0.12, 0.46],
        );
      }
      for (const z of [-3.2, -0.6, 2, 3.7]) {
        for (const x of [-0.85, 0.85]) {
          s.add("tube", DARK_WOOD, [x, -3, z], [0.2, 3.75, 0.2]);
        }
      }
    },
    solids: [block(2, 8, 0.52)],
  },
  rowboat: {
    draw(s, _rng, { color = 0x3f6f8f }) {
      for (const side of [-1, 1]) {
        s.add(
          "box",
          color,
          [side * 0.52, 0, 0],
          [0.12, 0.55, 2.3],
          [0, 0, -side * 0.25],
        );
        s.add(
          "box",
          color,
          [side * 0.28, 0, 1.45],
          [0.12, 0.58, 0.95],
          [0, -side * 0.62, -side * 0.15],
        );
      }
      s.add("box", color, [0, 0, -1.15], [1.05, 0.52, 0.12]);
      s.add("box", 0x8a6d50, [0, 0, 0.1], [0.95, 0.08, 2.6]);
      s.add("box", 0xd8b98a, [0, 0.34, -0.35], [1.15, 0.07, 0.34]);
      s.add("box", 0xd8b98a, [0, 0.34, 0.75], [1.05, 0.07, 0.3]);
      s.add(
        "tube",
        0xd8b98a,
        [0.3, 0.48, -1],
        [0.07, 2.3, 0.07],
        [1.45, 0.25, 0],
      );
    },
    solids: [block(1.2, 3.2, 0.45)],
  },
  fence: {
    // The slanted poles of a Swedish roundpole fence, 4 meters long
    draw(s, rng) {
      for (let i = 0; i < 5; i++) {
        const x = -2 + i;
        s.add("tube", 0x8f8374, [x, -0.3, 0.07], [0.09, 1.55, 0.09]);
        s.add("tube", 0x8f8374, [x, -0.3, -0.07], [0.09, 1.5, 0.09]);
      }
      for (let i = 0; i < 8; i++) {
        s.add(
          "tube",
          pick(rng, [0xa09485, 0x94887a]),
          [-2.1 + i * 0.52, 0.05, 0],
          [0.08, 1.75, 0.08],
          [0, 0, -1.08],
        );
      }
    },
    solids: [block(4.1, 0.3, 1.1)],
  },
  railing: {
    draw(s) {
      for (let i = 0; i < 5; i++) {
        s.add("tube", WOOD, [-2 + i, -0.4, 0], [0.15, 1.45, 0.15]);
      }
      s.add("box", 0xa57c5a, [0, 0.95, 0], [4.3, 0.12, 0.2]);
      s.add("box", 0xa57c5a, [0, 0.5, 0], [4.3, 0.1, 0.1]);
    },
    solids: [block(4.2, 0.25, 1.05)],
  },
  signpost: {
    draw(s) {
      s.add("tube", DARK_WOOD, [0, -0.3, 0], [0.14, 1.5, 0.14]);
      s.add(
        "box",
        0xe9d3a6,
        [0, 0.72, 0.08],
        [0.85, 0.55, 0.08],
        [-0.12, 0, 0],
      );
      s.add("box", 0xc46a3c, [0, 1.24, 0.03], [0.95, 0.09, 0.2], [-0.12, 0, 0]);
    },
    solids: [round(0.2, 1.3)],
  },
} satisfies Record<string, Prop>;

export type PropKind = keyof typeof PROPS;

export function propOf(kind: PropKind): Prop {
  return PROPS[kind];
}
