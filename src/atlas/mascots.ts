import { Group, Mesh } from "three";
import { seeded } from "./random.ts";
import type { MascotId } from "./save.ts";
import { Sculpt } from "./sculpt.ts";
import { solidMaterial } from "./world.ts";

interface Coat {
  fur: number;
  belly: number;
  paws: number;
  muzzle: number;
  scarf: number;
  pack: number;
}

const COATS: Record<MascotId, Coat> = {
  bear: {
    fur: 0x8b5e3c,
    belly: 0xd9b48a,
    paws: 0x6a452c,
    muzzle: 0xe3c49c,
    scarf: 0xe2574c,
    pack: 0x3f7d6e,
  },
  cat: {
    fur: 0xe89b4f,
    belly: 0xfbeed9,
    paws: 0xfbeed9,
    muzzle: 0xfbeed9,
    scarf: 0x3a86a8,
    pack: 0x7d5ba6,
  },
  collie: {
    fur: 0x2f2d33,
    belly: 0xf7f3ea,
    paws: 0xf7f3ea,
    muzzle: 0xf7f3ea,
    scarf: 0xf2b33d,
    pack: 0xc2553d,
  },
};

const BLACK = 0x1d1a1c;

/** What differs between the mascots: the head and the tail. */
const FEATURES: Record<
  MascotId,
  { head(s: Sculpt, coat: Coat): void; tail(s: Sculpt, coat: Coat): void }
> = {
  bear: {
    head(s, { fur, muzzle, belly }) {
      for (const x of [-0.27, 0.27]) {
        s.add("ball", fur, [x, 0.63, -0.02], [0.25, 0.25, 0.16]);
        s.add("ball", belly, [x, 0.63, 0.05], [0.14, 0.14, 0.08]);
      }
      s.add("ball", muzzle, [0, 0.24, 0.32], [0.34, 0.26, 0.26]);
      s.add("ball", BLACK, [0, 0.32, 0.45], [0.13, 0.09, 0.08]);
    },
    tail(s, { fur }) {
      s.add("ball", fur, [0, 0, -0.05], [0.2, 0.2, 0.2]);
    },
  },
  cat: {
    head(s, { fur, muzzle }) {
      for (const x of [-0.24, 0.24]) {
        s.add("spike", fur, [x, 0.5, 0], [0.3, 0.38, 0.2], [0, 0, -x * 0.8]);
        s.add(
          "spike",
          0xf2b8a8,
          [x, 0.52, 0.06],
          [0.17, 0.24, 0.14],
          [0, 0, -x * 0.8],
        );
        s.add(
          "box",
          0xfff8ec,
          [x * 1.15, 0.22, 0.36],
          [0.26, 0.015, 0.015],
          [0, -x, x * 0.5],
        );
        s.add(
          "box",
          0xfff8ec,
          [x * 1.15, 0.17, 0.36],
          [0.26, 0.015, 0.015],
          [0, -x, -x * 0.3],
        );
      }
      s.add("ball", muzzle, [0, 0.22, 0.32], [0.28, 0.18, 0.16]);
      s.add("ball", 0xd9776c, [0, 0.27, 0.4], [0.08, 0.06, 0.05]);
      for (const x of [-0.12, 0, 0.12]) {
        s.add(
          "box",
          0xc4722f,
          [x, 0.55, 0.22],
          [0.05, 0.16, 0.08],
          [-0.6, 0, 0],
        );
      }
    },
    tail(s, { fur, paws }) {
      s.add("tube", fur, [0, 0, 0], [0.13, 0.5, 0.13], [-2, 0, 0]);
      s.add("tube", fur, [0, -0.18, -0.42], [0.12, 0.5, 0.12], [-0.5, 0, 0]);
      s.add("ball", paws, [0, 0.28, -0.66], [0.16, 0.22, 0.16]);
    },
  },
  collie: {
    head(s, { fur, muzzle }) {
      for (const x of [-0.27, 0.27]) {
        s.add(
          "spike",
          fur,
          [x, 0.5, -0.02],
          [0.24, 0.3, 0.16],
          [0, 0, -x * 0.9],
        );
        // The tips of a collie's ears fold over
        s.add(
          "spike",
          fur,
          [x * 1.14, 0.76, 0],
          [0.17, 0.2, 0.12],
          [2.3, 0, 0],
        );
      }
      s.add("ball", muzzle, [0, 0.36, 0.2], [0.17, 0.5, 0.36]);
      s.add("ball", muzzle, [0, 0.2, 0.38], [0.27, 0.22, 0.44]);
      s.add("ball", BLACK, [0, 0.26, 0.58], [0.12, 0.09, 0.08]);
    },
    tail(s, { fur, paws }) {
      s.add("ball", fur, [0, 0.05, -0.22], [0.24, 0.26, 0.55], [0.5, 0, 0]);
      s.add("ball", paws, [0, 0.2, -0.47], [0.18, 0.2, 0.24], [0.5, 0, 0]);
    },
  },
};

export interface Motion {
  /** Meters per second over the ground. */
  speed: number;
  inAir: boolean;
}

export interface Mascot {
  group: Group;
  animate(seconds: number, step: number, motion: Motion): void;
  dispose(): void;
}

