import { describe, expect, it } from "vitest";
import { Land } from "../land.ts";
import { Player, distanceTo } from "../player.ts";
import { REGIONS, regionById } from "../regions.ts";
import { buildTile, buildWorld, inReach } from "../world.ts";
import type { World } from "../world.ts";
import { BUILT, worldOf } from "../worlds/index.ts";

/** Whether the visitor could walk from the start to this point. */
function canReach(world: World, id: string) {
  const { land, obstacles } = buildWorld(world, id);
  const player = new Player(land, obstacles, inReach);
  const cell = 0.5;
  const key = (x: number, z: number) => `${x},${z}`;
  const first = world.start.at.map((n) => Math.round(n / cell)) as [
    number,
    number,
  ];
  const seen = new Set([key(...first)]);
  const queue = [first];
  const free = (x: number, z: number) => {
    if (!inReach(x, z) || land.heightAt(x, z) < -0.4) return false;
    const close = obstacles.filter(
      (solid) => distanceTo(solid, x, z).away <= 0.36,
    );
    if (close.length === 0) return true;
    const floor = player.floorAt(x, z, land.heightAt(x, z));
    return close.every((solid) => solid.top <= floor + 0.45);
  };
  while (queue.length > 0) {
    const [i, j] = queue.shift()!;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const [x, z] = [(i + di) * cell, (j + dj) * cell];
      if (seen.has(key(i + di, j + dj)) || !free(x, z)) continue;
      const climb = land.heightAt(x, z) - land.heightAt(i * cell, j * cell);
      if (climb > cell * 1.4) continue;
      seen.add(key(i + di, j + dj));
      queue.push([i + di, j + dj]);
    }
  }
  return ([x, z]: readonly [number, number]) =>
    [...seen].some((text) => {
      const [i, j] = text.split(",").map(Number);
      return Math.hypot(i * cell - x, j * cell - z) < 1.5;
    });
}

describe.each(Object.entries(BUILT))("%s", (id, world) => {
  it("belongs to a region", () => {
    expect(regionById(id)).toBeDefined();
  });

  it("has a note and two or three spots, all with a source", () => {
    expect(world.place).not.toBe("");
    expect(world.sources.length).toBeGreaterThan(0);
    expect(world.spots.length).toBeGreaterThanOrEqual(2);
    expect(world.spots.length).toBeLessThanOrEqual(3);
    for (const url of [
      ...world.sources,
      ...world.spots.map(({ source }) => source),
    ]) {
      expect(new URL(url).protocol).toBe("https:");
    }
  });

  it("lets the visitor walk to every spot", () => {
    const reached = canReach(world, id);
    for (const { title, at } of world.spots) {
      expect(reached(at), title).toBe(true);
    }
  });

  it("is light enough for a phone", () => {
    const triangles = (group: ReturnType<typeof buildTile>) => {
      let count = 0;
      group.traverse((node) => {
        const { geometry } = node as unknown as {
          geometry?: { getAttribute(name: string): { count: number } };
        };
        if (geometry) count += geometry.getAttribute("position").count / 3;
      });
      return count;
    };
    expect(triangles(buildWorld(world, id).group)).toBeLessThan(160_000);
    expect(triangles(buildTile(world, id, 1))).toBeLessThan(60_000);
  });
});

describe("generated worlds", () => {
  it("start on dry land, clear of everything, for every region", () => {
    // One region of each landscape, because building all 302 takes too long
    const seen = new Set<string>();
    const samples = REGIONS.filter(
      ({ landscape }) => !seen.has(landscape) && seen.add(landscape),
    );
    expect(samples).toHaveLength(12);
    for (const region of samples) {
      const world = worldOf(region);
      const { land, obstacles } = buildWorld(world, region.id);
      const [x, z] = world.start.at;
      expect(land.heightAt(x, z), region.name).toBeGreaterThan(0.5);
      for (const solid of obstacles) {
        expect(distanceTo(solid, x, z).away, region.name).toBeGreaterThan(0.4);
      }
    }
  });

  it("let the visitor walk from the start to the house, in every region", () => {
    for (const region of REGIONS) {
      if (Object.hasOwn(BUILT, region.id)) continue;
      const world = worldOf(region);
      const land = new Land(world.land, region.id);
      const player = new Player(land, [], inReach);
      player.place(...world.start.at, Math.PI);
      const [, ...points] = world.land.paths![0].points;
      for (const [x, z] of points) {
        for (let tries = 0; tries < 300; tries++) {
          const [dx, dz] = [x - player.x, z - player.z];
          const away = Math.hypot(dx, dz);
          if (away < 0.5) break;
          const wish = { x: dx / away, z: dz / away, run: true, jump: false };
          player.step(wish, 1 / 20);
        }
        const left = Math.hypot(x - player.x, z - player.z);
        expect(left, `${region.name} at ${x}, ${z}`).toBeLessThan(0.5);
      }
    }
  });

  it("say that they aren't built yet", () => {
    expect(worldOf(regionById("iceland")!).note).toContain("Nobody has built");
  });
});
