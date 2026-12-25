import { Fight, fightSpot } from "./fights.ts";
import type { Beat } from "./fights.ts";
import { BONUS_SPECIES, SPECIES } from "./species.ts";
import type { Rarity, Species, Variant } from "./species.ts";

/**
 * The rules of the game, with no drawing or page code.
 *
 * Positions are in the fishing zone: x runs from -ZONE.width / 2 to
 * ZONE.width / 2 with the boat at 0, and depth is measured down from the
 * surface. The zone never depends on the screen, so every screen gets the same
 * chances.
 */
export const ZONE = { width: 180, depth: 100 };
const EDGE = ZONE.width / 2;
const MIN_CAST_DEPTH = 12;
const MAX_CAST_DEPTH = ZONE.depth - 6;

export const FISH_COUNT = 6;

interface RarityRules {
  /** How often it appears, compared with the other rarities. */
  weight: number;
  /** Seconds to react to a bite. */
  hookSeconds: number;
  depth: [min: number, max: number];
  speed: number;
}

export const RULES: Record<Rarity, RarityRules> = {
  common: {
    weight: 65,
    hookSeconds: 1.2,
    depth: [16, 50],
    speed: 9,
  },
  rare: {
    weight: 30,
    hookSeconds: 0.9,
    depth: [44, 76],
    speed: 13,
  },
  legendary: {
    weight: 5,
    hookSeconds: 0.7,
    depth: [78, 90],
    speed: 17,
  },
  // Never swims in by itself
  glitch: {
    weight: 0,
    hookSeconds: 1,
    depth: [16, 90],
    speed: 6,
  },
};

/** The chance that a new fish is golden, whatever the species. */
export const GOLDEN_CHANCE = 0.025;
/** The same for shiny ones. A fish is never both. */
export const SHINY_CHANCE = 0.01;

/** From the tap until the hook hits the water. */
export const CAST_SECONDS = 0.7;
const SINK_SPEED = 70;
const APPROACH_SPEED = 60;
/**
 * The bonus species comes to anyone who casts up and down along the eastern
 * shore this many times in a row, like the glitch it is named after.
 */
export const SHORE_CASTS = 5;
const SHORE = { from: EDGE - 30, upOrDown: 20 };

export interface Point {
  x: number;
  depth: number;
}

export interface Swimmer extends Point {
  key: number;
  species: Species;
  variant?: Variant;
  homeDepth: number;
  direction: 1 | -1;
  age: number;
}

export interface Catch {
  species: Species;
  variant?: Variant;
  weight: number;
}

export type Phase =
  | { name: "idle" }
  | { name: "casting"; time: number }
  | { name: "waiting"; time: number; delay: number }
  | { name: "approaching"; fish: Swimmer }
  | { name: "bite"; time: number; fish: Swimmer }
  | { name: "reeling"; fish: Swimmer; fight: Fight; from: Point };

export type GameEvent =
  | { type: "cast" }
  | { type: "splash" }
  | { type: "bite" }
  | { type: "hooked" }
  | { type: "beat"; beat: Beat }
  /** A tap that did what the beat asked for. */
  | { type: "worked"; beat: Beat }
  | { type: "strain"; beat: Beat }
  | { type: "escaped"; reason: "missed" | "snapped" | "slack" }
  | { type: "caught"; result: Catch };

export type Rng = () => number;

/** The legendary stays away until this few species are missing. */
const LEGENDARY_AT_MISSING = SPECIES.length / 2;

function pickWeighted<T>(
  items: readonly T[],
  weightOf: (item: T) => number,
  rng: Rng,
): T {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= weightOf(item);
    if (roll < 0) return item;
  }
  return items[items.length - 1];
}

/**
 * Picks the next species to swim in. Species that are still missing show up
 * more often, so nobody needs luck to finish.
 */
export function pickSpecies(
  caught: ReadonlySet<string>,
  rng: Rng,
  allowLegendary = true,
): Species {
  const rarities = (Object.keys(RULES) as Rarity[]).filter(
    (rarity) =>
      rarity !== "glitch" && (allowLegendary || rarity !== "legendary"),
  );
  const missing = SPECIES.filter((species) => !caught.has(species.id));
  const rarity = pickWeighted(
    rarities,
    (candidate) => {
      const base = RULES[candidate].weight;
      const isMissing = missing.some((s) => s.rarity === candidate);
      if (missing.length > 0 && !isMissing) return base * 0.35;
      if (candidate === "legendary") {
        if (missing.length > LEGENDARY_AT_MISSING) return 0;
        if (missing.length > 0) return base * (missing.length === 1 ? 10 : 3);
      }
      return base;
    },
    rng,
  );
  return pickWeighted(
    SPECIES.filter((species) => species.rarity === rarity),
    (species) => (caught.has(species.id) ? 1 : 4),
    rng,
  );
}

