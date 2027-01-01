import {
  DARK_WOOD,
  STONE,
  TUBE_TURN,
  WOOD,
  between,
  block,
  cube,
  pick,
  roof,
  round,
  window_,
} from "./parts.ts";
import type { Prop } from "./parts.ts";
import type { Sculpt } from "./sculpt.ts";

const WHITE = 0xf7f2e6;
const GLASS = 0x34495a;

/** Rows of small windows on the front of a house. */
function panes(
  s: Sculpt,
  xs: readonly number[],
  ys: readonly number[],
  z: number,
  trim = WHITE,
  tall = 0.85,
) {
  for (const y of ys) {
    for (const x of xs) {
      s.add("box", trim, [x, y, z], [0.62, tall, 0.08]);
      s.add("box", GLASS, [x, y + 0.07, z + 0.03], [0.46, tall - 0.14, 0.08]);
      s.add("box", trim, [x, y + tall / 2, z + 0.05], [0.46, 0.05, 0.08]);
    }
  }
}

/** Dark beams on a light wall. */
function beams(
  s: Sculpt,
  hex: number,
  width: number,
  from: number,
  height: number,
  z: number,
) {
  for (const y of [from, from + height]) {
    s.add("box", hex, [0, y - 0.07, z], [width, 0.16, 0.08]);
  }
  const count = Math.round(width / 0.8);
  for (let i = 0; i <= count; i++) {
    const x = -width / 2 + (i / count) * width;
    s.add("box", hex, [x, from, z], [0.13, height, 0.08]);
  }
  for (const side of [-1, 1]) {
    s.add(
      "box",
      hex,
      [side * (width / 2 - 0.72), from, z],
      [0.11, height * 1.1, 0.07],
      [0, 0, side * 0.42],
    );
  }
}

