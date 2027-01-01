import { describe, expect, it } from "vitest";
import { Player, RUN, WALK, distanceTo } from "../player.ts";
import type { Ground } from "../player.ts";
import type { Solid } from "../parts.ts";

const flat: Ground = { heightAt: () => 1 };
const anywhere = () => true;
const still = { x: 0, z: 0, run: false, jump: false };
const east = { ...still, x: 1 };

function walk(player: Player, wish: typeof still, seconds: number) {
  for (let t = 0; t < seconds; t += 1 / 60) player.step(wish, 1 / 60);
}

function playerOn(ground: Ground, solids: Solid[] = [], reach = anywhere) {
  const player = new Player(ground, solids, reach);
  player.place(0, 0, 0);
  return player;
}

describe("Player", () => {
  it("walks, and runs faster", () => {
    const walker = playerOn(flat);
    walk(walker, east, 2);
    expect(walker.x).toBeCloseTo(WALK * 2, 0);
    const runner = playerOn(flat);
    walk(runner, { ...east, run: true }, 2);
    expect(runner.x).toBeCloseTo(RUN * 2, 0);
  });

  it("stops at a wall, and slides along it", () => {
    const wall = { x: 3, z: 0, width: 1, depth: 20, turn: 0, top: 5 };
    const player = playerOn(flat, [wall]);
    walk(player, { ...east, x: 0.7, z: 0.7 }, 4);
    expect(player.x).toBeLessThan(2.5);
    expect(player.z).toBeGreaterThan(3);
  });

  it("walks up a low step, and stands on it", () => {
    const step = { x: 3, z: 0, width: 3, depth: 3, turn: 0, top: 1.4 };
    const player = playerOn(flat, [step]);
    walk(player, east, 1);
    expect(player.y).toBeCloseTo(1.4, 1);
  });

  it("steps from the end of a bridge up onto the bank", () => {
    const bridge = { x: 0, z: 0, width: 4, depth: 3, turn: 0, top: 0.7 };
    const bank = { heightAt: (x: number) => (Math.abs(x) < 1.9 ? -2 : 1) };
    const player = playerOn(bank, [bridge]);
    player.y = 0.7;
    walk(player, east, 2);
    expect(player.x).toBeGreaterThan(3);
    expect(player.y).toBeCloseTo(1, 1);
  });

  it("jumps, and lands again", () => {
    const player = playerOn(flat);
    player.step({ ...still, jump: true }, 1 / 60);
    walk(player, still, 0.3);
    expect(player.inAir).toBe(true);
    expect(player.y).toBeGreaterThan(1.7);
    walk(player, still, 1);
    expect(player.inAir).toBe(false);
    expect(player.y).toBeCloseTo(1, 2);
  });

  it("stays out of deep water, off cliffs and inside the world", () => {
    const shore = playerOn({ heightAt: (x) => 1 - x * 0.5 });
    walk(shore, east, 10);
    expect(shore.x).toBeLessThan(3);
    const cliff = playerOn({ heightAt: (x) => Math.max(0, x - 2) * 4 });
    walk(cliff, east, 10);
    expect(cliff.x).toBeLessThan(2.3);
    const edge = new Player(flat, [], (x) => x < 5);
    edge.place(0, 0, 0);
    walk(edge, east, 10);
    expect(edge.x).toBeLessThan(5);
  });
});

describe("distanceTo", () => {
  it("points out of a turned box", () => {
    const box = { x: 0, z: 0, width: 4, depth: 1, turn: Math.PI / 2, top: 1 };
    const { away, outX } = distanceTo(box, 1.5, 0);
    expect(away).toBeCloseTo(1);
    expect(outX).toBeCloseTo(1);
  });
});
