import {
  BackSide,
  BufferAttribute,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import type { BufferGeometry, Material } from "three";
import { buildBirds, buildCreature } from "./creatures.ts";
import type { CreatureKind, Living } from "./creatures.ts";
import { HALF, Land, REACH, edgeDistance } from "./land.ts";
import type { LandSpec } from "./land.ts";
import { propOf } from "./props.ts";
import type { Look, Solid, Spin } from "./parts.ts";
import type { PropKind } from "./props.ts";
import { mix, seeded } from "./random.ts";
import { Sculpt, colorOf } from "./sculpt.ts";

export interface Mood {
  /** The color of the sky straight up, and where it meets the land. */
  zenith: number;
  horizon: number;
  sun: number;
  sunStrength: number;
  /** Compass direction of the sun (0 is north, 90 east), and its height. */
  sunFrom: [compass: number, height: number];
  /** Light from the sky and back up from the ground. */
  sky: number;
  ground: number;
  glow: number;
  fog: [near: number, far: number];
  clouds: number;
  cloudColor?: number;
}

export interface Placed extends Look {
  kind: PropKind;
  at: [x: number, z: number];
  /** In degrees. At 0, the front looks south, to where the visitor starts. */
  turn?: number;
  size?: number;
  /** A fixed height, for things that don't stand on the ground. */
  level?: number;
}

export interface Scattered extends Look {
  kind: PropKind;
  count: number;
  size?: [min: number, max: number];
  /** Only in this circle, instead of everywhere. */
  area?: [x: number, z: number, radius: number];
  /** How many more to put in the surroundings. */
  beyond?: number;
  /** Only where the ground is this high. */
  heights?: [min: number, max: number];
}

export interface Spot {
  title: string;
  text: string;
  source: string;
  at: [x: number, z: number];
}

export type Ambience = "wind" | "waves" | "birds" | "crickets" | "gulls";

/** Everything that makes a region its own. Adding a region is adding one. */
export interface World {
  /** What this tile is modeled on. */
  place: string;
  note: string;
  sources: string[];
  mood: Mood;
  land: LandSpec;
  start: { at: [x: number, z: number]; turn: number };
  props: Placed[];
  scatter: Scattered[];
  creatures?: {
    kind: CreatureKind;
    at: [x: number, z: number];
    turn: number;
    size?: number;
  }[];
  birds?: { count: number; color: number };
  /** A ring of clouds around a mountain. */
  cloudRing?: { at: [x: number, z: number]; radius: number; height: number };
  spots: Spot[];
  sounds: Ambience[];
}

/** A solid at its place in the world. */
export type Obstacle = Solid;

export const solidMaterial = new MeshLambertMaterial({ vertexColors: true });

const clock = { value: 0 };

export const waterMaterial = new MeshLambertMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.88,
  flatShading: true,
});
waterMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.clock = clock;
  shader.vertexShader = `uniform float clock;\n${shader.vertexShader}`.replace(
    "#include <begin_vertex>",
    `#include <begin_vertex>
    if (position.y > -0.5) {
      vec3 at = (modelMatrix * vec4(position, 1.0)).xyz;
      transformed.y += sin(at.x * 0.55 + clock * 1.1) * 0.05
        + sin(at.z * 0.7 + at.x * 0.3 + clock * 0.8) * 0.06;
    }`,
  );
};

/** Moves the water, in every world and on the board. */
export function setWaterClock(seconds: number) {
  clock.value = seconds;
}

interface Turning {
  spin: Spin;
  mesh: Mesh;
}

interface Scenery {
  geometry: BufferGeometry;
  turning: Turning[];
  obstacles: Obstacle[];
}

