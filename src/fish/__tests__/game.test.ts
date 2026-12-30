import { describe, it, expect } from "vitest";
import {
  CAST_SECONDS,
  FISH_COUNT,
  CHANCES,
  rollVariant,
  Game,
  RULES,
  SHORE_CASTS,
  ZONE,
  pickSpecies,
  rollWeight,
} from "../game.ts";
import type { GameEvent, Rng } from "../game.ts";
import type { Beat } from "../fights.ts";
import type { Records } from "../save.ts";
import { BONUS_SPECIES, SPECIES, VARIANTS } from "../species.ts";
import type { Species, Variant } from "../species.ts";

function seeded(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STEP = 1 / 30;

function caughtOnce(species: readonly Species[], variant?: Variant): Records {
  return Object.fromEntries(
    species.map(({ id }) => [
      id,
      { count: 1, best: 1, ...(variant && { [variant]: 1 }) },
    ]),
  );
}

function run(game: Game, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds; t += STEP) {
    game.tick(STEP);
    events.push(...game.takeEvents());
  }
  return events;
}

/** Casts at a fish of this species and stops when it bites. */
function gameAtBite(id: string): Game {
  const game = new Game({}, seeded(1));
  const species = SPECIES.find((s) => s.id === id)!;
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

describe("a single attempt", () => {
  it("lands a bluegill in four taps", () => {
    const game = gameAtBite("bluegill");
    game.tap(null);
    const events: GameEvent[] = [];
    for (let i = 0; i < 4; i++) {
      events.push(...run(game, 0.3));
      game.tap(null);
    }
    events.push(...game.takeEvents());
    expect(events.at(-1)).toMatchObject({
      type: "caught",
      result: { species: { id: "bluegill" } },
    });
    expect(game.phase.name).toBe("idle");
    expect(game.fish).toHaveLength(1);
  });

  it("loses the fish when the bite is missed", () => {
    const game = gameAtBite("rabid-squirrel-fish");
    expect(run(game, RULES.legendary.hookSeconds + 0.1)).toContainEqual({
      type: "escaped",
      reason: "missed",
    });
  });

  it("snaps the line after too many mistakes", () => {
    const game = gameAtBite("dolphin-fish");
    game.tap(null);
    const events: GameEvent[] = [];
    for (let i = 0; i < 100 && game.phase.name === "reeling"; i++) {
      // Mashes, but never while the fish is in the air
      if (game.phase.fight.beat !== "leap") game.tap(null);
      events.push(...run(game, 0.1));
    }
    expect(events.filter((e) => e.type === "strain")).toHaveLength(3);
    expect(events).toContainEqual({ type: "escaped", reason: "snapped" });
  });

  it("loses the fish when nobody reels", () => {
    const game = gameAtBite("bluegill");
    game.tap(null);
    expect(run(game, 4)).toContainEqual({ type: "escaped", reason: "slack" });
  });

  it("ignores taps outside the water until there is a bite", () => {
    const game = new Game({}, seeded(1));
    game.tap(null);
    expect(game.phase.name).toBe("idle");
  });

  it("keeps the hook inside the fishing zone", () => {
    const game = new Game({}, seeded(1));
    game.tap({ x: 5000, depth: 5000 });
    expect(game.target.x).toBeLessThan(ZONE.width / 2);
    expect(game.target.depth).toBeLessThan(ZONE.depth);
  });
});

describe("a wider fishing zone", () => {
  const wide = () => new Game({}, seeded(4), CHANCES, ZONE.maxWidth);

  it("holds more fish, and lets the line reach all of them", () => {
    const game = wide();
    expect(game.fishCount).toBe(10);
    for (let i = 0; i < 60; i++) {
      run(game, 1);
      expect(game.fish).toHaveLength(10);
    }
    expect(game.fish.some(({ x }) => Math.abs(x) > ZONE.width / 2)).toBe(true);
    game.tap({ x: 5000, depth: 50 });
    expect(game.target.x).toBe(ZONE.maxWidth / 2 - 8);
  });

  it("adds and removes fish when the window changes size", () => {
    const game = new Game({}, seeded(4));
    game.resize(ZONE.maxWidth);
    expect(game.fish).toHaveLength(10);
    game.resize(ZONE.width);
    expect(game.fish).toHaveLength(FISH_COUNT);
    for (const { x } of game.fish) {
      expect(Math.abs(x)).toBeLessThanOrEqual(game.edge);
    }
  });

  it("keeps the fish on the line and a special one when it shrinks", () => {
    const game = wide();
    for (const fish of game.fish) fish.variant = undefined;
    const special = game.fish.at(-1)!;
    special.variant = "golden";
    special.x = 0;
    game.tap({ x: 140, depth: 50 });
    for (let i = 0; i < 1000 && game.phase.name !== "bite"; i++) {
      game.tick(STEP);
    }
    game.tap(null);
    const { phase } = game;
    if (phase.name !== "reeling") throw new Error("Nothing on the line");
    game.resize(ZONE.width);
    expect(game.fish).toContain(phase.fish);
    expect(game.fish).toContain(special);
    expect(game.fish).toHaveLength(FISH_COUNT);
    expect(game.hook.x).toBeLessThan(game.edge);
    run(game, 0.1);
    expect(phase.fish.x).toBeLessThan(game.edge);
  });
});

describe("the fishing zone", () => {
  it("always holds the same number of fish, with at most one legendary", () => {
    const almostAll = SPECIES.filter((s) => s.rarity !== "legendary");
    const game = new Game(caughtOnce(almostAll), seeded(3));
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
    const game = new Game({}, seeded(1));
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
    const game = new Game({}, seeded(1));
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

describe("golden and shiny fish", () => {
  it("are one in forty and one in a hundred of the fish that swim in", () => {
    const game = new Game({}, seeded(5));
    const seen = new Map<number, string | undefined>();
    for (let i = 0; i < 20000; i++) {
      run(game, 1);
      for (const { key, variant } of game.fish) seen.set(key, variant);
    }
    const share = (variant: string) =>
      [...seen.values()].filter((one) => one === variant).length / seen.size;
    expect(seen.size).toBeGreaterThan(2000);
    expect(share("golden")).toBeGreaterThan(CHANCES.golden - 0.01);
    expect(share("golden")).toBeLessThan(CHANCES.golden + 0.01);
    expect(share("shiny")).toBeGreaterThan(CHANCES.shiny - 0.005);
    expect(share("shiny")).toBeLessThan(CHANCES.shiny + 0.005);
  });

  it("come from one roll, so that both keep their own chance", () => {
    const rolls = Array.from({ length: 1000 }, (_, i) =>
      rollVariant(() => i / 1000),
    );
    expect(rolls.filter((one) => one === "shiny")).toHaveLength(10);
    expect(rolls.filter((one) => one === "golden")).toHaveLength(25);
  });

  it("follow better chances", () => {
    const rolls = Array.from({ length: 1000 }, (_, i) =>
      rollVariant(() => i / 1000, { golden: 0.05, shiny: 0.02 }),
    );
    expect(rolls.filter((one) => one === "shiny")).toHaveLength(20);
    expect(rolls.filter((one) => one === "golden")).toHaveLength(50);
  });

  describe.each(VARIANTS)("in %s", (variant) => {
    // So many of them that a repeat would show up
    const chances = { golden: 0, shiny: 0, [variant]: 0.5 };

    /** The species that swam in with the variant. */
    function seenWith(records: Records): Set<string> {
      const game = new Game(records, seeded(11), chances);
      const seen = new Set<string>();
      for (let i = 0; i < 3000; i++) {
        run(game, 0.5);
        for (const fish of game.fish) {
          if (fish.variant) seen.add(fish.species.id);
        }
      }
      return seen;
    }
    const all = caughtOnce(SPECIES);

    it("are only species that are still missing, down to the last", () => {
      const have = SPECIES.slice(0, 3);
      const seen = seenWith({ ...all, ...caughtOnce(have, variant) });
      for (const { id } of have) expect(seen).not.toContain(id);
      expect(seen.size).toBeGreaterThan(3);
      for (const last of SPECIES) {
        const others = SPECIES.filter((one) => one !== last);
        expect(seenWith({ ...all, ...caughtOnce(others, variant) })).toEqual(
          new Set([last.id]),
        );
      }
    });

    it("can be any species again once all of them were caught", () => {
      expect(seenWith(caughtOnce(SPECIES, variant)).size).toBe(SPECIES.length);
    });

    it("leave the legendary out while it stays away", () => {
      const legendary = SPECIES.find((s) => s.rarity === "legendary")!;
      expect(seenWith({}).has(legendary.id)).toBe(false);
    });

    it("aren't a repeat right after one was caught", () => {
      const game = new Game(all, seeded(2), chances);
      const caught = new Set<string>();
      for (let i = 0; i < 400000 && caught.size < SPECIES.length; i++) {
        if (game.phase.name === "idle") {
          const fish = game.fish.find((one) => one.variant);
          if (fish) game.tap({ x: fish.x, depth: fish.depth });
        } else if (game.phase.name === "bite") {
          game.tap(null);
        } else if (game.phase.name === "reeling") {
          // Wins the fight at once, whatever the fish does
          game.phase.fight.progress = 2;
        }
        game.tick(STEP);
        for (const event of game.takeEvents()) {
          if (event.type !== "caught" || !event.result.variant) continue;
          expect(caught).not.toContain(event.result.species.id);
          caught.add(event.result.species.id);
        }
      }
      expect(caught.size).toBe(SPECIES.length);
    });
  });

  describe("only one at a time", () => {
    const special = (game: Game) => game.fish.filter(({ variant }) => variant);
    const castForBonus = (game: Game) => {
      for (let i = 0; i < SHORE_CASTS; i++) {
        game.tap({ x: ZONE.width / 2 - 5, depth: i % 2 ? 80 : 20 });
        // Long enough to cast again, but too short for a bite
        run(game, CAST_SECONDS + 0.5);
      }
      return game.fish.find(({ species }) => species === BONUS_SPECIES)!;
    };

    it("holds while fish swim by, bite, and are caught or lost", () => {
      const random = seeded(3);
      // Half of the rolls are low enough for a golden or shiny fish
      const game = new Game({}, () => {
        const roll = random();
        return roll < 0.5 ? roll / 20 : roll;
      });
      const seen = new Set<number>();
      let hooked = 0;
      for (let i = 0; i < 60000; i++) {
        // Another cast would start the wait for a bite again
        if (i % 8 === 0 && game.phase.name !== "waiting") {
          game.tap({ x: (random() - 0.5) * 200, depth: 40 });
        }
        game.tick(STEP);
        const found = special(game);
        expect(found.length).toBeLessThanOrEqual(1);
        for (const { key } of found) seen.add(key);
        if (game.phase.name === "reeling" && game.phase.fish.variant) {
          expect(found).toEqual([game.phase.fish]);
          hooked++;
        }
      }
      // It did have the chance to go wrong, and new ones kept coming
      expect(hooked).toBeGreaterThan(0);
      expect(seen.size).toBeGreaterThan(20);
    });

    it("keeps the bonus species normal next to a special fish", () => {
      const game = new Game({}, () => 0.005);
      expect(special(game)).toEqual([game.fish[0]]);
      expect(castForBonus(game).variant).toBeUndefined();
      expect(special(game)).toHaveLength(1);
    });

    it("keeps the bonus species normal instead of a repeat", () => {
      const shinyOnce = caughtOnce([BONUS_SPECIES], "shiny");
      for (const [records, variant] of [
        [shinyOnce, undefined],
        [{ ...shinyOnce, ...caughtOnce(SPECIES, "shiny") }, "shiny"],
      ] as const) {
        const game = new Game(records, () => 0.005);
        for (const fish of game.fish) fish.variant = undefined;
        expect(castForBonus(game).variant).toBe(variant);
      }
    });

    it("lets the bonus species be the special one", () => {
      const game = new Game({}, () => 0.005);
      for (const fish of game.fish) fish.variant = undefined;
      const bonus = castForBonus(game);
      expect(bonus.variant).toBe("shiny");
      expect(special(game)).toEqual([bonus]);
    });
  });

  it.each(["golden", "shiny", undefined] as const)(
    "are caught as they are: %s",
    (v) => {
      const game = gameAtBite("bluegill");
      if (game.phase.name !== "bite") throw new Error("no bite");
      game.phase.fish.variant = v;
      game.tap(null);
      const events: GameEvent[] = [];
      for (let i = 0; i < 4; i++) {
        events.push(...run(game, 0.3));
        game.tap(null);
      }
      events.push(...game.takeEvents());
      const caught = events.find((e) => e.type === "caught");
      expect(caught?.result.variant).toBe(v);
    },
  );
});

describe("bait", () => {
  /** Without a golden or shiny fish, which would keep the bait dry. */
  function calmGame(records: Records = {}, seed = 1): Game {
    const game = new Game(records, seeded(seed));
    for (const fish of game.fish) fish.variant = undefined;
    return game;
  }
  const staying = (game: Game) => game.fish.filter((fish) => !fish.leaving);
  const all = caughtOnce(SPECIES);

  it("swaps every fish for new ones, with one golden or shiny", () => {
    for (let seed = 0; seed < 200; seed++) {
      const game = calmGame({}, seed);
      const before = game.fish.map(({ key }) => key);
      expect(game.bait()).toBe(true);
      const fresh = staying(game);
      expect(fresh).toHaveLength(FISH_COUNT);
      for (const { key } of fresh) expect(before).not.toContain(key);
      const special = fresh.filter(({ variant }) => variant);
      expect(special).toHaveLength(1);
      // From the edge, at its own speed
      expect(Math.abs(special[0].x)).toBe(ZONE.width / 2);
      expect(special[0].dash).toBeUndefined();
      expect(
        fresh.filter(({ species }) => species.rarity === "legendary").length,
      ).toBeLessThanOrEqual(1);
      run(game, 2);
      expect(game.fish).toHaveLength(FISH_COUNT);
      expect(game.fish.some(({ leaving }) => leaving)).toBe(false);
    }
  });

  it("does nothing while the line is out or a special fish is here", () => {
    const game = calmGame();
    game.tap({ x: 0, depth: 50 });
    expect(game.bait()).toBe(false);
    const lucky = calmGame();
    lucky.fish[0].variant = "shiny";
    const before = [...lucky.fish];
    expect(lucky.bait()).toBe(false);
    expect(lucky.fish).toEqual(before);
  });

  it("only brings looks that are missing, down to the last", () => {
    for (const variant of VARIANTS) {
      const others = VARIANTS.filter((one) => one !== variant);
      for (const last of SPECIES) {
        const records = structuredClone(all);
        for (const { id } of SPECIES) {
          for (const other of others) records[id][other] = 1;
          if (id !== last.id) records[id][variant] = 1;
        }
        const game = calmGame(records);
        game.bait();
        expect(game.fish[0]).toMatchObject({ species: last, variant });
      }
    }
  });

  it("still brings a special fish when nothing is missing", () => {
    const records = structuredClone(all);
    for (const { id } of SPECIES) {
      for (const variant of VARIANTS) records[id][variant] = 1;
    }
    const seen = new Set<string>();
    for (let seed = 0; seed < 300; seed++) {
      const game = calmGame(records, seed);
      game.bait();
      seen.add(`${game.fish[0].variant} ${game.fish[0].species.id}`);
    }
    expect(seen.size).toBe(SPECIES.length * VARIANTS.length);
  });

  it("keeps the legendary away as long as it would stay away anyway", () => {
    for (let seed = 0; seed < 300; seed++) {
      const game = calmGame({}, seed);
      game.bait();
      expect(game.fish[0].species.rarity).not.toBe("legendary");
    }
  });

  it("leaves no scared fish to catch, and room for the bonus species", () => {
    const game = calmGame();
    game.bait();
    const special = game.fish[0];
    for (let i = 0; i < SHORE_CASTS; i++) {
      game.tap({ x: ZONE.width / 2 - 5, depth: i % 2 ? 80 : 20 });
      for (const fish of game.fish) if (fish.leaving) fish.x = 0;
      run(game, CAST_SECONDS + 0.5);
      if ("fish" in game.phase) expect(game.phase.fish.leaving).toBeFalsy();
    }
    expect(game.fish.some(({ species }) => species === BONUS_SPECIES)).toBe(
      true,
    );
    expect(game.fish.length).toBeLessThanOrEqual(FISH_COUNT);
    expect(special.leaving).toBeUndefined();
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
   * the time, misses some bites and cues, miscounts bubbles, and sometimes
   * keeps tapping when the fish says no.
   */
  function minutesToComplete(seed: number): number {
    const rng = seeded(seed);
    const game = new Game({}, seeded(seed + 1000));
    const caught = new Set<string>();
    let seconds = 0;
    let wait = 0;

    /** How long until the next tap. Another beat can cut it short. */
    function react(beat: Beat): number {
      const sharp = rng();
      switch (beat) {
        case "calm":
        case "heavy":
        case "flush":
        case "leap":
        case "sputter":
        case "answer":
          return 0.35 + rng() * 0.3;
        case "flash":
          return sharp < 0.2 ? 9 : 0.3 + rng() * 0.45;
        case "climb":
          return sharp < 0.25 ? 9 : 0.6;
        case "fake":
          return sharp < 0.5 ? 0.6 : 9;
        case "ask":
        case "rush":
          return 9;
        default:
          return sharp < 0.25 ? 0.4 : 9;
      }
    }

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
        if (event.type === "beat") wait = react(event.beat);
        if (event.type === "strain") wait = rng() < 0.5 ? 0.45 : 9;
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

  const times = Array.from({ length: 200 }, (_, i) =>
    minutesToComplete(i),
  ).sort((a, b) => a - b);

  it("lets half of all new players finish within five minutes", () => {
    expect(times[100]).toBeGreaterThan(2);
    expect(times[100]).toBeLessThan(5);
  });

  it("lets nine in ten finish within ten minutes", () => {
    expect(times[180]).toBeLessThan(10);
  });
});