export const BUILDINGS = {
  /** A tall house in a row of them, with its roof along the street. */
  townhouse: {
    draw(s, _rng, { color = 0xe0a03c, accent = 0xb4553c }) {
      s.add("box", 0x8d8478, [0, -1, 0], [3.3, 1.4, 4.1]);
      s.add("box", color, [0, 0.4, 0], [3.2, 5, 4]);
      roof(s, accent, [0, 5.4, 0], [3, 1.9, 4], color);
      s.add("box", WHITE, [0, 5.3, 2], [3.3, 0.16, 0.16]);
      panes(s, [-1, 0, 1], [2.3, 3.9], 2);
      panes(s, [-1, 1], [0.75], 2);
      s.add("box", DARK_WOOD, [0, 0.3, 2], [0.8, 1.6, 0.1]);
      // A dormer in the roof
      s.add("box", color, [0, 5.5, 1.2], [1, 1, 0.9]);
      s.add("gable", accent, [0, 6.5, 1.2], [1.2, 0.5, 1]);
      panes(s, [0], [5.65], 1.65, WHITE, 0.7);
      s.add("box", 0x8a4a3c, [1.1, 6.6, -0.4], [0.45, 1.3, 0.45]);
    },
    solids: [block(3.3, 4.1, 7)],
  },
  stepHouse: {
    draw(s, _rng, { color = 0xa9573f, accent = 0xd8c6a2 }) {
      s.add("box", 0x8d8478, [0, -1, 0], [3.3, 1.3, 4.1]);
      s.add("box", color, [0, 0.3, 0], [3.2, 4.3, 4]);
      s.within([0, 4.6, -0.1], [0, Math.PI / 2, 0], [1, 1, 1], () =>
        roof(s, 0x8f4a38, [0, 0, 0], [3.3, 2.1, 3.1], color),
      );
      // The gable climbs in steps, each with a pale cap
      for (const [i, half] of [1.6, 1.2, 0.8, 0.4].entries()) {
        const y = 4.6 + i * 0.62;
        s.add("box", color, [0, y, 1.85], [half * 2, 0.62, 0.32]);
        s.add("box", accent, [0, y + 0.6, 1.85], [half * 2 + 0.08, 0.1, 0.4]);
      }
      panes(s, [-0.95, 0, 0.95], [1.95, 3.3], 2, accent);
      panes(s, [0], [4.75], 2, accent);
      panes(s, [-0.95], [0.6], 2, accent);
      s.add("box", 0x35584f, [0.5, 0.2, 2], [0.85, 1.55, 0.1]);
    },
    solids: [block(3.3, 4.1, 6)],
  },
  /** A house of the Dutch countryside, with a bell-shaped gable. */
  bellHouse: {
    draw(s, _rng, { color = 0x8f4f3c, accent = 0x3f6f5a }) {
      s.add("box", color, [0, -1, 0], [3.6, 3.6, 4.6]);
      s.within([0, 2.6, 0], [0, Math.PI / 2, 0], [1, 1, 1], () =>
        roof(s, 0xb8603f, [0, 0, 0], [4.3, 2.1, 3.6], color),
      );
      s.add("box", color, [0, 2.6, 2.25], [2.4, 1, 0.26]);
      s.add("box", color, [0, 3.5, 2.25], [1.3, 1.3, 0.26]);
      s.add("ball", WHITE, [0, 4.8, 2.25], [1.5, 0.5, 0.34]);
      for (const side of [-1, 1]) {
        s.add("ball", WHITE, [side * 1.1, 3.6, 2.25], [0.75, 0.55, 0.34]);
      }
      panes(s, [-1.05, 1.05], [0.8], 2.3, WHITE, 1.05);
      panes(s, [0], [2.85], 2.38, WHITE, 0.9);
      s.add("box", accent, [0, 0, 2.3], [0.9, 1.85, 0.12]);
    },
    solids: [block(3.7, 4.7, 5)],
  },
  chalet: {
    draw(s, rng, { color = 0x7d4f33 }) {
      s.add("box", 0xd9d2c4, [0, -1, 0], [5.2, 2.4, 4.4]);
      s.add("box", color, [0, 1.4, 0], [5.5, 2.3, 4.6]);
      for (let i = 0; i < 6; i++) {
        s.add("box", 0x6b422b, [0, 1.5 + i * 0.38, 0], [5.56, 0.06, 4.66]);
      }
      s.within([0, 3.7, 0], [0, Math.PI / 2, 0], [1, 1, 1], () =>
        roof(s, 0x6a6460, [0, 0, 0.0], [5.6, 1.6, 6], color),
      );
      // The balcony, with red flowers all along it
      s.add("box", 0x8f5c3c, [0, 1.35, 2.75], [5.5, 0.12, 0.9]);
      s.add("box", 0x8f5c3c, [0, 1.5, 3.15], [5.5, 0.6, 0.08]);
      for (let i = 0; i < 11; i++) {
        s.add(
          "ball",
          pick(rng, [0xd6303f, 0xe2485a, 0x5f9447]),
          [-2.5 + i * 0.5, 2.15, 3.18],
          [0.42, 0.32, 0.32],
        );
      }
      panes(s, [-1.7, 0, 1.7], [2.2], 2.32, WHITE, 0.95);
      panes(s, [-1.6, 1.6], [0.35], 2.2, WHITE, 0.8);
      s.add("box", DARK_WOOD, [0, 0, 2.2], [0.95, 1.3, 0.1]);
      s.add("box", 0xb9b2a5, [1.3, 4.6, -0.8], [0.6, 1.2, 0.6]);
    },
    solids: [block(5.6, 4.7, 5)],
  },
  /** A granary on stilts, with stone discs that keep the mice out. */
  raccard: {
    draw(s) {
      s.add("box", 0xa39d90, [0, -1, 0], [3.4, 1.4, 3]);
      for (const x of [-1.3, 1.3]) {
        for (const z of [-1.1, 1.1]) {
          s.add("trunk", WOOD, [x, 0.4, z], [0.34, 0.75, 0.34]);
          s.add("tube", 0xb5b0a5, [x, 1.1, z], [1, 0.14, 1]);
        }
      }
      for (let i = 0; i < 6; i++) {
        s.add(
          "box",
          i % 2 ? 0x6f4a31 : 0x7b5437,
          [0, 1.24 + i * 0.36, 0],
          [3.5 + (i % 2) * 0.14, 0.35, 3.1 + (i % 2) * 0.14],
        );
      }
      s.within([0, 3.4, 0], [0, Math.PI / 2, 0], [1, 1, 1], () =>
        roof(s, 0x85807a, [0, 0, 0], [3.3, 1.1, 3.7], 0x6f4a31),
      );
      s.add("box", 0x3c2a24, [0, 1.5, 1.6], [0.8, 1.3, 0.08]);
    },
    solids: [block(3.5, 3.1, 4)],
  },
  /** Spain's answer to the same mice. */
  horreo: {
    draw(s, rng) {
      for (const x of [-1.5, 1.5]) {
        for (const z of [-1.5, 1.5]) {
          s.add("trunk", 0xb3a995, [x, -0.4, z], [0.62, 2.1, 0.62]);
          s.add("box", 0xc9c0ae, [x, 1.65, z], [1, 0.16, 1]);
        }
      }
      s.add("box", 0x7a5235, [0, 1.8, 0], [4.1, 0.26, 4.1]);
      s.add("box", 0x93643f, [0, 2.05, 0], [3.5, 1.7, 3.5]);
      for (let i = 0; i < 8; i++) {
        for (const side of [-1, 1]) {
          const at = -1.55 + i * 0.44;
          s.add("box", 0x7a5235, [at, 2.05, side * 1.76], [0.06, 1.7, 0.05]);
          s.add("box", 0x7a5235, [side * 1.76, 2.05, at], [0.05, 1.7, 0.06]);
        }
      }
      s.add("box", 0x5a3a28, [0, 2.05, 1.78], [0.8, 1.45, 0.08]);
      // A roof with four sides
      s.within([0, 3.7, 0], [0, Math.PI / 4, 0], [1, 1, 1], () =>
        s.add("spike", 0xb9603f, [0, 0, 0], [6.6, 1.7, 6.6]),
      );
      // Maize hung up to dry
      for (let i = 0; i < 9; i++) {
        if (i === 4) continue;
        s.add(
          "ball",
          pick(rng, [0xe9b23c, 0xd99a2b, 0xf0c75a]),
          [-1.6 + i * 0.4, 3.2, 1.95],
          [0.24, 0.55, 0.24],
        );
      }
      // The steps stop short of the door, which is one more hurdle for mice
      for (let i = 0; i < 4; i++) {
        s.add(
          "box",
          0xa89f8d,
          [0, -0.5, 3.7 - i * 0.4],
          [1.2, 0.85 + i * 0.35, 0.42],
        );
      }
    },
    solids: [
      ...[-1.5, 1.5].flatMap((x) =>
        [-1.5, 1.5].map((z) => round(0.35, 1.9, x, z)),
      ),
      ...[0, 1, 2, 3].map((i) =>
        block(1.2, 0.42, 0.35 * (i + 1), 0, 3.7 - i * 0.4),
      ),
    ],
  },
  /** Cob walls, rounded corners and a thick roof of straw. */
  thatched: {
    draw(s, _rng, { color = 0xf6ead2, accent = 0xb0915c }) {
      s.add("box", 0x7b746b, [0, -1, 0], [6, 1.3, 3.5]);
      s.add("box", color, [0, 0.3, 0], [5.9, 2.1, 3.4]);
      for (const x of [-2.95, 2.95]) {
        s.add("tube", color, [x, 0.3, 0], [1.2, 2.1, 3.4]);
      }
      roof(s, accent, [0, 2.3, 0], [5.9, 2, 3.5], color);
      s.add("ball", accent, [0, 4.15, 0], [6.8, 0.7, 0.9]);
      for (const x of [-3.1, 3.1]) {
        s.add("ball", accent, [x, 2.95, 0], [1.1, 2, 3.5]);
      }
      // The thatch lifts over the windows upstairs
      for (const x of [-1.6, 1.6]) {
        s.add("box", color, [x, 2.2, 1.25], [1, 0.95, 0.7]);
        s.add("ball", accent, [x, 3.2, 1.15], [1.7, 0.75, 1.6]);
        panes(s, [x], [2.35], 1.6, WHITE, 0.7);
      }
      panes(s, [-1.8, 1.8], [0.95], 1.7, WHITE, 0.8);
      s.add("box", 0x4f7a8a, [0, 0.2, 1.7], [0.9, 1.75, 0.1]);
      s.add("box", color, [-2.5, 3.5, 0], [0.7, 1.7, 0.7]);
      for (let i = 0; i < 6; i++) {
        s.add(
          "ball",
          i % 2 ? 0xd96a8f : 0x5f9447,
          [0.62, 0.3 + i * 0.35, 1.78],
          [0.4, 0.4, 0.25],
        );
      }
    },
    solids: [block(7, 3.6, 4)],
  },
  /** A half-timbered house. */
  timberHouse: {
    draw(s, _rng, { color = 0xf3ead6, accent = 0x3f3029 }) {
      s.add("box", 0x8f8577, [0, -1, 0], [5.7, 1.3, 3.9]);
      s.add("box", color, [0, 0.3, 0], [5.5, 2.1, 3.7]);
      s.add("box", color, [0, 2.4, 0.15], [5.7, 1.9, 4]);
      beams(s, accent, 5.5, 0.35, 2, 1.86);
      beams(s, accent, 5.7, 2.45, 1.8, 2.16);
      roof(s, 0x94604a, [0, 4.3, 0.1], [5.6, 1.9, 4], color);
      for (const x of [-1.5, 1.5]) {
        s.within([x, 4.2, 1.5], [0, 0, 0], [1, 1, 1], () => {
          s.add("box", color, [0, 0, 0], [1.7, 0.9, 1.3]);
          s.add("gable", accent, [0, 0.9, -0.1], [2.1, 1.1, 1.6]);
          s.add("gable", color, [0, 0.9, 0.05], [1.7, 0.85, 1.4]);
          panes(s, [0], [0.15], 0.66, accent, 0.7);
        });
      }
      panes(s, [-2, -1.1, 1.1, 2], [0.85], 1.9, accent, 0.8);
      panes(s, [-1.7, 0, 1.7], [2.9], 2.2, accent, 0.8);
      s.add("box", 0x5b4030, [0, 0.2, 1.88], [0.95, 1.75, 0.1]);
      s.add("box", 0x9a5b48, [2, 4.6, -0.6], [0.8, 2.6, 0.8]);
    },
    solids: [block(5.7, 4.1, 6)],
  },
  /** A round kiln for drying hops, with a white cowl, next to its barn. */
  oast: {
    draw(s, _rng, { color = 0xa8573d }) {
      for (const x of [-3.2, -0.1]) {
        s.add("tube", color, [x, -1, 0.3], [2.9, 4.3, 2.9]);
        s.add("cone", 0x9a4e38, [x, 3.25, 0.3], [3.2, 3, 3.2]);
        s.add("cone", WHITE, [x, 5.5, 0.3], [0.95, 1.5, 0.95], [-0.16, 0, 0]);
        s.add("box", WHITE, [x, 6.4, -0.2], [0.07, 0.07, 1]);
        panes(s, [x], [1.2], 1.72, WHITE, 0.75);
      }
      s.add("box", color, [3.6, -1, -0.2], [4.8, 3.6, 3.8]);
      roof(s, 0x94503a, [3.6, 2.6, -0.2], [4.7, 2, 3.8], 0x3f3a38);
      s.add("box", WHITE, [3.6, 0, 1.7], [1.3, 1.9, 0.08]);
      panes(s, [2.1, 5.1], [1], 1.7, WHITE, 0.75);
    },
    solids: [
      round(1.5, 5, -3.2, 0.3),
      round(1.5, 5, -0.1, 0.3),
      block(4.9, 3.9, 4, 3.6, -0.2),
    ],
  },
  /** A white house of an old North African town. */
  medina: {
    draw(s, rng, { color = 0xf8f4ea, accent = 0x3f8f6a }) {
      cube(s, color, accent, [4, 3, 3.8]);
      cube(s, color, accent, [2.5, 2, 2.6], [between(rng, -0.6, 0.6), 3, -0.5]);
      // A door under a round arch, and a strip of tiles along the roof
      s.add("tube", accent, [-0.72, 1.55, 1.86], [1.15, 0.12, 1.15], TUBE_TURN);
      for (let i = 0; i < 9; i++) {
        s.add(
          "box",
          i % 2 ? accent : 0xe9dfc8,
          [-1.8 + i * 0.45, 3.2, 1.93],
          [0.42, 0.14, 0.1],
        );
      }
      s.add("trunk", 0xb5583a, [1.6, 0, 2.2], [0.5, 0.45, 0.5]);
      s.add("ball", 0xe4467c, [1.6, 0.66, 2.2], [0.55, 0.45, 0.55]);
    },
    solids: [block(4.1, 4, 5)],
  },
  /** A house covered in blue and white tiles. */
  tileHouse: {
    draw(s, rng, { color = 0x3f74b5, accent = 0xf2c14e }) {
      s.add("box", 0xe6dcc6, [0, -1, 0], [3.5, 1.5, 3.9]);
      s.add("box", WHITE, [0, 0.5, 0], [3.4, 4.1, 3.8]);
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 11; j++) {
          if ((i + j) % 2) continue;
          s.add(
            "box",
            rng() < 0.85 ? color : 0x7fa8d8,
            [-1.52 + i * 0.38, 0.55 + j * 0.37, 1.89],
            [0.36, 0.35, 0.04],
          );
        }
      }
      for (const x of [-1.72, 1.72]) {
        s.add("box", accent, [x, 0.5, 1.9], [0.16, 4.1, 0.12]);
      }
      panes(s, [-0.9, 0.9], [0.9, 2.8], 1.92, WHITE, 1.15);
      s.add("box", 0x2f5f4f, [0, 0.3, 1.92], [0.85, 1.8, 0.12]);
      s.add("box", 0x4b4b4b, [0, 2.6, 2.15], [3, 0.08, 0.5]);
      for (let i = 0; i < 11; i++) {
        s.add(
          "box",
          0x4b4b4b,
          [-1.45 + i * 0.29, 2.68, 2.38],
          [0.04, 0.5, 0.04],
        );
      }
      s.add("box", 0xe6dcc6, [0, 4.55, 0], [3.6, 0.18, 4]);
      roof(s, 0xc4683f, [0, 4.7, 0], [3.4, 1, 3.8], WHITE);
    },
    solids: [block(3.5, 3.9, 5)],
  },
  /** A house on a seafront, with iron balconies. */
  seafront: {
    draw(s, _rng, { color = 0xe9cfa0, accent = 0x5f8a8a }) {
      s.add("box", 0xd5cbb7, [0, -1, 0], [4.3, 1.4, 3.9]);
      s.add("box", color, [0, 0.4, 0], [4.2, 5.4, 3.8]);
      s.add("box", WHITE, [0, 5.75, 0], [4.5, 0.25, 4.1]);
      for (const y of [1.9, 3.8]) {
        s.add("box", WHITE, [0, y - 0.15, 0], [4.3, 0.12, 3.9]);
        s.add("box", WHITE, [0, y - 0.1, 2.2], [1.7, 0.1, 0.7]);
        for (let i = 0; i < 7; i++) {
          s.add("box", 0x3a3a3a, [-0.78 + i * 0.26, y, 2.5], [0.04, 0.6, 0.04]);
        }
        s.add("box", 0x3a3a3a, [0, y + 0.58, 2.5], [1.64, 0.05, 0.05]);
      }
      for (const y of [2.1, 4]) {
        for (const x of [-1.5, 0, 1.5]) {
          s.add("box", accent, [x, y, 1.9], [0.95, 1.25, 0.08]);
          s.add("box", GLASS, [x, y + 0.06, 1.94], [0.48, 1.12, 0.08]);
        }
      }
      s.add("box", DARK_WOOD, [0, 0.3, 1.9], [0.95, 1.3, 0.1]);
      panes(s, [-1.4, 1.4], [0.6], 1.9, WHITE, 0.9);
    },
    solids: [block(4.3, 3.9, 6)],
  },
  /** A house around a round yard. Its roof slopes inward as well. */
  impluvium: {
    draw(s, rng) {
      const count = 18;
      for (let i = 0; i < count; i++) {
        const turn = (i / count) * Math.PI * 2;
        s.within([0, 0, 0], [0, turn, 0], [1, 1, 1], () => {
          // The gap in the wall at the front is the way in
          if (i !== 0) {
            s.add("box", 0xb5805a, [0, -0.8, 4.1], [1.55, 2.6, 0.3]);
            s.add("box", 0xa5714d, [0, -0.8, 2.3], [0.9, 2.3, 0.2]);
          }
          const straw = pick(rng, [0xb99a5c, 0xac8d52, 0xc4a667]);
          s.add("box", straw, [0, 2.05, 4.35], [1.95, 0.24, 2.9], [0.55, 0, 0]);
          s.add("box", straw, [0, 2.3, 2.15], [1.15, 0.22, 2.1], [-0.42, 0, 0]);
          if (i % 2) {
            s.add("tube", DARK_WOOD, [0, -0.3, 5.2], [0.16, 2, 0.16]);
          }
        });
      }
      // The basin in the middle, where the rain collects
      s.add("tube", 0xa5714d, [0, -0.2, 0], [2, 0.5, 2]);
      s.add("tube", 0x6fa9b8, [0, -0.1, 0], [1.6, 0.45, 1.6]);
    },
    solids: [
      ...Array.from({ length: 17 }, (_, i) => {
        const turn = ((i + 1) / 18) * Math.PI * 2;
        return round(0.72, 3, Math.sin(turn) * 4.1, Math.cos(turn) * 4.1);
      }),
      round(1, 0.9),
    ],
  },
  /** A small church with a dome like an onion. */
  onionChurch: {
    draw(s, _rng, { color = 0xfaf5e8, accent = 0x4f8f7a }) {
      s.add("box", color, [0, -1, -2.2], [3.6, 4.2, 5.4]);
      s.within([0, 3.2, -2.2], [0, Math.PI / 2, 0], [1, 1, 1], () =>
        roof(s, 0xa85a42, [0, 0, 0], [5.3, 1.9, 3.6], color),
      );
      s.add("box", color, [0, -1, 1.2], [2.1, 7.4, 2.1]);
      s.add("box", 0xe7c98a, [0, 4.1, 1.2], [2.2, 0.14, 2.2]);
      s.add("box", 0xe7c98a, [0, 6.3, 1.2], [2.3, 0.18, 2.3]);
      s.add("tube", accent, [0, 6.45, 1.2], [1.5, 0.4, 1.5]);
      s.add("orb", accent, [0, 7.4, 1.2], [2.2, 1.7, 2.2]);
      s.add("cone", accent, [0, 7.9, 1.2], [1.1, 1.7, 1.1]);
      s.add("box", 0xe9c34c, [0, 9.4, 1.2], [0.07, 0.8, 0.07]);
      s.add("box", 0xe9c34c, [0, 9.85, 1.2], [0.4, 0.07, 0.07]);
      s.add("tube", WHITE, [0, 5.3, 2.26], [1, 0.08, 1], TUBE_TURN);
      s.add("box", GLASS, [0, 5.3, 2.33], [0.06, 0.38, 0.05]);
      s.add("box", GLASS, [0.1, 5.28, 2.33], [0.28, 0.06, 0.05]);
      s.add("box", DARK_WOOD, [0, 0, 2.26], [0.95, 1.75, 0.1]);
      for (const z of [-3.8, -2.2, -0.7]) {
        for (const side of [-1, 1]) {
          s.add("box", GLASS, [side * 1.8, 0.9, z], [0.08, 1.4, 0.5]);
        }
      }
    },
    solids: [block(3.7, 5.5, 5, 0, -2.2), block(2.2, 2.2, 8, 0, 1.2)],
  },
  /** A cabin with a porch, for a ranch. */
  ranch: {
    draw(s, _rng, { color = 0xd9b98a, accent = 0x8a5a3f }) {
      s.add("box", 0x9b8a72, [0, -1, 0.5], [6, 1.25, 5]);
      s.add("box", color, [0, 0.25, 0], [5.6, 2.4, 3.6]);
      roof(s, 0x9c9a96, [0, 2.6, 0], [5.6, 1.4, 3.8], color);
      s.add("box", 0x9c9a96, [0, 2.25, 2.6], [6, 0.12, 1.9], [0.14, 0, 0]);
      for (const x of [-2.7, -0.9, 0.9, 2.7]) {
        s.add("box", accent, [x, 0.2, 3.3], [0.16, 2, 0.16]);
      }
      s.add("box", accent, [0, 0.25, 1.82], [0.95, 1.8, 0.08]);
      window_(s, [-1.7, 0.95, 1.8], 0, accent);
      window_(s, [1.7, 0.95, 1.8], 0, accent);
    },
    solids: [block(5.8, 3.8, 4), block(6, 2, 0.25, 0, 2.6)],
  },
  /** A tower to guard a wall, or what the Romans left of one. */
  turret: {
    draw(s, rng) {
      const stone = [0xa9a392, 0x9b9586, 0xb5af9f];
      for (let i = 0; i < 5; i++) {
        s.add("box", stone[i % 3], [0, -1 + i * 0.9, 0], [3.4, 0.92, 3.4]);
      }
      for (let i = 0; i < 4; i++) {
        for (const [x, z] of [
          [-1.5 + i, 1.55],
          [-1.5 + i, -1.55],
          [1.55, -1.5 + i],
          [-1.55, -1.5 + i],
        ]) {
          s.add("box", pick(rng, stone), [x, 3.5, z], [0.5, 0.55, 0.3]);
        }
      }
      s.add("box", 0x3c332c, [0, 0, 1.7], [0.9, 1.7, 0.08]);
      s.add("box", 0x3c332c, [0, 2.4, 1.7], [0.35, 0.7, 0.08]);
    },
    solids: [block(3.5, 3.5, 4)],
  },
  /** A plastered house, in any color. */
  plaster: {
    draw(s, _rng, { color = 0xf0d9a8, accent = 0xb5573c }) {
      s.add("box", STONE, [0, -1, 0], [4.9, 1.3, 3.9]);
      s.add("box", color, [0, 0.3, 0], [4.8, 3.5, 3.8]);
      roof(s, accent, [0, 3.8, 0], [4.8, 2, 3.9], color);
      panes(s, [-1.6, 0, 1.6], [2.4], 1.9, WHITE, 0.9);
      panes(s, [-1.6, 1.6], [0.8], 1.9, WHITE, 0.9);
      s.add("box", DARK_WOOD, [0, 0.2, 1.9], [0.95, 1.75, 0.1]);
      for (const side of [-1, 1]) {
        s.add("box", 0x34495a, [side * 2.42, 1.3, 0], [0.06, 0.9, 0.6]);
      }
    },
    solids: [block(4.9, 3.9, 5)],
  },
} satisfies Record<string, Prop>;