/** How far something has to stay from what is already there. */
function isFree(
  world: World,
  land: Land,
  taken: readonly Obstacle[],
  x: number,
  z: number,
  room: number,
  /** How far the crown of a tree reaches, which may hang over anything but the view. */
  crown: number,
): boolean {
  if (land.onPath(x, z, Math.max(room, crown) + 0.3)) return false;
  const near = (at: readonly [number, number], distance: number) =>
    Math.hypot(x - at[0], z - at[1]) < distance;
  if (near(world.start.at, 2.5 + room + crown)) return false;
  if (world.spots.some((spot) => near(spot.at, 1.6 + room + crown)))
    return false;
  if (world.creatures?.some((animal) => near(animal.at, 1.6 + room))) {
    return false;
  }
  return !taken.some((solid) => {
    const size =
      "radius" in solid
        ? solid.radius
        : Math.hypot(solid.width, solid.depth) / 2;
    return Math.hypot(x - solid.x, z - solid.z) < size + room;
  });
}

/** A solid of a prop, moved to where that prop stands. */
function settle(
  solid: Solid,
  x: number,
  y: number,
  z: number,
  turn: number,
  size: number,
): Obstacle {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const moved = {
    x: x + (solid.x * cos + solid.z * sin) * size,
    z: z + (-solid.x * sin + solid.z * cos) * size,
    top: y + solid.top * size,
  };
  return "radius" in solid
    ? { ...moved, radius: solid.radius * size }
    : {
        ...moved,
        width: solid.width * size,
        depth: solid.depth * size,
        turn: turn + solid.turn,
      };
}

/** `detail` is 1 for a world, and less for its small copy on the board. */
function placeScenery(
  world: World,
  land: Land,
  seed: string,
  detail: number,
): Scenery {
  const sculpt = new Sculpt(seeded(`${seed} paint`));
  const obstacles: Obstacle[] = [];
  const turning: Turning[] = [];
  const full = detail >= 1;

  const put = (
    kind: PropKind,
    x: number,
    z: number,
    turn: number,
    size: number,
    look: Look,
    draw: boolean,
    seedling: string,
    level?: number,
  ) => {
    const prop = propOf(kind);
    const y = level ?? land.heightAt(x, z);
    if (draw) {
      const rng = seeded(seedling);
      const { spin } = prop;
      sculpt.at([x, y, z], turn, size, () => {
        prop.draw(sculpt, rng, look);
        if (spin && !full) {
          sculpt.at(spin.at, 0, 1, () => spin.draw(sculpt, rng, look));
        }
      });
      if (spin && full) {
        const part = new Sculpt(rng);
        spin.draw(part, rng, look);
        const mesh = new Mesh(part.build(), solidMaterial);
        mesh.castShadow = true;
        mesh.position
          .set(...spin.at)
          .multiplyScalar(size)
          .applyAxisAngle(new Vector3(0, 1, 0), turn)
          .add(new Vector3(x, y, z));
        mesh.rotation.set(0, turn, rng() * 6, "YXZ");
        mesh.scale.setScalar(size);
        turning.push({ spin, mesh });
      }
    }
    for (const solid of prop.solids ?? []) {
      obstacles.push(settle(solid, x, y, z, turn, size));
    }
  };

  world.props.forEach(({ kind, at, turn = 0, size = 1, level, ...look }, i) =>
    put(
      kind,
      at[0],
      at[1],
      (turn * Math.PI) / 180,
      size,
      look,
      full || (!propOf(kind).tiny && Math.max(...at.map(Math.abs)) < HALF),
      `${seed} prop ${i}`,
      level,
    ),
  );

  world.scatter.forEach((group, i) => {
    const {
      kind,
      count,
      size = [0.85, 1.15],
      area,
      beyond = 0,
      heights,
    } = group;
    const rng = seeded(`${seed} scatter ${i}`);
    const prop = propOf(kind);
    const reach = Math.max(
      0.3,
      ...(prop.solids ?? []).map((solid) =>
        "radius" in solid ? solid.radius : solid.width / 2,
      ),
    );
    const isTree = prop.solids?.some(
      (solid) => "radius" in solid && solid.radius < 0.6 && solid.top >= 3,
    );
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 12; tries++) {
      const away = Math.sqrt(rng()) * (area?.[2] ?? 0);
      const around = rng() * Math.PI * 2;
      const x = area ? area[0] + Math.cos(around) * away : mix(-27, 27, rng());
      const z = area ? area[1] + Math.sin(around) * away : mix(-27, 27, rng());
      const scale = mix(size[0], size[1], rng());
      const turn = rng() * Math.PI * 2;
      const height = land.heightAt(x, z);
      const [lowest, highest] = heights ?? [0.55, Infinity];
      if (height < lowest || height > highest) continue;
      if (edgeDistance(x, z) > 27 || land.slopeAt(x, z) > 0.9) continue;
      const room = prop.tiny ? 0.1 : reach * scale + 0.5;
      const crown = isTree ? 1.8 * scale : 0;
      if (!isFree(world, land, obstacles, x, z, room, crown)) continue;
      // Level ground was made for something, so nothing else grows there
      const cleared = (world.land.flats ?? []).some(
        ([fx, fz, radius]) => Math.hypot(x - fx, z - fz) < radius * 0.75,
      );
      if (cleared && !prop.tiny && !area) continue;
      placed++;
      // The small copy has the same things in the same places, only fewer
      const draw = full || (!prop.tiny && placed <= Math.ceil(count * detail));
      put(kind, x, z, turn, scale, group, draw, `${seed} ${i} ${placed}`);
    }
    if (!full) return;
    for (let n = 0; n < beyond; n++) {
      const around = rng() * Math.PI * 2;
      const away = 31 + rng() ** 1.5 * 42;
      const x = Math.cos(around) * away * 1.15;
      const z = Math.sin(around) * away * 1.15;
      const height = land.heightAt(x, z);
      if (edgeDistance(x, z) < 29 || height < 0.6) continue;
      const scale = mix(size[0], size[1], rng()) * 1.15;
      sculpt.at([x, height - 0.1, z], rng() * 6, scale, () =>
        prop.draw(sculpt, rng, group),
      );
    }
  });
  return { geometry: sculpt.build(), turning, obstacles };
}

