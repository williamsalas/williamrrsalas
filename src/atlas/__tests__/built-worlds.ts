import { describe, expect, it } from "vitest";
import { Player, distanceTo } from "../player.ts";
import { regionById } from "../regions.ts";
import { buildTile, buildWorld, inReach } from "../world.ts";
import type { World } from "../world.ts";
import { BUILT } from "../worlds/index.ts";

/** Whether the visitor could walk from the start to this point. */
function canReach(world: World, id: string) {
  const { land, obstacles } = buildWorld(world, id);
  const player = new Player(land, obstacles, inReach);
  const cell = 0.5;
  const key = (i: number, j: number) => `${i},${j}`;
  const [startX, startZ] = world.start.at.map((n) => Math.round(n / cell));
  // The height of the feet at each place, because bridges are above the water
  const seen = new Map([
    [key(startX, startZ), land.heightAt(startX * cell, startZ * cell)],
  ]);
  const queue = [[startX, startZ]];
  for (const [i, j] of queue) {
    const feet = seen.get(key(i, j))!;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const [x, z] = [(i + di) * cell, (j + dj) * cell];
      if (seen.has(key(i + di, j + dj)) || !inReach(x, z)) continue;
      const blocked = obstacles.some(
        (solid) =>
          solid.top > feet + 0.45 && distanceTo(solid, x, z).away <= 0.36,
      );
      const floor = player.floorAt(x, z, feet);
      const onLand = floor === land.heightAt(x, z);
      if (blocked || floor < -0.4) continue;
      if (onLand && floor - feet > cell * 1.4) continue;
      seen.set(key(i + di, j + dj), floor);
      queue.push([i + di, j + dj]);
    }
  }
  return ([x, z]: readonly [number, number]) =>
    [...seen.keys()].some((text) => {
      const [i, j] = text.split(",").map(Number);
      return Math.hypot(i * cell - x, j * cell - z) < 1.5;
    });
}

/** One of `of` parts of the finished worlds, because test files run in parallel. */
export function testBuiltWorlds(part: number, of: number) {
  const worlds = Object.entries(BUILT).filter((_, i) => i % of === part);
  describe.each(worlds)("%s", (id, world) => {
    it("belongs to a region", () => {
      expect(regionById(id)).toBeDefined();
    });

    it("has a note and two or three spots, all with a source", () => {
      expect(world.place).not.toBe("");
      expect(world.sources.length).toBeGreaterThan(0);
      expect(world.spots.length).toBeGreaterThanOrEqual(2);
      expect(world.spots.length).toBeLessThanOrEqual(3);
      // A save knows a spot by its title
      expect(new Set(world.spots.map(({ title }) => title)).size).toBe(
        world.spots.length,
      );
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
}
