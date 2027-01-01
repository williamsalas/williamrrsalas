import { Group, Mesh } from "three";
import type { Rng } from "./random.ts";
import { Sculpt } from "./sculpt.ts";
import { solidMaterial } from "./world.ts";

export interface Living {
  group: Group;
  update(seconds: number): void;
}

interface Breed {
  coat: number;
  dark: number;
  muzzle: number;
  leg: number;
  /** Length and thickness of the body. */
  body: [number, number];
  neck: number;
  ears: number;
  horns: "antlers" | "horns" | null;
}

const BREEDS = {
  donkey: {
    coat: 0x93857b,
    dark: 0x5f554f,
    muzzle: 0xe6ddd2,
    leg: 0.85,
    body: [1.35, 0.66],
    neck: 0.62,
    ears: 0.5,
    horns: null,
  },
  goat: {
    coat: 0xc9a27a,
    dark: 0x6b4a35,
    muzzle: 0xf0e6d6,
    leg: 0.55,
    body: [0.95, 0.5],
    neck: 0.42,
    ears: 0.24,
    horns: "horns",
  },
  moose: {
    coat: 0x6b4c38,
    dark: 0x4a3529,
    muzzle: 0x8a6a52,
    leg: 1.45,
    body: [1.95, 1],
    neck: 0.55,
    ears: 0.3,
    horns: "antlers",
  },
} satisfies Record<string, Breed>;

export type CreatureKind = keyof typeof BREEDS;

function mesh(sculpt: Sculpt): Mesh {
  const made = new Mesh(sculpt.build(), solidMaterial);
  made.castShadow = true;
  made.receiveShadow = true;
  return made;
}

/** An animal that stands around, and grazes now and then. */
export function buildCreature(kind: CreatureKind, rng: Rng): Living {
  const { coat, dark, muzzle, leg, body, neck, ears, horns }: Breed =
    BREEDS[kind];
  const [long, thick] = body;
  const group = new Group();

  const trunk = new Sculpt(rng);
  trunk.add("ball", coat, [0, leg + thick / 2, 0], [thick, thick, long * 1.15]);
  trunk.add(
    "ball",
    coat,
    [0, leg + thick * 0.62, long * 0.28],
    [thick * 1.02, thick * 1.1, long * 0.6],
  );
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const at = [x * thick * 0.28, z * long * 0.36] as const;
      trunk.add(
        "tube",
        coat,
        [at[0], leg * 0.35, at[1]],
        [0.19, leg * 0.9, 0.19],
      );
      trunk.add("tube", dark, [at[0], 0, at[1]], [0.16, leg * 0.4, 0.16]);
    }
  }
  trunk.add(
    "trunk",
    dark,
    [0, leg + thick * 0.75, -long * 0.52],
    [0.1, 0.5, 0.1],
    [Math.PI + 0.25, 0, 0],
  );
  group.add(mesh(trunk));

  const head = new Sculpt(rng);
  head.add(
    "trunk",
    coat,
    [0, -0.1, 0],
    [thick * 0.62, neck + 0.25, thick * 0.6],
    [0.6, 0, 0],
  );
  const top = neck * 0.85;
  const front = neck * 0.62;
  head.add("ball", coat, [0, top + 0.08, front + 0.12], [0.36, 0.4, 0.5]);
  head.add("ball", coat, [0, top - 0.04, front + 0.4], [0.27, 0.28, 0.5]);
  head.add("ball", muzzle, [0, top - 0.08, front + 0.6], [0.28, 0.26, 0.28]);
  for (const x of [-1, 1]) {
    head.add(
      "rock",
      0x1f1a18,
      [x * 0.16, top + 0.14, front + 0.26],
      [0.07, 0.08, 0.07],
    );
    head.add(
      "spike",
      coat,
      [x * 0.12, top + 0.2, front],
      [0.15, ears, 0.08],
      [-0.2, 0, -x * 0.45],
    );
    if (horns === "horns") {
      head.add(
        "cone",
        0x5a5048,
        [x * 0.07, top + 0.24, front + 0.08],
        [0.1, 0.45, 0.1],
        [-0.6, 0, -x * 0.15],
      );
    }
    if (horns === "antlers") {
      const bone = 0xcdb592;
      head.add(
        "tube",
        bone,
        [x * 0.1, top + 0.22, front + 0.05],
        [0.09, 0.55, 0.09],
        [0, 0, -x * 1.2],
      );
      head.add(
        "ball",
        bone,
        [x * 0.85, top + 0.55, front],
        [0.75, 0.16, 0.5],
        [0, 0, x * 0.45],
      );
      for (let i = 0; i < 4; i++) {
        head.add(
          "spike",
          bone,
          [
            x * (0.66 + i * 0.17),
            top + 0.5 + i * 0.09,
            front + 0.16 - i * 0.07,
          ],
          [0.1, 0.36, 0.1],
          [0.35 - i * 0.2, 0, -x * 0.2],
        );
      }
    }
  }
  const neckJoint = new Group();
  neckJoint.position.set(0, leg + thick * 0.72, long * 0.46);
  neckJoint.add(mesh(head));
  group.add(neckJoint);

  const offset = rng() * 20;
  return {
    group,
    update(seconds) {
      // Up most of the time, and down to the grass for a while
      const t = (seconds + offset) % 14;
      const down =
        t < 7 ? 0 : t < 8.2 ? (t - 7) / 1.2 : t < 12.6 ? 1 : (14 - t) / 1.4;
      const ease = down * down * (3 - 2 * down);
      neckJoint.rotation.x =
        ease * (1.15 + Math.sin(seconds * 5) * 0.04) +
        (1 - ease) * Math.sin(seconds * 0.9 + offset) * 0.05;
      neckJoint.rotation.y =
        (1 - ease) * Math.sin(seconds * 0.4 + offset) * 0.35;
    },
  };
}

/** Birds that circle over the world. */
export function buildBirds(count: number, color: number, rng: Rng): Living {
  const group = new Group();
  const flock = Array.from({ length: count }, () => {
    const body = new Sculpt(rng);
    body.add("ball", color, [0, 0, 0], [0.2, 0.18, 0.75]);
    const bird = new Group();
    bird.add(new Mesh(body.build(), solidMaterial));
    const wings = [-1, 1].map((side) => {
      const wing = new Sculpt(rng);
      wing.add("box", color, [side * 0.5, 0, 0], [1, 0.03, 0.34]);
      wing.add("box", color, [side * 1.15, 0, -0.08], [0.45, 0.03, 0.2]);
      const made = new Mesh(wing.build(), solidMaterial);
      bird.add(made);
      return { made, side };
    });
    group.add(bird);
    return {
      bird,
      wings,
      radius: 9 + rng() * 13,
      height: 11 + rng() * 6,
      speed: 0.16 + rng() * 0.1,
      offset: rng() * 20,
    };
  });
  return {
    group,
    update(seconds) {
      for (const { bird, wings, radius, height, speed, offset } of flock) {
        const turn = seconds * speed + offset;
        bird.position.set(
          Math.cos(turn) * radius,
          height + Math.sin(seconds * 0.5 + offset),
          Math.sin(turn) * radius,
        );
        bird.rotation.set(0, -turn, 0.25);
        // Flaps for a moment, then glides
        const gliding = Math.sin(seconds * 0.7 + offset) > 0;
        const flap = gliding ? 0.12 : Math.sin(seconds * 9 + offset) * 0.5;
        for (const { made, side } of wings) made.rotation.z = side * flap;
      }
    },
  };
}