/** The small copy of a world that stands on the board. */
export function buildTile(world: World, seed: string, detail: number): Group {
  const land = new Land(world.land, seed);
  const group = new Group();
  const cell = detail > 0.9 ? 1.6 : detail > 0.4 ? 2 : 3.5;
  group.add(new Mesh(land.ground(cell, false), solidMaterial));
  const { geometry } = placeScenery(world, land, seed, Math.min(detail, 0.99));
  group.add(new Mesh(geometry, solidMaterial));
  for (const mesh of group.children) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  const water = land.water(detail > 0.4 ? 2.5 : 4, false);
  if (water) group.add(new Mesh(water, waterMaterial));
  return group;
}

export interface BuiltWorld {
  world: World;
  land: Land;
  group: Group;
  obstacles: Obstacle[];
  update(seconds: number): void;
  dispose(): void;
}

export function buildWorld(world: World, seed: string): BuiltWorld {
  const land = new Land(world.land, seed);
  const group = new Group();

  const ground = new Mesh(land.ground(1, true), solidMaterial);
  ground.receiveShadow = true;
  group.add(ground);

  const { geometry, turning, obstacles } = placeScenery(world, land, seed, 1);
  const scenery = new Mesh(geometry, solidMaterial);
  scenery.castShadow = true;
  scenery.receiveShadow = true;
  group.add(scenery);
  for (const { mesh } of turning) group.add(mesh);

  const water = land.water(1.4, true);
  if (water) {
    const surface = new Mesh(water, waterMaterial);
    surface.receiveShadow = true;
    group.add(surface);
  }

  const living: Living[] = [];
  for (const { kind, at, turn, size = 1 } of world.creatures ?? []) {
    const animal = buildCreature(kind, seeded(`${seed} ${kind} ${at}`));
    animal.group.position.set(at[0], land.heightAt(at[0], at[1]), at[1]);
    animal.group.rotation.y = (turn * Math.PI) / 180;
    animal.group.scale.setScalar(size);
    group.add(animal.group);
    living.push(animal);
    obstacles.push({
      x: at[0],
      z: at[1],
      radius: 0.75 * size,
      top: animal.group.position.y + 2 * size,
    });
  }
  if (world.birds) {
    const birds = buildBirds(
      world.birds.count,
      world.birds.color,
      seeded(seed),
    );
    group.add(birds.group);
    living.push(birds);
  }

  const sky = buildSky(world.mood);
  group.add(sky);
  const clouds = buildClouds(world, seed);
  group.add(clouds.drifting, clouds.ring);

  return {
    world,
    land,
    group,
    obstacles,
    update(seconds) {
      for (const animal of living) animal.update(seconds);
      for (const { spin, mesh } of turning) {
        mesh.rotation.z = -(seconds * spin.speed * Math.PI) / 30;
      }
      clouds.drifting.rotation.y = seconds * 0.004;
      clouds.ring.rotation.y = seconds * 0.02;
    },
    dispose() {
      const shared = new Set<Material>([solidMaterial, waterMaterial]);
      group.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        (node.geometry as BufferGeometry).dispose();
        const material = node.material as Material;
        if (!shared.has(material)) material.dispose();
      });
    },
  };
}

