import {
  DARK_WOOD,
  TUBE_TURN,
  arch,
  between,
  block,
  pick,
  roof,
  round,
  steps,
} from "./parts.ts";
import type { Prop, Solid } from "./parts.ts";
import type { Rng } from "./random.ts";
import { colorOf } from "./sculpt.ts";
import type { Sculpt, Vec3 } from "./sculpt.ts";

const WHITE = 0xf7f2e6;
const DARK = 0x3a332e;

/** Teeth along the top of a wall, around a rectangle. */
function crenels(
  s: Sculpt,
  hex: number,
  [x, y, z]: Vec3,
  width: number,
  depth: number,
  size = 0.45,
) {
  const along = (length: number, place: (at: number) => Vec3) => {
    const count = Math.max(2, Math.round(length / (size * 2)));
    for (let i = 0; i <= count; i++) {
      s.add("box", hex, place((i / count - 0.5) * (length - size)), [
        size,
        size * 1.1,
        size,
      ]);
    }
  };
  for (const side of [-1, 1]) {
    along(width, (at) => [x + at, y, z + (side * (depth - size)) / 2]);
    along(depth, (at) => [x + (side * (width - size)) / 2, y, z + at]);
  }
}

/** Teeth along the top of a round tower. */
function crownTeeth(s: Sculpt, hex: number, at: Vec3, radius: number) {
  const count = Math.max(6, Math.round(radius * 5));
  for (let i = 0; i < count; i++) {
    const turn = (i / count) * Math.PI * 2;
    s.add(
      "box",
      hex,
      [at[0] + Math.sin(turn) * radius, at[1], at[2] + Math.cos(turn) * radius],
      [0.42, 0.5, 0.3],
      [0, turn, 0],
    );
  }
}

/** The cross of lattice that turns on a windmill. */
function sails(s: Sculpt, reach: number, cloth: number) {
  for (let i = 0; i < 4; i++) {
    s.within([0, 0, 0], [0, 0, (i * Math.PI) / 2], [1, 1, 1], () => {
      s.add("box", DARK_WOOD, [0, 0, 0], [0.13, reach, 0.1]);
      s.add("box", cloth, [0.36, reach * 0.22, 0], [0.55, reach * 0.74, 0.04]);
      for (let j = 0; j < 5; j++) {
        s.add(
          "box",
          DARK_WOOD,
          [0.3, reach * (0.24 + j * 0.175), 0.03],
          [0.75, 0.05, 0.05],
        );
      }
    });
  }
  s.add("ball", DARK_WOOD, [0, 0, 0.05], [0.4, 0.4, 0.4]);
}

const BRIDGE_TOPS = arch(0.95, 2.15, 16);
const IRON_TOPS = arch(1.1, 3.2, 16);
const CHATEAU_ARCHES = 5;

/** A round tower with a pointed roof, as on a castle in France. */
function turretTower(
  s: Sculpt,
  wall: number,
  tip: number,
  at: Vec3,
  width: number,
  height: number,
) {
  s.add("tube", wall, at, [width, height, width]);
  s.add(
    "tube",
    wall,
    [at[0], at[1] + height - 0.5, at[2]],
    [width * 1.16, 0.5, width * 1.16],
  );
  s.add(
    "cone",
    tip,
    [at[0], at[1] + height, at[2]],
    [width * 1.35, width * 1.6, width * 1.35],
  );
  for (const turn of [0, Math.PI / 2, -Math.PI / 2]) {
    s.add(
      "box",
      DARK,
      [
        at[0] + Math.sin(turn) * width * 0.48,
        at[1] + height * 0.62,
        at[2] + Math.cos(turn) * width * 0.48,
      ],
      [0.3, 0.7, 0.1],
      [0, turn, 0],
    );
  }
}

const rockFoot = (s: Sculpt, rng: Rng, color: number, reach: number) => {
  for (let i = 0; i < 14; i++) {
    const turn = (i / 14) * Math.PI * 2;
    s.add(
      "rock",
      color,
      [
        Math.cos(turn) * reach * between(rng, 0.8, 1.05),
        between(rng, -0.6, 0.3),
        Math.sin(turn) * reach * between(rng, 0.7, 0.95),
      ],
      [between(rng, 2, 3.2), between(rng, 1.6, 2.8), between(rng, 2, 3)],
      [rng(), rng() * 6, rng()],
    );
  }
};

