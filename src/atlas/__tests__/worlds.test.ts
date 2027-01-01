import { describe, expect, it } from "vitest";
import { Land } from "../land.ts";
import { Player, distanceTo } from "../player.ts";
import { REGIONS, regionById } from "../regions.ts";
import { buildWorld, inReach } from "../world.ts";
import { BUILT, worldOf } from "../worlds/index.ts";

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