function buildSky({ zenith, horizon }: Mood): Mesh {
  const geometry = new SphereGeometry(320, 20, 24);
  const position = geometry.getAttribute("position");
  const tints = new Float32Array(position.count * 3);
  const color = new Color();
  for (let i = 0; i < position.count; i++) {
    const up = Math.max(0, position.getY(i) / 320);
    color.copy(colorOf(horizon)).lerp(colorOf(zenith), Math.min(1, up * 1.7));
    color.toArray(tints, i * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(tints, 3));
  const sky = new Mesh(
    geometry,
    new MeshBasicMaterial({
      vertexColors: true,
      side: BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -1;
  return sky;
}

function buildClouds({ mood, cloudRing }: World, seed: string) {
  const rng = seeded(`${seed} clouds`);
  const material = new MeshLambertMaterial({
    vertexColors: true,
    emissive: colorOf(mood.cloudColor ?? 0xffffff),
    emissiveIntensity: 0.35,
    fog: false,
  });
  const color = mood.cloudColor ?? 0xffffff;
  const puff = (sculpt: Sculpt, size: number) => {
    for (let i = 0; i < 4; i++) {
      const part = size * (0.6 + rng() * 0.6);
      sculpt.add(
        "ball",
        color,
        [
          (i - 1.5) * size * 0.55,
          rng() * size * 0.16,
          (rng() - 0.5) * size * 0.4,
        ],
        [part, part * 0.5, part * 0.8],
      );
    }
  };
  const high = new Sculpt(rng);
  for (let i = 0; i < mood.clouds; i++) {
    const around = (i / mood.clouds) * Math.PI * 2 + rng() * 0.5;
    const away = 130 + rng() * 90;
    high.at(
      [Math.cos(around) * away, 42 + rng() * 30, Math.sin(around) * away],
      -around + Math.PI / 2,
      1,
      () => puff(high, 16 + rng() * 16),
    );
  }
  const drifting = new Mesh(high.build(), material);

  const low = new Sculpt(rng);
  if (cloudRing) {
    for (let i = 0; i < 11; i++) {
      const around = (i / 11) * Math.PI * 2;
      low.at(
        [
          Math.cos(around) * cloudRing.radius,
          rng() * 0.9,
          Math.sin(around) * cloudRing.radius,
        ],
        -around + Math.PI / 2,
        1,
        () => puff(low, 2.6 + rng() * 1.2),
      );
    }
  }
  const ring = new Mesh(low.build(), material);
  if (cloudRing) {
    ring.position.set(cloudRing.at[0], cloudRing.height, cloudRing.at[1]);
  }
  return { drifting, ring };
}

/** Whether the visitor can be at this point at all. */
export function inReach(x: number, z: number): boolean {
  return edgeDistance(x, z) <= REACH;
}
