import {
  DARK_WOOD,
  STONE,
  TUBE_TURN,
  WOOD,
  between,
  block,
  crown,
  pick,
  round,
} from "./parts.ts";
import type { Prop } from "./parts.ts";

const WHITE = 0xf7f2e6;

/** Trees, fields, boats and whatever people leave around. */
export const THINGS = {
  // Trees
  mesquite: {
    draw(s, rng) {
      s.add("trunk", 0x5f4a3a, [0, -0.3, 0], [0.45, 1.7, 0.45], [0, 0, 0.3]);
      s.add(
        "trunk",
        0x5f4a3a,
        [-0.3, 0.9, 0],
        [0.28, 1.5, 0.28],
        [0.3, 0, -0.7],
      );
      s.add(
        "trunk",
        0x5f4a3a,
        [-0.3, 0.9, 0],
        [0.28, 1.3, 0.28],
        [-0.5, 0, 0.6],
      );
      crown(s, rng, [0x8d9f55, 0x7f924c, 0x9aab62], 2.2, 1.15, 5);
    },
    solids: [round(0.4, 3)],
  },
  orange: {
    draw(s, rng) {
      s.add("trunk", 0x7d6a55, [0, -0.3, 0], [0.34, 1.5, 0.34]);
      crown(s, rng, [0x3f7f45, 0x4b8c4d, 0x36703c], 1.9, 0.95, 4);
      for (let i = 0; i < 14; i++) {
        const turn = rng() * Math.PI * 2;
        const y = between(rng, -0.55, 0.5);
        const out = 1.02 * Math.sqrt(1 - (y / 1.15) ** 2);
        s.add(
          "ball",
          0xf29a2e,
          [Math.cos(turn) * out, 1.85 + y, Math.sin(turn) * out],
          [0.25, 0.25, 0.25],
        );
      }
    },
    solids: [round(0.35, 3)],
  },
  /** An oak without bark on its trunk, because that became corks. */
  corkOak: {
    draw(s, rng) {
      s.add("trunk", 0xa5502f, [0, -0.3, 0], [0.75, 2, 0.75]);
      s.add("trunk", 0x8f8271, [0, 1.6, 0], [0.62, 0.6, 0.62]);
      for (const lean of [-0.75, 0.75]) {
        s.add(
          "trunk",
          0x8f8271,
          [0, 1.8, 0],
          [0.42, 1.7, 0.42],
          [0.2, 0, lean],
        );
      }
      crown(s, rng, [0x6f8a4f, 0x7d965a, 0x627c46], 3.1, 1.55, 6);
    },
    solids: [round(0.5, 4)],
  },
  poplar: {
    draw(s, rng) {
      const tall = between(rng, 5, 6.6);
      s.add("trunk", 0x8a7a66, [0, -0.3, 0], [0.36, 1.6, 0.36]);
      s.add("ball", 0x7fa850, [0, tall / 2 + 0.7, 0], [1.5, tall, 1.5]);
      s.add("ball", 0x8db65b, [0.2, tall / 2, 0.2], [1.5, tall * 0.7, 1.4]);
    },
    solids: [round(0.4, 5)],
  },
  /** A kapok tree, whose roots stand up like walls. */
  kapok: {
    draw(s, rng) {
      s.add("trunk", 0xa8997f, [0, -0.5, 0], [2.3, 9, 2.3]);
      for (let i = 0; i < 9; i++) {
        const turn = (i / 9) * Math.PI * 2 + rng() * 0.3;
        s.within([0, 0, 0], [0, turn, 0], [1, 1, 1], () => {
          s.add(
            "box",
            0x9c8d74,
            [0, -0.5, 1.5],
            [0.26, 1.7, 2.3],
            [0.35, 0, 0],
          );
          s.add(
            "box",
            0xa8997f,
            [0, -0.5, 0.95],
            [0.3, 4.2, 1.1],
            [-0.16, 0, 0],
          );
        });
      }
      const greens = [0x5f9a4b, 0x6fa957, 0x528a42];
      for (let i = 0; i < 9; i++) {
        const turn = (i / 9) * Math.PI * 2;
        const lift = between(rng, 9, 10.4);
        s.add(
          "trunk",
          0xa8997f,
          [0, 7.2, 0],
          [0.7, 4.6, 0.7],
          [Math.cos(turn) * 0.95, 0, -Math.sin(turn) * 0.95],
        );
        s.add(
          "ball",
          pick(rng, greens),
          [Math.sin(turn) * 3.9, lift, Math.cos(turn) * 3.9],
          [3.9, 1.9, 3.9],
          [0, rng() * 6, 0],
        );
      }
      s.add("ball", greens[1], [0, 11.3, 0], [6, 2.4, 6]);
    },
    solids: [round(1.7, 9)],
  },
  mangrove: {
    draw(s, rng) {
      for (let i = 0; i < 8; i++) {
        const turn = (i / 8) * Math.PI * 2 + rng() * 0.3;
        s.within([0, 0, 0], [0, turn, 0], [1, 1, 1], () => {
          s.add(
            "tube",
            0x7a5a45,
            [0, -1.4, 1.15],
            [0.1, 2, 0.1],
            [-0.16, 0, 0],
          );
          s.add("tube", 0x7a5a45, [0, 0.5, 0.95], [0.1, 1, 0.1], [-1, 0, 0]);
        });
      }
      s.add("trunk", 0x7a5a45, [0, 0.7, 0], [0.3, 1.3, 0.3]);
      crown(s, rng, [0x4f8f55, 0x5c9c5e, 0x447f4b], 2.2, 1.15, 5);
    },
    solids: [round(1, 2)],
  },

  // Fields
  /** Vines on wires, in a row of 5 meters. */
  vineRow: {
    draw(s, rng) {
      for (const x of [-2.4, 0, 2.4]) {
        s.add("tube", WOOD, [x, -0.3, 0], [0.1, 1.6, 0.1]);
      }
      for (let i = 0; i < 9; i++) {
        const x = -2.3 + i * 0.57;
        s.add("trunk", 0x5f4a3a, [x, -0.2, 0], [0.12, 0.8, 0.12]);
        s.add(
          "ball",
          pick(rng, [0x7fa747, 0x6f973d, 0x8db554]),
          [x, 0.85, 0],
          [0.75, between(rng, 0.7, 0.95), 0.5],
          [0, rng() * 3, 0],
        );
        if (i % 2) {
          s.add(
            "spike",
            0x5b3a66,
            [x, 0.66, 0.24],
            [0.2, 0.34, 0.2],
            [Math.PI, 0, 0],
          );
        }
      }
    },
    solids: [block(5, 0.5, 1.2)],
  },
  /** Hops climb up strings between tall poles. */
  hopRow: {
    draw(s, rng) {
      for (const x of [-2.5, 0, 2.5]) {
        s.add("tube", DARK_WOOD, [x, -0.4, 0], [0.16, 5.2, 0.16]);
      }
      s.add("box", 0x6b6b6b, [0, 4.7, 0], [5.1, 0.04, 0.04]);
      for (let i = 0; i < 8; i++) {
        const x = -2.2 + i * 0.63;
        for (let j = 0; j < 6; j++) {
          s.add(
            "rock",
            pick(rng, [0x6f9f45, 0x7fb04f, 0x8fbd5c]),
            [
              x + between(rng, -0.08, 0.08),
              0.3 + j * 0.76,
              between(rng, -0.1, 0.1),
            ],
            [between(rng, 0.5, 0.72), 1.05, 0.6],
          );
        }
        s.add(
          "rock",
          0xbfd68a,
          [x + 0.2, between(rng, 2, 4), 0.25],
          [0.18, 0.26, 0.18],
        );
      }
    },
    solids: [block(5.2, 0.6, 4.5)],
  },
  tulipRow: {
    draw(s, rng, { color = 0xe2485a }) {
      s.add("box", 0x7a5f48, [0, -0.3, 0], [6, 0.38, 0.95]);
      for (let i = 0; i < 24; i++) {
        for (const z of [-0.24, 0.24]) {
          const x = -2.88 + i * 0.25 + between(rng, -0.05, 0.05);
          const tall = between(rng, 0.3, 0.42);
          s.add("spike", 0x5f9a4b, [x, 0.05, z], [0.14, tall, 0.1]);
          s.add("rock", color, [x, 0.14 + tall, z], [0.19, 0.25, 0.19]);
        }
      }
    },
  },
  /** Low purple crocuses, which saffron comes from. */
  crocusRow: {
    draw(s, rng) {
      s.add("box", 0xa37a52, [0, -0.3, 0], [6, 0.36, 0.8]);
      for (let i = 0; i < 20; i++) {
        const at = [-2.85 + i * 0.3, 0.05, between(rng, -0.22, 0.22)] as const;
        s.add("spike", 0x6f9c4f, [...at], [0.16, 0.2, 0.05]);
        s.add(
          "cone",
          pick(rng, [0x9a6fd0, 0x8a5fc4, 0xab83dc]),
          [at[0], 0.42, at[2]],
          [0.28, 0.26, 0.28],
          [Math.PI, 0, 0],
        );
        s.add("rock", 0xe0472f, [at[0], 0.42, at[2]], [0.07, 0.12, 0.07]);
      }
    },
  },
  /** A flooded field behind low dikes of mud. */
  ricePaddy: {
    draw(s, rng) {
      s.add("box", 0x7fb0b5, [0, -0.3, 0], [5, 0.42, 4]);
      for (const side of [-1, 1]) {
        s.add("box", 0x9a7a55, [0, -0.3, side * 2], [5.3, 0.6, 0.36]);
        s.add("box", 0x9a7a55, [side * 2.5, -0.3, 0], [0.36, 0.6, 4.3]);
      }
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 7; j++) {
          const at = [-2.05 + i * 0.52, 0.08, -1.55 + j * 0.52] as const;
          for (const lean of [-0.25, 0.25]) {
            s.add(
              "spike",
              pick(rng, [0x8cc04f, 0x9ccc5c]),
              [...at],
              [0.12, between(rng, 0.45, 0.65), 0.06],
              [lean, rng() * 3, lean],
            );
          }
        }
      }
    },
  },

  // Walls and posts
  /** A wall without mortar, 4 meters long. */
  dryWall: {
    draw(s, rng) {
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 8; i++) {
          s.add(
            "box",
            pick(rng, [0x9a968a, 0x8b877b, 0xa8a498]),
            [
              -1.8 + i * 0.52 - (row % 2) * 0.12,
              -0.25 + row * 0.38,
              between(rng, -0.04, 0.04),
            ],
            [0.52, 0.37, 0.5 - row * 0.06],
            [0, between(rng, -0.08, 0.08), 0],
          );
        }
      }
      for (let i = 0; i < 13; i++) {
        s.add(
          "box",
          pick(rng, [0x8b877b, 0x7f7b70]),
          [-2 + i * 0.33, 0.86, 0],
          [0.15, 0.32, 0.42],
          [0, 0, between(rng, -0.25, 0.25)],
        );
      }
    },
    solids: [block(4.2, 0.5, 1.1)],
  },
  woodFence: {
    draw(s, _rng, { color = 0x9a7a5a }) {
      for (const x of [-2, 0, 2]) {
        s.add("box", color, [x, -0.3, 0], [0.16, 1.4, 0.16]);
      }
      for (const y of [0.35, 0.8]) {
        s.add("box", color, [0, y, 0.05], [4.2, 0.13, 0.08]);
      }
    },
    solids: [block(4.2, 0.2, 1.05)],
  },
  /** A waymark with a yellow shell, on the way to Santiago. */
  shellPost: {
    draw(s) {
      s.add("box", 0xb5ad9c, [0, -0.3, 0], [0.55, 1.5, 0.36]);
      s.add("gable", 0xb5ad9c, [0, 1.2, 0], [0.55, 0.2, 0.36]);
      s.add("box", 0x2f5fa8, [0, 0.62, 0.17], [0.44, 0.44, 0.05]);
      for (let i = 0; i < 5; i++) {
        s.add(
          "box",
          0xf2c530,
          [0, 0.7, 0.21],
          [0.05, 0.28, 0.03],
          [0, 0, -0.9 + i * 0.45],
        );
      }
      s.add("box", 0xf2c530, [0, 0.28, 0.19], [0.3, 0.07, 0.03]);
      s.add(
        "box",
        0xf2c530,
        [0.1, 0.33, 0.19],
        [0.17, 0.06, 0.03],
        [0, 0, -0.7],
      );
      s.add(
        "box",
        0xf2c530,
        [0.1, 0.23, 0.19],
        [0.17, 0.06, 0.03],
        [0, 0, 0.7],
      );
    },
    solids: [round(0.35, 1.3)],
  },
  /** A Bavarian maypole, blue and white, with the signs of the trades. */
  maibaum: {
    draw(s, rng) {
      for (let i = 0; i < 20; i++) {
        s.add(
          "tube",
          i % 2 ? 0x3f7fc4 : WHITE,
          [0, -0.4 + i * 0.55, 0],
          [0.34, 0.56, 0.34],
        );
      }
      for (const [i, y] of [4, 5.6, 7.2].entries()) {
        const half = 1.9 - i * 0.35;
        s.add("box", DARK_WOOD, [0, y, 0], [half * 2, 0.1, 0.1]);
        for (const x of [
          -half * 0.85,
          -half * 0.42,
          half * 0.42,
          half * 0.85,
        ]) {
          s.add(
            "box",
            pick(rng, [0xd9483f, 0xf2c14e, 0x3f8f5a, 0x3f7fc4]),
            [x, y + 0.1, 0],
            [0.48, 0.55, 0.06],
          );
        }
      }
      for (const y of [8.8, 9.8]) {
        s.add(
          "ring",
          0x4f8f45,
          [0, y, 0],
          [1.7 - (y - 8.8) * 0.6, 2, 1.7 - (y - 8.8) * 0.6],
        );
      }
      s.add("cone", 0x3f7a42, [0, 10.4, 0], [1.1, 1.9, 1.1]);
    },
    solids: [round(0.3, 9)],
  },
  lamp: {
    draw(s) {
      s.add("tube", 0x33383b, [0, -0.3, 0], [0.12, 3.2, 0.12]);
      s.add("tube", 0x33383b, [0, -0.2, 0], [0.34, 0.6, 0.34]);
      s.add("box", 0xffedb8, [0, 2.9, 0], [0.34, 0.5, 0.34]);
      s.add("spike", 0x33383b, [0, 3.4, 0], [0.6, 0.35, 0.6], [0, 0.78, 0]);
    },
    solids: [round(0.2, 3)],
  },
  bench: {
    draw(s) {
      for (const x of [-0.7, 0.7]) {
        s.add("box", 0x3f4448, [x, -0.2, 0], [0.1, 0.62, 0.45]);
      }
      s.add("box", WOOD, [0, 0.4, 0], [1.8, 0.08, 0.5]);
      s.add("box", WOOD, [0, 0.6, -0.24], [1.8, 0.36, 0.07], [-0.15, 0, 0]);
    },
    solids: [block(1.8, 0.55, 0.5)],
  },
  bicycle: {
    draw(s, _rng, { color = 0xb5483a }) {
      const pole = (x0: number, y0: number, x1: number, y1: number) =>
        s.add(
          "tube",
          color,
          [x0, y0, 0],
          [0.07, Math.hypot(x1 - x0, y1 - y0), 0.07],
          [0, 0, -Math.atan2(x1 - x0, y1 - y0)],
        );
      for (const x of [-0.55, 0.55]) {
        s.add("ring", 0x2f2f2f, [x, 0.36, 0], [0.66, 0.35, 0.66], TUBE_TURN);
      }
      pole(-0.55, 0.36, -0.2, 0.85);
      pole(-0.55, 0.36, 0, 0.36);
      pole(0, 0.36, 0.42, 0.85);
      pole(-0.2, 0.85, 0.42, 0.85);
      pole(0, 0.36, -0.22, 0.95);
      pole(0.55, 0.36, 0.38, 1.05);
      s.add("box", 0x3a2a22, [-0.24, 0.95, 0], [0.3, 0.08, 0.14]);
      s.add("box", 0x2f2f2f, [0.36, 1.04, 0], [0.07, 0.06, 0.6]);
      s.add("box", 0xb58a55, [0.66, 0.78, 0], [0.34, 0.26, 0.4]);
    },
    solids: [block(1.5, 0.4, 0.95)],
  },
  barrels: {
    draw(s) {
      const barrel = (x: number, y: number) => {
        s.add("tube", 0x9a6b42, [x, y, -0.6], [0.95, 1.2, 0.95], TUBE_TURN);
        for (const z of [-0.45, 0.45]) {
          s.add("tube", 0x4b4b4b, [x, y, z - 0.08], [1, 0.1, 1], TUBE_TURN);
        }
      };
      barrel(-1, 0.48);
      barrel(0, 0.48);
      barrel(1, 0.48);
      barrel(-0.5, 1.3);
      barrel(0.5, 1.3);
    },
    solids: [block(3, 1.3, 1.8)],
  },

  // Boats
  /** An old wooden ship, with its sails down unless `accent` colors them. */
  ship: {
    draw(s, _rng, { color = 0x6b4630, accent }) {
      for (const side of [-1, 1]) {
        s.add(
          "box",
          color,
          [side * 0.85, -0.6, -0.3],
          [0.2, 1.6, 4.4],
          [0, 0, -side * 0.18],
        );
        s.add(
          "box",
          color,
          [side * 0.48, -0.5, 2.5],
          [0.2, 1.65, 1.9],
          [0, -side * 0.55, -side * 0.12],
        );
        s.add("box", WHITE, [side * 1.02, 0.72, -0.3], [0.14, 0.14, 4.4]);
      }
      s.add("box", color, [0, -0.5, -2.45], [1.75, 1.6, 0.2]);
      s.add("box", 0xa98d6d, [0, 0.45, 0], [1.7, 0.1, 5]);
      s.add("box", 0xc9a878, [0, 0.5, -1.4], [1.1, 0.75, 1.3]);
      s.add("tube", 0xc9a878, [0, 0.4, 0.8], [0.18, 5.6, 0.18]);
      s.add("tube", 0xc9a878, [0, 1.5, 0.75], [0.12, 3.2, 0.12], [-1.45, 0, 0]);
      s.add("tube", 0xc9a878, [0, 0.9, 2.9], [0.12, 1.9, 0.12], [1.25, 0, 0]);
      if (accent === undefined) {
        s.add(
          "tube",
          0xeadfc8,
          [0, 1.68, 0.6],
          [0.34, 2.8, 0.34],
          [-1.45, 0, 0],
        );
      } else {
        s.within([0, 1.7, 0.65], [0, Math.PI / 2, 0], [1, 1, 1], () => {
          s.add("gable", accent, [0.95, 0, 0], [2.8, 3.9, 0.07]);
        });
        s.within([0, 1.3, 1.95], [0, Math.PI / 2, 0], [1, 1, 1], () => {
          s.add("gable", WHITE, [-0.1, 0, 0], [1.9, 3, 0.06]);
        });
      }
    },
    solids: [block(2, 6, 0.9)],
  },
  /** A long and narrow boat for the English canals, painted with roses. */
  narrowboat: {
    draw(s, rng, { color = 0x2f5f4f, accent = 0xb5392f }) {
      s.add("box", 0x26292b, [0, -0.5, 0], [1.9, 0.95, 10]);
      s.add(
        "spike",
        0x26292b,
        [0, -0.5, 5],
        [1.9, 1, 1.6],
        [0, Math.PI / 4, 0],
      );
      s.add("box", color, [0, 0.45, -0.5], [1.55, 1.05, 7.2]);
      s.add("box", accent, [0, 1.45, -0.5], [1.7, 0.14, 7.4]);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const z = -3.3 + i * 1.85;
          s.add("box", 0xe9c34c, [side * 0.78, 0.68, z], [0.05, 0.6, 0.85]);
          s.add("box", 0x34495a, [side * 0.8, 0.74, z], [0.05, 0.48, 0.72]);
        }
        s.add("box", accent, [side * 0.79, 0.5, -0.5], [0.04, 0.12, 7.2]);
      }
      for (let i = 0; i < 7; i++) {
        s.add(
          "ball",
          pick(rng, [0xe2485a, 0xf2c14e, 0xffffff, 0x5f9447]),
          [between(rng, -0.5, 0.5), 1.75, -3 + i * 0.85],
          [0.36, 0.3, 0.36],
        );
      }
      s.add("tube", 0x26292b, [0.4, 1.5, 1.9], [0.2, 0.7, 0.2]);
    },
    solids: [block(1.9, 10.4, 1.5)],
  },
  /** A painted fishing boat, cut long and low. */
  pirogue: {
    draw(s, _rng, { color = 0xd9483f, accent = 0xf2c14e }) {
      for (const side of [-1, 1]) {
        s.add(
          "box",
          color,
          [side * 0.42, -0.05, 0],
          [0.1, 0.55, 4],
          [0, 0, -side * 0.3],
        );
        s.add(
          "box",
          accent,
          [side * 0.53, 0.38, 0],
          [0.1, 0.14, 4],
          [0, 0, -side * 0.3],
        );
        for (const end of [-1, 1]) {
          s.add(
            "box",
            color,
            [side * 0.22, 0.05, end * 2.55],
            [0.1, 0.55, 1.35],
            [-end * 0.22, -side * end * 0.33, 0],
          );
          s.add(
            "box",
            accent,
            [side * 0.24, 0.48, end * 2.55],
            [0.11, 0.14, 1.35],
            [-end * 0.22, -side * end * 0.33, 0],
          );
        }
      }
      s.add("box", 0x8a6d50, [0, -0.03, 0], [0.75, 0.08, 4.4]);
      for (const z of [-1.3, 0, 1.3]) {
        s.add("box", 0xd8b98a, [0, 0.32, z], [0.95, 0.07, 0.3]);
      }
    },
    solids: [block(1.1, 5.4, 0.5)],
  },
  /** A granite outcrop, as on top of a hill on Dartmoor. */
  granite: {
    draw(s, rng, { color = 0x9d9a92 }) {
      for (const [x, count] of [
        [-1.5, 3],
        [0.2, 5],
        [1.8, 3],
      ]) {
        for (let i = 0; i < count; i++) {
          s.add(
            "ball",
            color,
            [
              x + between(rng, -0.25, 0.25),
              0.2 + i * 0.62,
              between(rng, -0.3, 0.3),
            ],
            [between(rng, 1.9, 2.6), 0.85, between(rng, 1.7, 2.3)],
            [0, rng() * 6, between(rng, -0.06, 0.06)],
          );
        }
      }
      s.add("rock", STONE, [2.8, 0, 1.2], [1.2, 0.8, 1]);
    },
    solids: [round(1.2, 2.3, -1.5), round(1.2, 3.4, 0.2), round(1.2, 2.3, 1.8)],
  },
} satisfies Record<string, Prop>;
