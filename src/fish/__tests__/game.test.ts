import { describe, it, expect } from "vitest";
import {
  FISH_COUNT,
  Game,
  MAX_STRAIN,
  RULES,
  SHORE_CASTS,
  ZONE,
  pickSpecies,
  rollWeight,
} from "../game.ts";
import type { GameEvent, Phase, Rng } from "../game.ts";
import { BONUS_SPECIES, SPECIES } from "../species.ts";
import type { Rarity } from "../species.ts";

function seeded(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STEP = 1 / 30;

function run(game: Game, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds; t += STEP) {
    game.tick(STEP);
    events.push(...game.takeEvents());
  }
  return events;
}

/** Casts at a fish of this rarity and stops when it bites. */
function gameAtBite(rarity: Rarity): Game {
  const game = new Game([], seeded(1));
  const species = SPECIES.find((s) => s.rarity === rarity)!;
  game.fish = game.fish.slice(0, 1);
  Object.assign(game.fish[0], {
    species,
    x: -50,
    direction: 1,
    depth: 50,
    homeDepth: 50,
  });
  game.tap({ x: 0, depth: 50 });
  for (let i = 0; i < 1000 && game.phase.name !== "bite"; i++) game.tick(STEP);
  expect(game.phase).toMatchObject({ name: "bite", fish: { species } });
  game.takeEvents();
  return game;
}

type Reeling = Extract<Phase, { name: "reeling" }>;

describe("a single attempt", () => {
  it("lands a common fish in four taps", () => {
    const game = gameAtBite("common");
    game.tap(null);
    const events: GameEvent[] = [];
    for (let i = 0; i < RULES.common.taps; i++) {
      events.push(...run(game, 0.3));
      game.tap(null);
    }
    events.push(...game.takeEvents());
    expect(events.at(-1)).toMatchObject({
      type: "caught",
      result: { species: { rarity: "common" } },
    });
    expect(game.phase.name).toBe("idle");
    expect(game.fish).toHaveLength(1);
  });

  it("loses the fish when the bite is missed", () => {
    const game = gameAtBite("legendary");
    expect(run(game, RULES.legendary.hookSeconds + 0.1)).toContainEqual({
      type: "escaped",
      reason: "missed",
    });
  });

  it("snaps the line when tapping through a pull", () => {
    const game = gameAtBite("rare");
    game.tap(null);
    while ((game.phase as Reeling).pull === 0) {
      run(game, 0.2);
      game.tap(null);
    }
    (game.phase as Reeling).pull = 5;
    run(game, 0.5);
    game.takeEvents();
    for (let i = 0; i < MAX_STRAIN; i++) {
      game.tap(null);
      run(game, 0.2);
      if (i < MAX_STRAIN - 1) expect(game.phase.name).toBe("reeling");
    }
    expect(game.phase.name).toBe("idle");
  });

  it("loses the fish when nobody reels", () => {
    const game = gameAtBite("common");
    game.tap(null);
    expect(run(game, 4)).toContainEqual({ type: "escaped", reason: "slack" });
  });

  it("ignores taps outside the water until there is a bite", () => {
    const game = new Game([], seeded(1));
    game.tap(null);
    expect(game.phase.name).toBe("idle");
  });

  it("keeps the hook inside the fishing zone", () => {
    const game = new Game([], seeded(1));
    game.tap({ x: 5000, depth: 5000 });
    expect(game.target.x).toBeLessThan(ZONE.width / 2);
    expect(game.target.depth).toBeLessThan(ZONE.depth);
  });
});

describe("the fishing zone", () => {
  it("always holds the same number of fish, with at most one legendary", () => {
    const almostAll = SPECIES.filter((s) => s.rarity !== "legendary");
    const game = new Game(
      almostAll.map((s) => s.id),
      seeded(3),
    );
    for (let i = 0; i < 300; i++) {
      run(game, 1);
      expect(game.fish).toHaveLength(FISH_COUNT);
      const legendary = game.fish.filter(
        (f) => f.species.rarity === "legendary",
      );
      expect(legendary.length).toBeLessThanOrEqual(1);
    }
  });
});