export function rollVariant(rng: Rng): Variant | undefined {
  const roll = rng();
  if (roll < SHINY_CHANCE) return "shiny";
  return roll < SHINY_CHANCE + GOLDEN_CHANCE ? "golden" : undefined;
}

export function rollWeight(species: Species, rng: Rng): number {
  const [min, max] = species.weight;
  // Squared, so big ones are special
  const pounds = min + (max - min) * rng() ** 2;
  return Math.round(pounds * 10) / 10;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function moveTowards(from: Point, to: Point, step: number): boolean {
  const dx = to.x - from.x;
  const dy = to.depth - from.depth;
  const distance = Math.hypot(dx, dy);
  if (distance <= step) {
    from.x = to.x;
    from.depth = to.depth;
    return true;
  }
  from.x += (dx / distance) * step;
  from.depth += (dy / distance) * step;
  return false;
}

export class Game {
  phase: Phase = { name: "idle" };
  fish: Swimmer[] = [];
  /** Where the line is headed. */
  target: Point = { x: 40, depth: 40 };
  hook: Point = { x: 40, depth: 0 };
  private events: GameEvent[] = [];
  private nextKey = 0;
  private shoreCasts = 0;
  private caught: Set<string>;
  private rng: Rng;

  constructor(caught: Iterable<string> = [], rng: Rng = Math.random) {
    this.caught = new Set(caught);
    this.rng = rng;
    for (let i = 0; i < FISH_COUNT; i++) this.addFish(true);
  }

  /** Starts over with these species caught, after a reset or the cheat. */
  reset(caught: Iterable<string> = []) {
    this.caught = new Set(caught);
    this.shoreCasts = 0;
    this.phase = { name: "idle" };
    this.events = [];
    this.fish = [];
    for (let i = 0; i < FISH_COUNT; i++) this.addFish(true);
  }

  /** Returns what happened since the last call. */
  takeEvents(): GameEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  /**
   * The only input. `point` is where the water was tapped, or null for a tap
   * outside the water, which can still hook or reel a fish.
   */
  tap(point: Point | null) {
    const { phase } = this;
    switch (phase.name) {
      case "idle":
        if (point) this.cast(point);
        break;
      case "waiting":
        // Ignore the second half of a double tap
        if (point && phase.time > 0.4) this.cast(point);
        break;
      case "bite":
        this.events.push({ type: "hooked" });
        this.phase = {
          name: "reeling",
          fish: phase.fish,
          fight: new Fight(phase.fish.species.id, this.rng),
          from: { ...this.hook },
        };
        this.events.push({ type: "beat", beat: this.phase.fight.beat });
        break;
      case "reeling":
        this.reelTap(phase);
        break;
    }
  }

  tick(dt: number) {
    this.moveFish(dt);
    const { phase } = this;
    switch (phase.name) {
      case "casting":
        phase.time += dt;
        if (phase.time >= CAST_SECONDS) {
          this.hook = { x: this.target.x, depth: 0 };
          this.events.push({ type: "splash" });
          this.phase = {
            name: "waiting",
            time: 0,
            delay: this.target.depth / SINK_SPEED + 0.7 + this.rng() * 1.6,
          };
        }
        break;
      case "waiting": {
        phase.time += dt;
        moveTowards(this.hook, this.target, SINK_SPEED * dt);
        if (phase.time < phase.delay) break;
        // The longer the wait, the further away a fish can notice the hook
        const reach = 30 + (phase.time - phase.delay) * 32;
        const fish = this.nearestFish(reach);
        if (fish) this.phase = { name: "approaching", fish };
        break;
      }
      case "approaching": {
        const { fish } = phase;
        fish.direction = this.hook.x >= fish.x ? 1 : -1;
        if (moveTowards(fish, this.hook, APPROACH_SPEED * dt)) {
          this.events.push({ type: "bite" });
          this.phase = { name: "bite", time: 0, fish };
        }
        break;
      }
      case "bite":
        phase.time += dt;
        if (phase.time >= RULES[phase.fish.species.rarity].hookSeconds) {
          this.escape(phase.fish, "missed");
        }
        break;
      case "reeling":
        this.tickReel(phase, dt);
        break;
    }
  }

  private cast(point: Point) {
    const previous = this.target;
    this.target = {
      x: clamp(point.x, -EDGE + 8, EDGE - 8),
      depth: clamp(point.depth, MIN_CAST_DEPTH, MAX_CAST_DEPTH),
    };
    this.phase = { name: "casting", time: 0 };
    this.events.push({ type: "cast" });

    if (this.target.x < SHORE.from) {
      this.shoreCasts = 0;
    } else if (
      this.shoreCasts === 0 ||
      Math.abs(this.target.depth - previous.depth) >= SHORE.upOrDown
    ) {
      this.shoreCasts += 1;
    }
    if (this.shoreCasts >= SHORE_CASTS) {
      this.shoreCasts = 0;
      this.addBonusFish();
    }
  }

  /** Takes the place of another fish, so the lake never holds more. */
  private addBonusFish() {
    const { depth } = this.target;
    this.fish = this.fish.filter((fish) => fish.species !== BONUS_SPECIES);
    this.fish.length = Math.min(this.fish.length, FISH_COUNT - 1);
    this.fish.push({
      key: this.nextKey++,
      species: BONUS_SPECIES,
      variant: this.newVariant(),
      homeDepth: depth,
      depth,
      direction: -1,
      x: EDGE,
      age: 0,
    });
  }

  private reelTap(phase: Extract<Phase, { name: "reeling" }>) {
    const { fight } = phase;
    const { step, beat } = fight;
    const outcome = fight.tap();
    if (outcome === "worked") this.events.push({ type: "worked", beat });
    if (outcome === "strained") this.events.push({ type: "strain", beat });
    this.settle(phase, step);
  }

  private tickReel(phase: Extract<Phase, { name: "reeling" }>, dt: number) {
    const { fight, fish, from } = phase;
    const { step, beat } = fight;
    const outcome = fight.tick(dt);
    if (outcome === "strained") this.events.push({ type: "strain", beat });
    if (outcome === "slack") {
      this.escape(fish, "slack");
      return;
    }
    if (this.settle(phase, step)) return;

    const spot = fightSpot(fight, from);
    spot.x = clamp(spot.x, -EDGE + 4, EDGE - 4);
    moveTowards(this.hook, spot, spot.speed * dt);
    fish.x = this.hook.x;
    fish.depth = this.hook.depth;
  }

  /** Ends the fight if it is over, and otherwise reports a new beat. */
  private settle(
    { fight, fish }: Extract<Phase, { name: "reeling" }>,
    before: Fight["step"],
  ): boolean {
    if (fight.landed) this.land(fish);
    else if (fight.snapped) this.escape(fish, "snapped");
    else if (fight.step.beat !== before.beat) {
      this.events.push({ type: "beat", beat: fight.beat });
    }
    return fight.landed || fight.snapped;
  }

  private land(fish: Swimmer) {
    const weight = rollWeight(fish.species, this.rng);
    this.caught.add(fish.species.id);
    this.removeFish(fish);
    this.phase = { name: "idle" };
    this.events.push({
      type: "caught",
      result: { species: fish.species, variant: fish.variant, weight },
    });
  }

  private escape(
    fish: Swimmer,
    reason: Extract<GameEvent, { type: "escaped" }>["reason"],
  ) {
    this.removeFish(fish);
    this.phase = { name: "idle" };
    this.events.push({ type: "escaped", reason });
  }

  private removeFish(fish: Swimmer) {
    this.fish = this.fish.filter((other) => other !== fish);
    this.addFish();
  }

  /** Only one fish in the lake is special at a time, also while it is hooked. */
  private newVariant(): Variant | undefined {
    const variant = rollVariant(this.rng);
    return this.fish.some((fish) => fish.variant) ? undefined : variant;
  }

  private addFish(anywhere = false) {
    const hasLegendary = this.fish.some(
      (fish) => fish.species.rarity === "legendary",
    );
    const species = pickSpecies(this.caught, this.rng, !hasLegendary);
    const [min, max] = RULES[species.rarity].depth;
    const homeDepth = min + this.rng() * (max - min);
    const direction = this.rng() < 0.5 ? 1 : -1;
    this.fish.push({
      key: this.nextKey++,
      species,
      variant: this.newVariant(),
      homeDepth,
      depth: homeDepth,
      direction,
      x: anywhere ? (this.rng() - 0.5) * ZONE.width * 0.9 : -EDGE * direction,
      age: this.rng() * 10,
    });
  }

  private moveFish(dt: number) {
    const { phase } = this;
    const busy = "fish" in phase ? phase.fish : null;
    for (const fish of [...this.fish]) {
      fish.age += dt;
      if (fish === busy) continue;
      fish.x += fish.direction * RULES[fish.species.rarity].speed * dt;
      const depth = fish.homeDepth + Math.sin(fish.age * 0.8) * 3;
      fish.depth += (depth - fish.depth) * Math.min(1, dt * 2);
      if (fish.x * fish.direction > EDGE) this.removeFish(fish);
    }
  }

  private nearestFish(reach: number): Swimmer | null {
    // Whoever found the bonus species shouldn't lose it to a passing fish
    const bonus = this.fish.find((fish) => fish.species === BONUS_SPECIES);
    if (bonus) return bonus;
    let nearest: Swimmer | null = null;
    let best = reach;
    for (const fish of this.fish) {
      const distance = Math.hypot(
        fish.x - this.hook.x,
        fish.depth - this.hook.depth,
      );
      if (distance <= best) {
        nearest = fish;
        best = distance;
      }
    }
    return nearest;
  }
}
