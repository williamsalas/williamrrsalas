import { Group, Mesh } from "three";
import { HALF } from "./land.ts";
import { makeNoise, seeded, smooth } from "./random.ts";
import { Sculpt, colorOf } from "./sculpt.ts";
import type { Vec3 } from "./sculpt.ts";
import { solidMaterial, waterMaterial } from "./world.ts";

const DEEP = 0x1f6a94;
const LIGHT = 0x3f9cbd;
const CELL = HALF / 7;

function sailboat(s: Sculpt) {
  s.add("box", 0x9c5f3c, [0, -0.6, 0], [2.6, 2, 6]);
  s.add("spike", 0x9c5f3c, [0, 0.4, 3], [2.6, 3, 1.4], [Math.PI / 2, 0.785, 0]);
  s.add("box", 0xd9b384, [0, 1.35, 0], [2.2, 0.2, 5.4]);
  s.add("tube", 0x6e4a35, [0, 1, 0.4], [0.35, 10, 0.35]);
  const sail = colorOf(0xfbf4e6);
  const shade = colorOf(0xe7dcc8);
  const main: Vec3[] = [
    [0, 2.6, 0.1],
    [0, 10.6, 0.2],
    [1.5, 2.8, -4.4],
  ];
  const jib: Vec3[] = [
    [0, 2.4, 4.4],
    [0, 9.4, 0.7],
    [1.1, 2.6, 0.8],
  ];
  for (const [a, b, c] of [main, jib]) {
    s.triangle(a, b, c, sail).triangle(a, c, b, shade);
  }
}

function whale(s: Sculpt) {
  const back = 0x3d5a70;
  s.add("orb", back, [0, 0, 0], [5, 4, 10]);
  s.add("trunk", back, [0, -0.6, -4], [2.6, 5, 2], [-1.9, 0, 0]);
  for (const side of [-1, 1]) {
    s.add(
      "ball",
      back,
      [side * 1.5, 1.6, -9],
      [3.4, 0.5, 1.9],
      [0.3, side * 0.5, 0],
    );
  }
  for (const x of [-0.7, 0, 0.7]) {
    s.add("ball", 0xe8f6fa, [x, 4.4 - Math.abs(x), 2.4], [0.9, 1.7, 0.9]);
  }
}

function compass(s: Sculpt) {
  for (let i = 0; i < 8; i++) {
    const long = i % 2 ? 7 : 13;
    s.within([0, 0.35, 0], [0, (i * Math.PI) / 4, 0], [1, 1, 1], () => {
      const tip: Vec3 = [0, 0, -long];
      const wide = i % 2 ? 1.4 : 2;
      const middle: Vec3 = [0, 0.1, 0];
      s.triangle(tip, [-wide, 0, -wide * 1.2], middle, colorOf(0xf3ead6));
      s.triangle(
        tip,
        middle,
        [wide, 0, -wide * 1.2],
        colorOf(i ? 0x1d4a63 : 0xd1604a),
      );
    });
  }
}

const SIGHTS = [sailboat, whale, compass];

/** Open sea fills the gaps in the board, like on an old map. */
export function buildSea(seed: string): Group {
  const rng = seeded(seed);
  const noise = makeNoise(rng);
  const water = new Sculpt(rng);
  for (let x = -HALF; x < HALF - 0.1; x += CELL) {
    for (let z = -HALF; z < HALF - 0.1; z += CELL) {
      const a: Vec3 = [x, 0, z];
      const b: Vec3 = [x + CELL, 0, z];
      const c: Vec3 = [x, 0, z + CELL];
      const d: Vec3 = [x + CELL, 0, z + CELL];
      const tint = (shift: number) =>
        colorOf(DEEP)
          .clone()
          .lerp(
            colorOf(LIGHT),
            smooth(-0.5, 0.7, noise(x / 14 + shift, z / 14)),
          );
      water.triangle(a, c, d, tint(0)).triangle(a, d, b, tint(0.3));
    }
  }
  const sides = new Sculpt(rng);
  sides.add("box", DEEP, [0, -4, 0], [HALF * 2, 3.8, HALF * 2]);
  const sight = new Sculpt(rng);
  const which = Number(/\d+/.exec(seed)?.[0] ?? 0) % SIGHTS.length;
  sight.at(
    [rng() * 10 - 5, 0, rng() * 10 - 5],
    which === 2 ? 0 : 0.9,
    which === 2 ? 1.3 : 1.7,
    () => SIGHTS[which](sight),
  );
  const group = new Group();
  const surface = new Mesh(water.build(), waterMaterial);
  surface.receiveShadow = true;
  group.add(surface, new Mesh(sides.build(), solidMaterial));
  const ship = new Mesh(sight.build(), solidMaterial);
  ship.castShadow = ship.receiveShadow = true;
  group.add(ship);
  return group;
}