describe("the bonus species", () => {
  const isBonus = (f: { species: unknown }) => f.species === BONUS_SPECIES;

  /** Casts at each depth in turn, before anything can bite. */
  function castAt(game: Game, x: number, depths: number[]) {
    for (const depth of depths) {
      game.tap({ x, depth });
      run(game, 1.2);
    }
  }
  const upAndDown = Array.from({ length: SHORE_CASTS }, (_, i) =>
    i % 2 ? 70 : 30,
  );

  it("takes the hook after casting up and down along the eastern shore", () => {
    const game = new Game([], seeded(1));
    castAt(game, 80, upAndDown);
    expect(game.fish.filter(isBonus)).toHaveLength(1);
    expect(game.fish).toHaveLength(FISH_COUNT);
    for (let i = 0; i < 1000 && game.phase.name !== "bite"; i++) {
      game.tick(STEP);
    }
    expect(game.phase).toMatchObject({ fish: { species: BONUS_SPECIES } });
  });

  it.each([
    ["too few casts", 80, upAndDown.slice(1)],
    ["casts at one depth", 80, upAndDown.map(() => 50)],
    ["casts elsewhere", 0, upAndDown],
    ["the western shore", -80, upAndDown],
  ])("stays away after %s", (_, x, depths) => {
    const game = new Game([], seeded(1));
    castAt(game, x, depths);
    expect(game.fish.some(isBonus)).toBe(false);
  });
});

describe("pickSpecies", () => {
  const legendary = SPECIES.find((s) => s.rarity === "legendary")!;
  const others = SPECIES.filter((s) => s !== legendary).map((s) => s.id);

  function legendaryShare(caught: string[]): number {
    const rng = seeded(7);
    const have = new Set(caught);
    let hits = 0;
    for (let i = 0; i < 4000; i++) {
      if (pickSpecies(have, rng) === legendary) hits++;
    }
    return hits / 4000;
  }

  it("keeps the legendary away until half of the species are caught", () => {
    expect(legendaryShare([])).toBe(0);
    expect(legendaryShare(others.slice(0, 3))).toBe(0);
    expect(legendaryShare(others.slice(0, 4))).toBeGreaterThan(0);
  });

  it("brings the legendary in often when only that one is missing", () => {
    expect(legendaryShare(others)).toBeGreaterThan(0.3);
    expect(legendaryShare([...others, legendary.id])).toBeLessThan(0.1);
  });
});

describe("rollWeight", () => {
  it("stays inside the range of the species", () => {
    for (const species of SPECIES) {
      expect(rollWeight(species, () => 0)).toBe(species.weight[0]);
      expect(rollWeight(species, () => 0.9999)).toBeLessThanOrEqual(
        species.weight[1],
      );
    }
  });
});

describe("game length", () => {
  /**
   * Plays like a person who is new to this: aims at a big fish about half of
   * the time, misses some bites, and is slow to notice some of the pulls.
   */
  function minutesToComplete(seed: number): number {
    const rng = seeded(seed);
    const game = new Game([], seeded(seed + 1000));
    const caught = new Set<string>();
    let seconds = 0;
    let wait = 0;
    while (caught.size < SPECIES.length && seconds < 3600) {
      game.tick(STEP);
      seconds += STEP;
      wait -= STEP;
      for (const event of game.takeEvents()) {
        if (event.type === "caught") {
          caught.add(event.result.species.id);
          seconds += 5; // Reading the catch card
        }
        if (event.type === "bite") wait = rng() < 0.2 ? 9 : 0.5;
        if (event.type === "pull") wait = rng() < 0.25 ? 0.4 : 1.9;
        if (event.type === "strain") wait = rng() < 0.5 ? 0.35 : 1.2;
        if (event.type === "escaped") wait = 2;
      }
      if (wait > 0) continue;
      const { name } = game.phase;
      if (name === "idle") {
        const deepest = game.fish.reduce((a, b) =>
          b.homeDepth > a.homeDepth ? b : a,
        );
        const aim = rng() < 0.5 ? deepest : game.fish[0];
        game.tap({ x: aim.x + aim.direction * 25, depth: aim.depth });
      } else if (name === "bite" || name === "reeling") {
        game.tap(null);
        wait = 0.35;
      }
    }
    return seconds / 60;
  }

  it("lets nine in ten new players finish within about ten minutes", () => {
    const times = Array.from({ length: 200 }, (_, i) =>
      minutesToComplete(i),
    ).sort((a, b) => a - b);
    expect(times[100]).toBeGreaterThan(2);
    expect(times[180]).toBeLessThan(10);
  });
});