export const LANDMARKS = {
  /** A white windmill of La Mancha. */
  windmill: {
    draw(s, _rng, { color = 0x2f2c2b }) {
      s.add("tube", 0xa79c88, [0, -1, 0], [4, 1.35, 4]);
      s.add("tube", WHITE, [0, 0.3, 0], [3.5, 4.5, 3.5]);
      s.add("tube", 0x4f7fb5, [0, 0.3, 0], [3.56, 0.5, 3.56]);
      s.add("cone", color, [0, 4.75, 0], [4.1, 2, 4.1]);
      s.add("box", 0x4f7fb5, [0, 0.35, 1.7], [0.95, 1.8, 0.16]);
      for (const turn of [-1, -0.35, 0.35, 1, 2, 4]) {
        s.add(
          "box",
          DARK,
          [Math.sin(turn) * 1.72, 3.9, Math.cos(turn) * 1.72],
          [0.3, 0.36, 0.1],
          [0, turn, 0],
        );
      }
      s.add("tube", DARK_WOOD, [0, 5.1, 1], [0.24, 1.5, 0.24], TUBE_TURN);
      // The pole at the back, to turn the cap into the wind
      s.add("tube", DARK_WOOD, [0, 0, -4.3], [0.16, 5.6, 0.16], [0.6, 0, 0]);
    },
    spin: {
      at: [0, 5.1, 2.45],
      speed: 2.4,
      draw: (s) => sails(s, 3.9, 0xe9dfc8),
    },
    solids: [round(1.95, 5)],
  },
  /** A thatched Dutch mill, which pumped the water out of a polder. */
  polderMill: {
    draw(s, _rng, { color = 0x85694a }) {
      s.add("tube", 0x9a5340, [0, -1, 0], [4.4, 2.3, 4.4]);
      s.add("trunk", color, [0, 1.3, 0], [4.5, 5, 4.5]);
      s.add("tube", 0x7a5235, [0, 1.25, 0], [6.2, 0.14, 6.2]);
      for (let i = 0; i < 14; i++) {
        const turn = (i / 14) * Math.PI * 2;
        s.add(
          "box",
          WHITE,
          [Math.sin(turn) * 3, 1.35, Math.cos(turn) * 3],
          [0.08, 0.7, 0.08],
        );
        s.add(
          "box",
          WHITE,
          [Math.sin(turn) * 3, 2, Math.cos(turn) * 3],
          [1.36, 0.08, 0.08],
          [0, turn, 0],
        );
      }
      s.add("ball", 0x5f4a38, [0, 6.5, -0.1], [3.2, 2, 3.6]);
      s.add("box", 0x3f6f5a, [0, 6, 1.5], [1.1, 1, 0.24]);
      s.add("tube", DARK_WOOD, [0, 6.5, 1.3], [0.26, 1, 0.26], TUBE_TURN);
      s.add("box", 0x3f6f5a, [0, 0, 2.15], [0.95, 1.15, 0.16]);
      for (const turn of [-0.5, 0.5, 1.6, -1.6]) {
        s.add(
          "box",
          WHITE,
          [Math.sin(turn) * 1.95, 2.8, Math.cos(turn) * 1.95],
          [0.6, 0.7, 0.2],
          [0, turn, 0],
        );
      }
    },
    spin: {
      at: [0, 6.5, 2.5],
      speed: 3,
      draw: (s) => sails(s, 5, 0xd9c7a6),
    },
    solids: [round(2.25, 6)],
  },
  /** A wind turbine. Put it in the sea. */
  turbine: {
    draw(s) {
      s.add("tube", 0xe3c04a, [0, -4, 0], [1, 5, 1]);
      s.add("trunk", 0xf3f5f5, [0, 1, 0], [0.95, 12, 0.95]);
      s.add("box", 0xf3f5f5, [0, 12.8, -0.3], [0.75, 0.75, 1.9]);
    },
    spin: {
      at: [0, 13.2, 0.85],
      speed: 7,
      draw(s) {
        s.add("ball", 0xe4e8e8, [0, 0, 0], [0.7, 0.7, 0.7]);
        for (let i = 0; i < 3; i++) {
          s.within([0, 0, 0], [0, 0, (i * Math.PI * 2) / 3], [1, 1, 1], () =>
            s.add("spike", 0xf7f9f9, [0, 0.1, 0], [0.75, 6.2, 0.16]),
          );
        }
      },
    },
    solids: [round(0.6, 12)],
  },
  windpump: {
    draw(s) {
      const metal = 0x9aa0a2;
      for (const x of [-1, 1]) {
        for (const z of [-1, 1]) {
          s.add(
            "box",
            metal,
            [x * 0.95, -0.3, z * 0.95],
            [0.12, 6.9, 0.12],
            [-z * 0.13, 0, x * 0.13],
          );
        }
      }
      for (const [i, y] of [1, 2.6, 4.2].entries()) {
        const half = 1.6 - i * 0.42;
        for (const side of [-1, 1]) {
          s.add("box", metal, [0, y, (side * half) / 2], [half, 0.07, 0.07]);
          s.add("box", metal, [(side * half) / 2, y, 0], [0.07, 0.07, half]);
        }
      }
      s.add("box", 0xb5483a, [0, 6.1, -1.5], [0.06, 1, 1.3]);
      s.add("box", metal, [0, 6.5, -0.6], [0.1, 0.1, 1.6]);
      s.add("tube", 0xa7b0b0, [2.7, -0.2, 0.8], [2.6, 1, 2.6]);
      s.add("tube", 0x5fa3b5, [2.7, 0.66, 0.8], [2.3, 0.18, 2.3]);
    },
    spin: {
      at: [0, 6.55, 0.4],
      speed: 14,
      draw(s) {
        for (let i = 0; i < 14; i++) {
          s.within([0, 0, 0], [0, 0, (i * Math.PI) / 7], [1, 1, 1], () =>
            s.add(
              "box",
              0xd0d4d4,
              [0, 0.35, 0],
              [0.34, 1.25, 0.04],
              [0, 0.5, 0],
            ),
          );
        }
        s.add("ball", 0xb5483a, [0, 0, 0], [0.35, 0.35, 0.35]);
      },
    },
    solids: [block(2, 2, 6), round(1.35, 0.95, 2.7, 0.8)],
  },

  /** A castle on a rock. Without an accent, its towers have no roofs. */
  castle: {
    draw(s, rng, { color = 0xc4a574, accent }) {
      rockFoot(s, rng, 0x9a8f7c, 6.4);
      const towers: [number, number, number, number][] = [
        [-4.6, 3.6, 2.6, 5],
        [4.6, 3.6, 2.6, 5],
        [-4.6, -3.6, 2.8, 6],
        [4.6, -3.6, 2.6, 5.4],
      ];
      for (const side of [-1, 1]) {
        s.add("box", color, [0, -1, side * 3.6], [9.2, 4.6, 0.9]);
        s.add("box", color, [side * 4.6, -1, 0], [0.9, 4.6, 7.2]);
      }
      crenels(s, color, [0, 3.6, 0], 10, 8);
      s.add("box", color, [-0.6, -1, -1], [4.2, 8, 3.6]);
      if (accent === undefined) crenels(s, color, [-0.6, 7, -1], 4.3, 3.7);
      else roof(s, accent, [-0.6, 7, -1], [4.2, 2.2, 3.6], color);
      for (const [x, z, width, height] of towers) {
        if (accent === undefined) {
          s.add("tube", color, [x, -1, z], [width, height + 1, width]);
          crownTeeth(s, color, [x, height, z], width / 2 - 0.1);
        } else {
          turretTower(s, color, accent, [x, -1, z], width, height + 1);
        }
      }
      s.add("box", DARK, [0, 0, 4.03], [1.7, 2, 0.1]);
      s.add("tube", DARK, [0, 2, 4.03], [1.7, 0.1, 1.7], TUBE_TURN);
      for (const x of [-1.6, 0.4]) {
        s.add("box", DARK, [x, 5, 0.82], [0.45, 0.95, 0.06]);
      }
    },
    solids: [block(11, 9, 8)],
  },
  /** Neuschwanstein, more or less. */
  fairyCastle: {
    draw(s, rng) {
      const wall = 0xf4efe4;
      const slate = 0x5f7689;
      rockFoot(s, rng, 0x97958f, 5.2);
      s.add("box", wall, [0.4, -1, 0], [8, 7, 3.4]);
      roof(s, slate, [0.4, 6, 0], [8, 2.5, 3.4], wall);
      s.add("box", wall, [-4.6, -1, 0.6], [3, 4.8, 4]);
      roof(s, slate, [-4.6, 3.8, 0.6], [3, 1.6, 4], wall);
      s.add("box", 0xb5664c, [-6.6, -1, 0.9], [1.6, 4.4, 3.4]);
      crenels(s, 0xb5664c, [-6.6, 3.4, 0.9], 1.7, 3.5, 0.4);
      turretTower(s, wall, slate, [1.2, -1, 2.1], 1.5, 11);
      turretTower(s, wall, slate, [-2.9, -1, -1.6], 1.9, 13.5);
      turretTower(s, wall, slate, [4.5, -1, 1.5], 1.2, 8.6);
      turretTower(s, wall, slate, [4.5, -1, -1.5], 1.2, 8.6);
      for (const y of [1.2, 2.9, 4.6]) {
        for (let i = 0; i < 5; i++) {
          const x = -1.7 + i * 1.25;
          if (Math.abs(x - 1.2) < 0.8) continue;
          s.add("box", DARK, [x, y, 1.72], [0.42, 0.85, 0.06]);
        }
      }
    },
    solids: [block(13, 5.5, 9, -0.9, 0.2)],
  },
  /** A white château that crosses its river on arches, 20 meters long. */
  chateau: {
    draw(s) {
      const wall = 0xf1e8d6;
      const slate = 0x58697a;
      const span = 15 / CHATEAU_ARCHES;
      for (let i = 0; i <= CHATEAU_ARCHES; i++) {
        s.add("box", 0xd9cdb6, [-10 + i * span, -3, 0], [0.9, 4.7, 4.4]);
        s.add("tube", 0xd9cdb6, [-10 + i * span, -3, 2.2], [0.95, 4.2, 0.95]);
      }
      for (let i = 0; i < CHATEAU_ARCHES; i++) {
        // The top of each arch, from blocks that lean toward each other
        for (const side of [-1, 1]) {
          s.add(
            "box",
            0xd9cdb6,
            [-10 + (i + 0.5) * span + side * 0.8, 1, 0],
            [0.5, 1.1, 4.2],
            [0, 0, side * 0.75],
          );
        }
      }
      s.add("box", wall, [-2.5, 1.65, 0], [16, 3.4, 3.8]);
      s.add("box", 0xd9cdb6, [-2.5, 3.2, 0], [16.1, 0.14, 3.95]);
      roof(s, slate, [-2.5, 5.05, 0], [15.6, 1.9, 3.8], wall);
      for (let i = 0; i < 10; i++) {
        const x = -9.6 + i * 1.5;
        for (const y of [2, 3.6]) {
          s.add("box", WHITE, [x, y, 1.9], [0.72, 1.05, 0.08]);
          s.add("box", 0x3c4f5f, [x, y + 0.08, 1.94], [0.5, 0.88, 0.08]);
        }
        if (i % 2) s.add("gable", wall, [x, 5.1, 1.6], [1.1, 1.1, 0.8]);
      }
      // The older house at the end of the gallery
      s.add("box", wall, [8.4, -3, 0], [6.2, 10, 6.4]);
      s.add("box", 0xd9cdb6, [8.4, 6.9, 0], [6.5, 0.2, 6.7]);
      roof(s, slate, [8.4, 7.1, 0], [5.8, 3.1, 6.2], wall);
      for (const x of [5.4, 11.4]) {
        for (const z of [-3.1, 3.1]) {
          turretTower(s, wall, slate, [x, 2.4, z], 1.5, 5.4);
        }
      }
      for (const y of [2, 4.5]) {
        for (const x of [7.2, 9.6]) {
          s.add("box", WHITE, [x, y, 3.2], [0.95, 1.5, 0.08]);
          s.add("box", 0x3c4f5f, [x, y + 0.1, 3.24], [0.7, 1.28, 0.08]);
        }
      }
      s.add("box", DARK_WOOD, [11.55, 1.2, 0], [0.1, 2.1, 1.2]);
      for (const x of [-7, 0.5, 7, 10]) {
        s.add("box", 0xd9cdb6, [x, 6.5, -0.7], [0.55, 2.6, 0.55]);
      }
    },
    solids: [block(17, 4.4, 7, -2.5), block(6.6, 6.8, 9, 8.4)],
  },

  /** A tower at the mouth of a river, with lookouts on its corners. */
  belemTower: {
    draw(s) {
      const stone = 0xeee3cb;
      const shade = 0xd9ccb0;
      s.add("box", stone, [0, -3, 2.6], [7.4, 5, 6.4]);
      s.add("box", shade, [0, 1.3, 2.6], [7.6, 0.2, 6.6]);
      crenels(s, stone, [0, 2, 2.6], 7.5, 6.5, 0.55);
      s.add("box", stone, [0, -3, -2], [4.9, 11.2, 4.5]);
      for (const y of [3.4, 5.9]) {
        s.add("box", shade, [0, y, -2], [5.1, 0.2, 4.7]);
      }
      crenels(s, stone, [0, 8.2, -2], 5, 4.6, 0.5);
      s.add("box", stone, [0, 8.2, -2], [3.1, 1.9, 2.8]);
      crenels(s, stone, [0, 10.1, -2], 3.2, 2.9, 0.4);
      // The balcony, and a round lookout on every corner
      s.add("box", shade, [0, 3.6, 0.6], [3.4, 0.18, 1]);
      for (let i = 0; i < 6; i++) {
        s.add("tube", stone, [-1.5 + i * 0.6, 3.75, 1], [0.14, 1.5, 0.14]);
      }
      s.add("box", stone, [0, 5.1, 0.6], [3.4, 0.35, 1]);
      const lookout = (x: number, y: number, z: number, size: number) => {
        s.add("cone", shade, [x, y, z], [size, size, size], [Math.PI, 0, 0]);
        s.add("tube", stone, [x, y, z], [size, 1.1, size]);
        s.add(
          "ball",
          stone,
          [x, y + 1.15, z],
          [size * 1.05, size, size * 1.05],
        );
      };
      for (const x of [-1, 1]) {
        lookout(x * 3.6, 1.8, 5.7, 1);
        lookout(x * 3.6, 1.8, -0.4, 1);
        for (const z of [-4.2, 0.2]) lookout(x * 2.4, 7.6, z, 0.95);
      }
      for (let i = 0; i < 5; i++) {
        s.add("box", DARK, [-2.6 + i * 1.3, 0.35, 5.81], [0.5, 0.5, 0.06]);
      }
      for (const x of [-1.2, 1.2]) {
        s.add("box", DARK, [x, 6.4, 0.27], [0.5, 1, 0.06]);
      }
    },
    solids: [block(7.6, 6.6, 3, 0, 2.6), block(5, 4.6, 9, 0, -2)],
  },
  /** The White Tower on the waterfront of Thessaloniki. */
  whiteTower: {
    draw(s) {
      const stone = 0xefe6d2;
      s.add("tube", 0xcabfa9, [0, -2, 0], [7.4, 2.5, 7.4]);
      s.add("tube", stone, [0, 0.4, 0], [6.6, 9.2, 6.6]);
      s.add("tube", 0xd8ccb4, [0, 8.5, 0], [6.9, 0.35, 6.9]);
      crownTeeth(s, stone, [0, 9.55, 0], 3.1);
      s.add("tube", stone, [0, 9.6, 0], [3.7, 2.6, 3.7]);
      crownTeeth(s, stone, [0, 12.2, 0], 1.65);
      for (const [i, y] of [2.6, 4.7, 6.8].entries()) {
        for (let j = 0; j < 6; j++) {
          const turn = (j / 6) * Math.PI * 2 + i * 0.4 + 0.3;
          s.add(
            "box",
            DARK,
            [Math.sin(turn) * 3.2, y, Math.cos(turn) * 3.2],
            [0.42, 0.75, 0.2],
            [0, turn, 0],
          );
        }
      }
      s.add("box", DARK_WOOD, [0, 0.3, 3.2], [1.1, 1.9, 0.24]);
      s.add("box", 0xd8ccb4, [0, -0.5, 3.9], [2, 0.75, 1]);
    },
    solids: [round(3.7, 0.5), round(3.35, 10), block(2, 1, 0.25, 0, 3.9)],
  },
  /** The belfry on the market square in Bruges. */
  belfry: {
    draw(s) {
      const brick = 0xb98a5c;
      const pale = 0xdcc79f;
      for (const side of [-1, 1]) {
        s.add("box", brick, [side * 4, -1, 0], [4.2, 5, 4.6]);
        s.within([side * 4, 4, 0], [0, 0, 0], [1, 1, 1], () =>
          roof(s, 0x7d4a3a, [0, 0, 0], [3.8, 1.9, 4.6], brick),
        );
        for (let i = 0; i < 3; i++) {
          s.add("box", pale, [side * (2.9 + i * 1.1), 1, 2.3], [0.55, 2, 0.08]);
          s.add(
            "box",
            DARK,
            [side * (2.9 + i * 1.1), 1.1, 2.33],
            [0.36, 1.75, 0.08],
          );
        }
      }
      s.add("box", brick, [0, -1, 0], [4, 9.6, 4]);
      s.add("box", pale, [0, 8.5, 0], [4.3, 0.3, 4.3]);
      for (const x of [-1.9, 1.9]) {
        for (const z of [-1.9, 1.9]) {
          s.add("tube", brick, [x, 7.6, z], [0.75, 2.2, 0.75]);
          s.add("cone", pale, [x, 9.8, z], [0.75, 1.1, 0.75]);
        }
      }
      s.add("box", brick, [0, 8.7, 0], [3.1, 4, 3.1]);
      s.add("box", pale, [0, 12.6, 0], [3.4, 0.25, 3.4]);
      s.add("tube", brick, [0, 12.8, 0], [2.7, 3.5, 2.7]);
      for (let i = 0; i < 8; i++) {
        const turn = (i / 8) * Math.PI * 2 + 0.39;
        s.add(
          "box",
          DARK,
          [Math.sin(turn) * 1.24, 13.2, Math.cos(turn) * 1.24],
          [0.5, 2.4, 0.16],
          [0, turn, 0],
        );
      }
      crownTeeth(s, pale, [0, 16.3, 0], 1.25);
      for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
        s.within([0, 0, 0], [0, turn, 0], [1, 1, 1], () => {
          s.add("box", DARK, [-0.75, 4.2, 2], [0.6, 2.8, 0.06]);
          s.add("box", DARK, [0.75, 4.2, 2], [0.6, 2.8, 0.06]);
          s.add("tube", 0x2f4f7f, [0, 10.7, 1.55], [2, 0.1, 2], TUBE_TURN);
          s.add("box", 0xe9c34c, [0, 10.7, 1.66], [0.1, 0.8, 0.05]);
          s.add("box", 0xe9c34c, [0.25, 10.66, 1.66], [0.5, 0.1, 0.05]);
        });
      }
      s.add("box", DARK, [0, 0, 2], [1.5, 2.2, 0.1]);
      s.add("tube", DARK, [0, 2.2, 2], [1.5, 0.1, 1.5], TUBE_TURN);
    },
    solids: [block(12.2, 4.7, 7), block(4.1, 4.1, 14)],
  },
  /** The roofless tower on Glastonbury Tor. Its arches are open. */
  torTower: {
    draw(s) {
      const stone = 0xb5a684;
      for (const x of [-1.35, 1.35]) {
        for (const z of [-1.35, 1.35]) {
          s.add("box", stone, [x, -1, z], [1, 9.4, 1]);
          s.add("box", 0xa39575, [x * 1.3, -1, z * 1.3], [0.55, 6.5, 0.55]);
          s.add("spike", stone, [x, 8.4, z], [0.75, 0.9, 0.75], [0, 0.78, 0]);
        }
      }
      for (const side of [-1, 1]) {
        s.add("box", stone, [0, 2.9, side * 1.35], [2, 5.1, 0.8]);
        s.add("box", stone, [side * 1.35, -1, 0], [0.8, 9, 2]);
        for (const y of [3.5, 5.9]) {
          s.add("box", DARK, [0, y, side * 1.72], [0.75, 1.5, 0.12]);
          s.add("box", DARK, [side * 1.72, y, 0], [0.12, 1.5, 0.75]);
        }
      }
      crenels(s, stone, [0, 8, 0], 3.7, 3.7, 0.4);
    },
    solids: [block(1.1, 3.9, 8, -1.4), block(1.1, 3.9, 8, 1.4)],
  },
  /** An Irish round tower. The door is high above the ground. */
  roundTower: {
    draw(s, rng) {
      const stone = [0x9f9a8d, 0x93907f, 0xaaa597];
      for (let i = 0; i < 12; i++) {
        const width = 2.7 - i * 0.05;
        s.add(
          "tube",
          pick(rng, stone),
          [0, -1 + i, 0],
          [width, 1.02, width],
          [0, i, 0],
        );
      }
      s.add("cone", 0x8a8778, [0, 11, 0], [2.5, 2.1, 2.5]);
      s.add("box", DARK, [0, 2.6, 1.2], [0.6, 1.3, 0.2]);
      for (const [y, turn] of [
        [5, 1.2],
        [7, -1],
        [9.7, 0],
        [9.7, Math.PI / 2],
        [9.7, -Math.PI / 2],
      ]) {
        s.add(
          "box",
          DARK,
          [Math.sin(turn) * 1.05, y, Math.cos(turn) * 1.05],
          [0.36, 0.7, 0.3],
          [0, turn, 0],
        );
      }
    },
    solids: [round(1.4, 12)],
  },
  highCross: {
    draw(s, rng) {
      const stone = 0xa39f92;
      s.add("trunk", stone, [0, -0.4, 0], [2, 1.2, 1.7], [0, 0.4, 0]);
      s.add("box", stone, [0, 0.7, 0], [0.62, 3.7, 0.42]);
      s.add("box", stone, [0, 2.9, 0], [1.95, 0.55, 0.42]);
      s.add("ring", stone, [0, 3.17, 0], [1.5, 2.2, 1.5], TUBE_TURN);
      s.add("gable", stone, [0, 4.35, 0], [0.9, 0.4, 0.55]);
      for (let i = 0; i < 4; i++) {
        s.add("box", 0x8b877a, [0, 0.95 + i * 0.62, 0.2], [0.42, 0.42, 0.06]);
      }
      s.add("ball", 0x8b877a, [0, 3.17, 0.22], [0.5, 0.5, 0.14]);
      for (const x of [-0.65, 0.65]) {
        s.add("box", 0x8b877a, [x, 3, 0.2], [0.42, 0.34, 0.06]);
      }
      s.add(
        "ball",
        0x7f9a55,
        [between(rng, -0.6, 0.6), 0.2, 0.7],
        [0.5, 0.2, 0.3],
      );
    },
    solids: [round(0.95, 4)],
  },
  /** The passage tomb at Newgrange: a round mound with a wall of quartz. */
  passageTomb: {
    draw(s, rng) {
      s.within([0, 0, 0], [0, 0, 0], [1, 1, 1], () => {
        s.add("tube", 0x8f8a7d, [0, -1, -0.5], [17, 2.4, 15]);
        s.add("orb", 0x7fae55, [0, 1.3, -0.5], [17.6, 5, 15.6]);
      });
      // White stones along the front, and big carved ones at their feet
      for (let i = 0; i < 34; i++) {
        const turn = (i / 33 - 0.5) * 2.5;
        const at = (out: number): [number, number] => [
          Math.sin(turn) * out * 1.06,
          -0.5 + Math.cos(turn) * out * 0.94,
        ];
        if (Math.abs(turn) > 0.13) {
          const [x, z] = at(8.35);
          for (let j = 0; j < 4; j++) {
            s.add(
              "box",
              pick(rng, [0xf6f3ec, 0xebe7dd, 0xf9f7f2, 0xb5b2ab]),
              [x, j * 0.55 - 0.1, z],
              [0.72, 0.58, 0.5],
              [0, turn, between(rng, -0.05, 0.05)],
            );
          }
        }
        if (i % 2 === 0) {
          const [x, z] = at(8.85);
          s.add("rock", 0x8d897e, [x, 0.1, z], [1.4, 1, 0.75], [0, turn, 0]);
        }
      }
      // The entrance, and the gap above it that lets the sun in
      s.add("box", 0x26211d, [0, -0.2, 7.3], [1.1, 1.75, 0.5]);
      for (const x of [-0.72, 0.72]) {
        s.add("box", 0x8d897e, [x, -0.2, 7.45], [0.36, 1.9, 0.5]);
      }
      s.add("box", 0x8d897e, [0, 1.6, 7.45], [1.9, 0.28, 0.6]);
      s.add("box", 0x26211d, [0, 1.88, 7.35], [0.95, 0.35, 0.5]);
      s.add("box", 0x8d897e, [0, 2.2, 7.4], [1.5, 0.24, 0.6]);
      // The carved stone in front of it
      s.add("ball", 0x9a968a, [0, 0.35, 8.7], [3, 1.2, 0.8]);
      for (const [x, y] of [
        [-0.85, 0.45],
        [-0.3, 0.5],
        [0.45, 0.45],
        [1, 0.4],
      ]) {
        s.add("ring", 0x6f6b61, [x, y, 9.04], [0.42, 0.4, 0.42], TUBE_TURN);
        s.add("ring", 0x6f6b61, [x, y, 9.06], [0.2, 0.3, 0.2], TUBE_TURN);
      }
    },
    solids: [round(8.3, 4, 0, -0.9), block(3, 0.7, 0.9, 0, 8.7)],
  },
  /** A tall church of the 9th century, from before the Romanesque. */
  naranco: {
    draw(s) {
      const stone = 0xd9bf8e;
      s.add("box", 0xc2a877, [0, -1, 0], [5.2, 2.6, 9]);
      s.add("box", stone, [0, 1.6, 0], [4.8, 4.4, 8.6]);
      s.within([0, 6, 0], [0, Math.PI / 2, 0], [1, 1, 1], () =>
        roof(s, 0xb9684a, [0, 0, 0], [8.5, 1.7, 4.9], stone),
      );
      for (let i = 0; i < 6; i++) {
        for (const side of [-1, 1]) {
          s.add(
            "box",
            0xc2a877,
            [side * 2.5, -1, -3.7 + i * 1.48],
            [0.4, 6.4, 0.45],
          );
        }
      }
      // Three arches open onto a balcony
      for (const x of [-1.25, 0, 1.25]) {
        const tall = x === 0 ? 1.75 : 1.45;
        s.add("box", DARK, [x, 2.1, 4.3], [0.85, tall, 0.06]);
        s.add(
          "tube",
          DARK,
          [x, 2.1 + tall, 4.3],
          [0.85, 0.06, 0.85],
          TUBE_TURN,
        );
        s.add("box", DARK, [x * 0.45, 5.1, 4.3], [0.3, 0.7, 0.06]);
      }
      for (const x of [-1.85, -0.62, 0.62, 1.85]) {
        s.add("tube", 0xefe0bd, [x, 2, 4.36], [0.22, 1.7, 0.22]);
      }
      s.add("box", 0xc2a877, [0, 1.55, 4.5], [4.9, 0.3, 0.6]);
      // The stairs to the door in the side
      for (let i = 0; i < 5; i++) {
        s.add(
          "box",
          0xc2a877,
          [3, -1, 1.6 - i * 0.5],
          [1.3, 1.3 + i * 0.33, 0.52],
        );
      }
      s.add("box", DARK_WOOD, [2.44, 1.65, -0.9], [0.1, 1.9, 0.95]);
    },
    solids: [
      block(5.4, 9.1, 7),
      ...[0, 1, 2, 3, 4].map((i) =>
        block(1.3, 0.52, 0.3 + i * 0.33, 3, 1.6 - i * 0.5),
      ),
    ],
  },
  /** A gate in a city wall, to walk through. */
  moorGate: {
    draw(s, _rng, { color = 0xf3e9d2, accent = 0x3f8f6a }) {
      for (const side of [-1, 1]) {
        s.add("box", color, [side * 2.5, -1, 0], [2.6, 5.4, 2]);
        s.add("box", color, [side * 6, -1, 0], [4.6, 4, 1]);
        crenels(s, color, [side * 6, 3, 0], 4.6, 1, 0.42);
        s.add("box", accent, [side * 1.24, 0, 0], [0.1, 2.5, 2.06]);
      }
      s.add("box", color, [0, 3.3, 0], [2.6, 1.1, 2]);
      // Corners that round the opening off into a horseshoe
      for (const side of [-1, 1]) {
        s.add(
          "box",
          color,
          [side * 1, 2.8, 0],
          [0.8, 0.8, 1.96],
          [0, 0, side * 0.78],
        );
        for (let i = 0; i < 7; i++) {
          const turn = (i / 6) * Math.PI;
          s.add(
            "box",
            i % 2 ? accent : 0xe2c98f,
            [Math.cos(turn) * 1.36, 2.5 + Math.sin(turn) * 1.1, side * 1.02],
            [0.42, 0.42, 0.08],
            [0, 0, turn],
          );
        }
      }
      crenels(s, color, [0, 4.4, 0], 7.6, 2, 0.5);
      for (const side of [-1, 1]) {
        s.add("box", accent, [0, 4.1, side * 1.02], [7.4, 0.16, 0.08]);
      }
    },
    solids: [
      block(2.6, 2, 5, -2.5),
      block(2.6, 2, 5, 2.5),
      block(4.6, 1, 4, -6),
      block(4.6, 1, 4, 6),
    ],
  },
  /** A long hall of columns, around the springs of a spa. */
  colonnade: {
    draw(s, rng) {
      const stone = 0xeee2c8;
      const shade = 0xd6c8aa;
      s.add("box", shade, [0, -1, 0], [17, 1.3, 5.4]);
      s.add("box", shade, [0, -1, 3], [5, 1.15, 0.9]);
      s.add("box", stone, [0, 0.3, -2.3], [16.4, 3.6, 0.4]);
      for (let i = 0; i < 13; i++) {
        const x = -7.8 + i * 1.3;
        for (const z of i % 2 ? [2.1] : [2.1, -0.2]) {
          s.add("box", shade, [x, 0.3, z], [0.56, 0.22, 0.56]);
          s.add("tube", stone, [x, 0.5, z], [0.4, 3, 0.4]);
          s.add("box", shade, [x, 3.5, z], [0.6, 0.3, 0.6]);
        }
      }
      s.add("box", stone, [0, 3.8, 0], [16.8, 0.75, 5.2]);
      s.add("box", shade, [0, 4.5, 0], [17.2, 0.16, 5.6]);
      for (let i = 0; i < 25; i++) {
        s.add("tube", stone, [-8.2 + i * 0.68, 4.6, 2.5], [0.18, 0.5, 0.18]);
      }
      s.add("box", shade, [0, 5.1, 2.5], [17, 0.12, 0.3]);
      // Statues along the roof
      for (let i = 0; i < 6; i++) {
        s.add(
          "trunk",
          0xbdb095,
          [-7.5 + i * 3, 5.2, 2.5],
          [0.5, 1, 0.45],
          [0, rng() * 6, 0],
        );
        s.add("ball", 0xbdb095, [-7.5 + i * 3, 6.35, 2.5], [0.32, 0.36, 0.32]);
      }
      // The spring bubbles up in a bowl
      for (const x of [-4.5, 0, 4.5]) {
        s.add("trunk", 0xb5936a, [x, 0.3, 0.9], [0.9, 0.75, 0.9]);
        s.add("tube", 0xcfe9ee, [x, 0.98, 0.9], [0.72, 0.1, 0.72]);
        s.add("cone", 0xeaf6f8, [x, 1.05, 0.9], [0.25, 0.5, 0.25]);
      }
    },
    solids: [
      block(17, 5.4, 0.3),
      block(5, 0.9, 0.16, 0, 3),
      block(16.4, 0.4, 4, 0, -2.3),
      ...Array.from({ length: 13 }, (_, i) =>
        round(0.24, 4, -7.8 + i * 1.3, 2.1),
      ),
      ...Array.from({ length: 7 }, (_, i) =>
        round(0.24, 4, -7.8 + i * 2.6, -0.2),
      ),
      ...[-4.5, 0, 4.5].map((x) => round(0.45, 1.3, x, 0.9)),
    ],
  },
  /** A hot spring that shoots up, with steam around it. */
  geyser: {
    draw(s, rng) {
      s.add("tube", 0xd6c8aa, [0, -0.5, 0], [3.6, 1, 3.6]);
      s.add("tube", 0x9fd3dc, [0, 0.35, 0], [3.1, 0.2, 3.1]);
      s.add("rock", 0xb5805a, [0, 0.5, 0], [1.4, 0.7, 1.3]);
      for (let i = 0; i < 9; i++) {
        s.add(
          "spike",
          pick(rng, [0xe6f6f9, 0xffffff, 0xcdebf1]),
          [0, 0.6, 0],
          [0.34, between(rng, 2.6, 5), 0.34],
          [between(rng, -0.1, 0.1), rng() * 3, between(rng, -0.1, 0.1)],
        );
      }
      for (let i = 0; i < 9; i++) {
        // Steam, which drifts off to one side
        const size = 0.35 + i * 0.11;
        s.add(
          "rock",
          0xeef5f6,
          [
            0.2 + i * 0.26 + between(rng, -0.3, 0.3),
            4 + i * 0.36,
            between(rng, -0.4, 0.4),
          ],
          [size * 1.3, size * 0.7, size],
        );
      }
    },
    solids: [round(1.8, 0.95)],
  },

  /** A piece of a Roman wall, 7 meters long and higher at one end. */
  romanWall: {
    draw(s, rng) {
      for (let row = 0; row < 5; row++) {
        const long = row < 3 ? 7.2 : 7.2 - (row - 2) * 2;
        const count = Math.round(long / 0.72);
        for (let i = 0; i < count; i++) {
          s.add(
            "box",
            pick(rng, [0xa9a392, 0x9b9586, 0xb5af9f, 0x8f8a7c]),
            [-3.24 + i * 0.72, -0.7 + row * 0.46, between(rng, -0.04, 0.04)],
            [0.7, 0.45, 1.5],
          );
        }
      }
      for (let i = 0; i < 5; i++) {
        s.add("ball", 0x88a85a, [-3 + i * 1.1, 1.15, 0.2], [1.3, 0.2, 1]);
      }
    },
    solids: [block(7.2, 1.5, 1.1), block(3.3, 1.5, 1.55, -1.95)],
  },
  /** The Forth Bridge, 54 meters long, with a train on it. */
  forthBridge: {
    draw(s) {
      const red = 0xb5392f;
      const bar = (
        x0: number,
        y0: number,
        x1: number,
        y1: number,
        z: number,
        size = 0.34,
      ) => {
        const long = Math.hypot(x1 - x0, y1 - y0);
        s.add(
          "box",
          red,
          [x0, y0, z],
          [size, long, size],
          [0, 0, -Math.atan2(x1 - x0, y1 - y0)],
        );
      };
      const deck = 5.4;
      s.add("box", red, [0, deck - 0.3, 0], [62, 0.34, 2.4]);
      for (const x of [-18, 0, 18]) {
        for (const z of [-1.1, 1.1]) {
          for (const side of [-1, 1]) {
            s.add(
              "tube",
              0x9a9488,
              [x + side * 1.3, -4, z * 1.5],
              [1.3, 5, 1.3],
            );
            bar(x + side * 1.3, 1, x + side * 1.1, 11.5, z, 0.46);
            // The arms: a diamond that gets thinner toward the middle
            bar(x + side * 1.3, 1, x + side * 7.6, deck - 0.3, z, 0.42);
            bar(x + side * 1.1, 11.5, x + side * 7.6, deck + 0.8, z);
            bar(x + side * 1.2, 1.2, x + side * 3.6, 9.6, z, 0.2);
            bar(x + side * 1.1, 11.3, x + side * 3.6, 2.8, z, 0.2);
            bar(x + side * 3.6, 2.8, x + side * 5.7, 7.9, z, 0.18);
            bar(x + side * 3.6, 9.6, x + side * 5.7, 4.3, z, 0.18);
            bar(x + side * 7.6, deck + 0.8, x + side * 9, deck + 0.8, z, 0.22);
          }
          bar(x - 1.2, 11.4, x + 1.2, 11.4, z);
          bar(x - 1.3, 1.2, x + 1.2, 11.2, z, 0.18);
          bar(x + 1.3, 1.2, x - 1.2, 11.2, z, 0.18);
        }
        for (const side of [-1, 1]) {
          s.add("box", red, [x + side * 1.1, 11.3, 0], [0.3, 0.3, 2.4]);
        }
      }
      for (let i = 0; i < 4; i++) {
        s.add(
          "box",
          0x2f4a73,
          [5 + i * 3.1, deck + 0.05, 0],
          [2.95, 1.15, 1.1],
        );
        s.add(
          "box",
          0xe6eef2,
          [5 + i * 3.1, deck + 0.55, 0],
          [2.6, 0.34, 1.16],
        );
      }
    },
    solids: [-18, 0, 18].map((x) => block(4, 4.6, 12, x)),
  },
  /** The first large bridge of cast iron, over the Severn. */
  ironBridge: {
    draw(s) {
      const iron = 0x7d3f36;
      const half = 7;
      IRON_TOPS.forEach((top, i) => {
        const z = -half + ((i + 0.5) / IRON_TOPS.length) * half * 2;
        const run = (half * 2) / IRON_TOPS.length + 0.04;
        s.add("box", 0x8a7f73, [0, top - 0.26, z], [3, 0.26, run]);
        for (const x of [-1.45, 1.45]) {
          s.add("box", iron, [x, top, z], [0.08, 0.85, 0.08]);
          s.add("box", iron, [x, top + 0.82, z], [0.12, 0.1, run]);
        }
      });
      // Ribs in half circles, tied to the road by straight bars
      for (const x of [-1.3, -0.45, 0.45, 1.3]) {
        for (const reach of [4.7, 5.3]) {
          for (let i = 0; i < 12; i++) {
            const turn = ((i + 0.5) / 12) * Math.PI;
            s.add(
              "box",
              iron,
              [x, -1.9 + Math.sin(turn) * reach * 0.9, Math.cos(turn) * reach],
              [0.15, 0.17, (reach * Math.PI) / 11],
              [turn - Math.PI / 2, 0, 0],
            );
          }
        }
        for (const z of [-5.6, -4.7, 4.7, 5.6]) {
          s.add("box", iron, [x, -1.5, z], [0.14, 3.2, 0.14]);
        }
      }
      for (const side of [-1, 1]) {
        s.add("box", 0xa39a88, [0, -2.5, side * 6.7], [3.4, 3.4, 1.5]);
      }
    },
    solids: [
      ...steps(3, 14, IRON_TOPS),
      ...[-1.5, 1.5].flatMap((x) =>
        IRON_TOPS.map(
          (top, i): Solid => block(0.14, 0.9, top + 0.9, x, -6.56 + i * 0.875),
        ),
      ),
    ],
  },
  /** A stone bridge over a canal. It goes at the level of the water. */
  stoneBridge: {
    draw(s, _rng, { color = 0xb5a78c }) {
      BRIDGE_TOPS.forEach((top, i) => {
        const z = -4 + ((i + 0.5) / BRIDGE_TOPS.length) * 8;
        const run = 8 / BRIDGE_TOPS.length + 0.02;
        const under = 2.9 ** 2 - z ** 2;
        const low = under > 0 ? Math.sqrt(under) * 0.6 - 0.15 : -2.5;
        s.add("box", color, [0, low, z], [2.8, top - low, run]);
        for (const x of [-1.45, 1.45]) {
          s.add("box", 0xa09377, [x, low, z], [0.3, top - low + 0.62, run]);
        }
      });
    },
    solids: [
      ...steps(2.7, 8, BRIDGE_TOPS),
      ...[-1.45, 1.45].flatMap((x) =>
        BRIDGE_TOPS.map((top, i) =>
          block(0.3, 0.52, top + 0.62, x, -4 + (i + 0.5) * (8 / 16)),
        ),
      ),
    ],
  },
  /** A white wooden bridge that opens for boats, at the level of the water. */
  drawbridge: {
    draw(s) {
      for (const side of [-1, 1]) {
        s.add("box", 0x9a5340, [0, -2.5, side * 3.5], [3.3, 3.65, 1.6]);
      }
      for (let i = 0; i < 13; i++) {
        s.add("box", 0xa98d6d, [0, 1.02, -2.6 + i * 0.43], [2.3, 0.14, 0.4]);
      }
      for (const x of [-1.25, 1.25]) {
        s.add("box", WHITE, [x, 1.1, -3.1], [0.26, 4.6, 0.26]);
        s.add("box", WHITE, [x, 5.6, -0.6], [0.2, 0.2, 7.6], [0, 0, 0]);
        s.add("box", 0x6b6b6b, [x, 1.2, 2.5], [0.05, 4.5, 0.05]);
        s.add("box", WHITE, [x, 1.1, 0], [0.08, 0.85, 5.6]);
      }
      s.add("box", WHITE, [0, 5.1, -3.1], [2.9, 0.24, 0.26]);
      s.add("box", WHITE, [0, 5.55, 3], [2.7, 0.2, 0.2]);
      s.add("box", 0x3f6f5a, [0, 5.3, -4.2], [2.9, 0.7, 0.9]);
    },
    solids: [
      block(3.3, 1.6, 1.15, 0, -3.5),
      block(3.3, 1.6, 1.15, 0, 3.5),
      block(2.3, 5.6, 1.16),
      block(0.16, 5.6, 2, -1.25),
      block(0.16, 5.6, 2, 1.25),
    ],
  },
  lighthouse: {
    draw(s, _rng, { color = WHITE, accent = 0xb5483a }) {
      s.add("tube", 0xa39a88, [0, -1, 0], [4.2, 1.3, 4.2]);
      s.add("trunk", color, [0, 0.3, 0], [3.5, 7.2, 3.5]);
      s.add("trunk", accent, [0, 2.9, 0], [3.24, 1.3, 3.24]);
      s.add("trunk", color, [0, 3.7, 0], [3.02, 3.6, 3.02]);
      s.add("tube", 0x3f4448, [0, 7.4, 0], [3.1, 0.2, 3.1]);
      for (let i = 0; i < 10; i++) {
        const turn = (i / 10) * Math.PI * 2;
        s.add(
          "box",
          0x3f4448,
          [Math.sin(turn) * 1.45, 7.55, Math.cos(turn) * 1.45],
          [0.06, 0.6, 0.06],
        );
      }
      s.add("tube", 0xffe9a8, [0, 7.6, 0], [1.6, 1.3, 1.6]);
      s.add("cone", 0x3f4448, [0, 8.85, 0], [2.1, 1, 2.1]);
      s.add("box", DARK_WOOD, [0, 0.3, 1.65], [0.8, 1.5, 0.2]);
      s.add("box", DARK, [0, 5.3, 1.3], [0.4, 0.6, 0.16]);
    },
    solids: [round(2.1, 0.35), round(1.75, 8)],
  },

  /** A mountain with four faces and a bent tip. */
  matterhorn: {
    draw(s, rng) {
      const rockColor = 0x8b8c92;
      // Stacked pieces of a pyramid, each one a little farther to the side
      const rings = [
        [10, 0, 0, -1],
        [7.1, -0.3, 0.1, 4.2],
        [4.9, -0.1, 0.1, 8.4],
        [3, 0.5, 0, 12],
        [1.6, 1.2, -0.1, 15],
        [0, 1.9, -0.1, 17.6],
      ].map(([reach, x, z, y]) =>
        [0, 1, 2, 3].map((i): Vec3 => {
          const turn = (i / 4) * Math.PI * 2 + 0.35 + y * 0.012;
          const out = reach * (1 + (rng() - 0.5) * 0.3);
          return [x + Math.sin(turn) * out, y, z + Math.cos(turn) * out];
        }),
      );
      for (let level = 0; level < rings.length - 1; level++) {
        for (let i = 0; i < 4; i++) {
          const next = (i + 1) % 4;
          const [a, b] = [rings[level][i], rings[level][next]];
          const [c, d] = [rings[level + 1][i], rings[level + 1][next]];
          face(s, rng, a, b, c, d, level, rockColor);
        }
      }
    },
    solids: [round(5.4, 5), round(4, 12)],
  },
  /** Cerro de la Silla: two peaks with a saddle between them. */
  saddleMountain: {
    draw(s, rng, { color = 0x8d8f76 }) {
      const profile = [
        [-13, -1],
        [-10, 3.4],
        [-7.4, 6],
        [-5.6, 9.6],
        [-4.2, 8.6],
        [-2.2, 6.1],
        [0, 5.7],
        [1.9, 6.3],
        [3.7, 8.2],
        [5, 7.2],
        [7.2, 4.9],
        [10, 2.2],
        [13, -1],
      ];
      const ridge = profile.map(([x, y]): Vec3 => [x, y, (rng() - 0.5) * 0.8]);
      const middle = (side: number) =>
        profile.map(
          ([x, y]): Vec3 => [
            x + (rng() - 0.5),
            y > 0 ? y * 0.42 + (rng() - 0.5) * 1.1 : -1,
            side * (1.4 + Math.max(0, y) * 0.28),
          ],
        );
      const foot = (side: number) =>
        profile.map(
          ([x, y]): Vec3 => [x, -1, side * (2 + Math.max(0, y) * 0.58 + rng())],
        );
      for (const side of [-1, 1]) {
        const [mid, low] = [middle(side), foot(side)];
        for (let i = 0; i < profile.length - 1; i++) {
          for (const [upper, lower, tint] of [
            [ridge, mid, 0xa9a48d],
            [mid, low, color],
          ] as [Vec3[], Vec3[], number][]) {
            const quad: [Vec3, Vec3, Vec3, Vec3] = [
              lower[i],
              lower[i + 1],
              upper[i],
              upper[i + 1],
            ];
            plane(s, rng, quad, tint, side > 0);
          }
        }
      }
    },
    solids: [block(18, 6, 6), block(24, 3, 3)],
  },
} satisfies Record<string, Prop>;