/** One body for all, about 1.7 meters tall, walking on two legs. */
export function buildMascot(id: MascotId): Mascot {
  const coat = COATS[id];
  const group = new Group();
  const body = new Group();
  group.add(body);

  const joint = (
    at: [number, number, number],
    draw: (s: Sculpt) => void,
    parent = body,
  ) => {
    const sculpt = new Sculpt(seeded(id));
    draw(sculpt);
    const mesh = new Mesh(sculpt.build(), solidMaterial);
    mesh.castShadow = true;
    const made = new Group();
    made.position.set(...at);
    made.add(mesh);
    parent.add(made);
    return made;
  };

  joint([0, 0, 0], (s) => {
    s.add("orb", coat.fur, [0, 0.72, 0], [0.72, 0.86, 0.6]);
    s.add("orb", coat.belly, [0, 0.7, 0.08], [0.52, 0.68, 0.5]);
    s.add("ring", coat.scarf, [0, 1.06, 0.01], [0.52, 1.1, 0.48]);
    s.add(
      "box",
      coat.scarf,
      [0.16, 0.72, 0.28],
      [0.15, 0.34, 0.05],
      [-0.2, 0, 0.15],
    );
    // The backpack, with a rolled-up blanket on top
    s.add("box", coat.pack, [0, 0.48, -0.4], [0.48, 0.52, 0.26]);
    s.add("box", coat.pack, [0, 0.52, -0.55], [0.34, 0.24, 0.12]);
    s.add("box", 0xe9d3a6, [0, 0.72, -0.62], [0.08, 0.09, 0.03]);
    s.add(
      "tube",
      0xe9d3a6,
      [-0.3, 1.09, -0.4],
      [0.2, 0.6, 0.2],
      [0, 0, -Math.PI / 2],
    );
    for (const x of [-0.24, 0.24]) {
      s.add(
        "box",
        coat.pack,
        [x, 0.56, 0.22],
        [0.08, 0.48, 0.05],
        [-0.15, 0, x * 0.4],
      );
    }
  });
  const head = joint([0, 1.06, 0], (s) => {
    s.add("orb", coat.fur, [0, 0.34, 0], [0.76, 0.66, 0.66]);
    for (const x of [-0.16, 0.16]) {
      if (id === "collie") {
        s.add("ball", 0x8a5a3a, [x, 0.5, 0.25], [0.1, 0.07, 0.08]);
      }
      s.add("ball", 0xffffff, [x, 0.39, 0.3], [0.13, 0.15, 0.08]);
      s.add("ball", BLACK, [x * 0.95, 0.385, 0.33], [0.09, 0.11, 0.06]);
    }
    FEATURES[id].head(s, coat);
  });
  const [leftArm, rightArm] = [-1, 1].map((side) =>
    joint([side * 0.33, 0.97, 0], (s) => {
      s.add(
        "tube",
        coat.fur,
        [side * 0.05, -0.38, 0],
        [0.19, 0.4, 0.19],
        [0, 0, side * 0.12],
      );
      s.add("ball", coat.paws, [side * 0.08, -0.4, 0], [0.21, 0.2, 0.21]);
    }),
  );
  const [leftLeg, rightLeg] = [-1, 1].map((side) =>
    joint([side * 0.17, 0.42, 0], (s) => {
      s.add("tube", coat.fur, [0, -0.34, 0], [0.24, 0.4, 0.24]);
      s.add("ball", coat.paws, [0, -0.33, 0.06], [0.27, 0.18, 0.4]);
    }),
  );
  const tail = joint([0, 0.45, -0.27], (s) => FEATURES[id].tail(s, coat));

  let stride = 0;
  let walking = 0;
  let flying = 0;
  return {
    group,
    animate(seconds, step, { speed, inAir }) {
      // Blend between the poses, so nothing ever jumps
      const ease = 1 - Math.exp(-step * 12);
      walking += (Math.min(1, speed / 2.4) - walking) * ease;
      flying += ((inAir ? 1 : 0) - flying) * ease;
      stride += step * (3.4 + speed * 1.75);
      const swing = Math.sin(stride) * (0.45 + speed * 0.07) * walking;
      const ground = 1 - flying;
      leftLeg.rotation.x = swing * ground - flying * 0.5;
      rightLeg.rotation.x = -swing * ground + flying * 0.35;
      leftArm.rotation.x = -swing * ground;
      rightArm.rotation.x = swing * ground;
      leftArm.rotation.z = -flying * 1.9 - 0.06;
      rightArm.rotation.z = flying * 1.9 + 0.06;
      const breath = Math.sin(seconds * 2.2) * 0.012 * (1 - walking);
      body.position.y = Math.abs(Math.cos(stride)) * 0.07 * walking * ground;
      body.scale.set(1 - breath, 1 + breath, 1 - breath);
      body.rotation.x = walking * 0.03 * speed * ground;
      body.rotation.z = Math.sin(stride) * 0.035 * walking;
      head.rotation.z = Math.sin(seconds * 0.8) * 0.05 * (1 - walking);
      head.rotation.y = Math.sin(seconds * 0.5) * 0.25 * (1 - walking);
      tail.rotation.y = Math.sin(seconds * (3 + speed * 1.5)) * 0.35;
    },
    dispose() {
      group.traverse((node) => {
        if (node instanceof Mesh) node.geometry.dispose();
      });
    },
  };
}