/** Two triangles between four corners, facing away from the middle. */
function plane(
  s: Sculpt,
  rng: Rng,
  [a, b, c, d]: [Vec3, Vec3, Vec3, Vec3],
  hex: number,
  front: boolean,
) {
  const color = colorOf(hex);
  const light = () => 0.9 + rng() * 0.16;
  if (front) {
    s.triangle(a, b, d, color, light()).triangle(a, d, c, color, light());
  } else {
    s.triangle(b, a, d, color, light()).triangle(a, c, d, color, light());
  }
}

/** One face of a mountain, with snow that lies thicker near the top. */
function face(
  s: Sculpt,
  rng: Rng,
  a: Vec3,
  b: Vec3,
  c: Vec3,
  d: Vec3,
  level: number,
  rock: number,
) {
  const between4 = (u: number, v: number): Vec3 => {
    const at = [0, 1, 2].map(
      (k) =>
        (a[k] * (1 - u) + b[k] * u) * (1 - v) + (c[k] * (1 - u) + d[k] * u) * v,
    );
    return at as Vec3;
  };
  const cuts = 3;
  // The faces are hollow and rough, with sharp ridges between them
  const dents = new Map<string, number>();
  const dent = (i: number, j: number) => {
    const key = `${i},${j}`;
    if (i % cuts === 0 || j % 2 === 0) return 0;
    if (!dents.has(key)) dents.set(key, 0.1 + rng() * 0.16);
    return dents.get(key)!;
  };
  const corner = (i: number, j: number): Vec3 => {
    const [x, y, z] = between4(i / cuts, j / 2);
    const inward = 1 - dent(i, j);
    return [x * inward, y, z * inward];
  };
  for (let i = 0; i < cuts; i++) {
    for (let j = 0; j < 2; j++) {
      const quad: [Vec3, Vec3, Vec3, Vec3] = [
        corner(i, j),
        corner(i + 1, j),
        corner(i, j + 1),
        corner(i + 1, j + 1),
      ];
      // Snow stays in the middle of a face, and falls off the ridges
      const snowy = level > 0 && rng() < (i === 1 ? 0.9 : level * 0.12);
      plane(s, rng, quad, snowy ? 0xf6f9fc : rock, true);
    }
  }
}
