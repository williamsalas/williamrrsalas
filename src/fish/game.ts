import { Fight, fightSpot } from "./fights.ts";
import type { Beat } from "./fights.ts";
import { BONUS_SPECIES, SPECIES, VARIANTS } from "./species.ts";
import type { Rarity, Species, Variant } from "./species.ts";
import type { Records } from "./save.ts";

/**
 * The rules of the game, with no drawing or page code.
 *
 * Positions are in the fishing zone: the boat is at x = 0 in the middle, and
 * depth is measured down from the surface. The zone is wider on wide screens,
 * with more fish in it, so every screen gets the same chances.
 */
export const ZONE = { width: 180, maxWidth: 300, depth: 100 };
const MIN_CAST_DEPTH = 12;
const MAX_CAST_DEPTH = ZONE.depth - 6;

/** In the narrowest zone. */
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

export type Chances = Record<Variant, number>;

/** The chance that a new fish is golden or shiny. It is never both. */
export const CHANCES: Chances = { golden: 0.025, shiny: 0.01 };

/** From the tap until the hook hits the water. */
export const CAST_SECONDS = 0.7;
const SINK_SPEED = 70;
/** How fast fish flee from the bait, and how fast new ones come for it. */
const DASH_SPEED = 90;
const APPROACH_SPEED = 60;
/**
 * The bonus species comes to anyone who casts up and down along the eastern
 * shore this many times in a row, like the glitch it is named after.
 */
export const SHORE_CASTS = 5;
const SHORE = { width: 30, upOrDown: 20 };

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
  /** How much further it swims in a hurry, after bait. */
  dash?: number;
  /** Scared off by the bait, so it can't be caught and nothing replaces it. */
  leaving?: boolean;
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

/**
 * Picks the species of a golden or shiny fish: always one that is missing in
 * that variant. Says nothing if none of those can swim in right now.
 */
export function pickMissing(
  caught: ReadonlySet<string>,
  caughtInVariant: ReadonlySet<string>,
  rng: Rng,
  allowLegendary = true,
): Species | undefined {
  const legendary =
    allowLegendary &&
    SPECIES.filter(({ id }) => !caught.has(id)).length <= LEGENDARY_AT_MISSING;
  const missing = SPECIES.filter(
    ({ id, rarity }) =>
      !caughtInVariant.has(id) && (legendary || rarity !== "legendary"),
  );
  if (missing.length === 0) return undefined;
  return pickWeighted(missing, ({ rarity }) => RULES[rarity].weight, rng);
}

export function rollVariant(
  rng: Rng,
  { golden, shiny }: Chances = CHANCES,
): Variant | undefined {
  const roll = rng();
  if (roll < shiny) return "shiny";
  return roll < shiny + golden ? "golden" : undefined;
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
  private caught = new Set<string>();
  /** The species that were caught in each variant. */
  private variants = { golden: new Set<string>(), shiny: new Set<string>() };
  private rng: Rng;
  /** Better ones are a reward, so they can change while playing. */
  chances = CHANCES;
  private width: number;

  constructor(
    records: Records = {},
    rng: Rng = Math.random,
    chances: Chances = CHANCES,
    width = ZONE.width,
  ) {
    this.rng = rng;
    this.width = width;
    this.reset(records, chances);
  }

  /** Starts over with these catches, after a reset or the cheat. */
  reset(records: Records = {}, chances: Chances = CHANCES) {
    const ids = Object.keys(records);
    this.caught = new Set(ids);
    for (const variant of VARIANTS) {
      this.variants[variant] = new Set(
        ids.filter((id) => records[id][variant]),
      );
    }
    this.chances = chances;
    this.shoreCasts = 0;
    this.phase = { name: "idle" };
    this.events = [];
    this.fish = [];
    for (let i = 0; i < this.fishCount; i++) this.addFish(true);
  }

  /** How far the fishing zone reaches to each side of the boat. */
  get edge(): number {
    return this.width / 2;
  }

  /** The same crowd on every screen: a wider zone holds more fish. */
  get fishCount(): number {
    return Math.floor((FISH_COUNT * this.width) / ZONE.width);
  }

  /** Changes the width of the zone, and spreads the fish out over it. */
  resize(width: number) {
    if (width === this.width) return;
    const stretch = width / this.width;
    this.width = width;
    const { phase } = this;
    const busy = "fish" in phase ? phase.fish : null;
    for (const fish of this.fish) if (fish !== busy) fish.x *= stretch;
    // What is on the line stays where it is, unless the zone ends before that
    for (const spot of [this.target, this.hook, busy]) {
      if (spot) spot.x = this.withinReach(spot.x);
    }

    const extra =
      this.fish.filter(({ leaving }) => !leaving).length - this.fishCount;
    for (let i = extra; i < 0; i++) this.addFish(true);
    if (extra <= 0) return;
    // Nobody loses a special fish by making the window smaller
    const plain = this.fish.filter(
      (fish) =>
        fish !== busy &&
        !fish.leaving &&
        !fish.variant &&
        fish.species !== BONUS_SPECIES,
    );
    const dropped = new Set(plain.slice(-extra));
    this.fish = this.fish.filter((fish) => !dropped.has(fish));
  }

  /** The closest place that the line can reach. */
  withinReach(x: number): number {
    return clamp(x, -this.edge + 8, this.edge - 8);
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

  /** Whether a golden or shiny fish is around, also while it is hooked. */
  get hasSpecial(): boolean {
    return this.fish.some((fish) => fish.variant);
  }

  /**
   * Swaps every fish for new ones, and the first is golden or shiny. Does
   * nothing while the line is out or such a fish is already here.
   */
  bait(): boolean {
    if (this.phase.name !== "idle" || this.hasSpecial) return false;
    const scared = this.fish;
    this.fish = [];
    // From the edge at its own speed, so there is time to reach it
    this.addFish(false, this.baitedFish());
    while (this.fish.length < this.fishCount) {
      this.addFish();
      this.fish[this.fish.length - 1].dash = this.rng() * this.width * 0.8;
    }
    for (const fish of scared) {
      fish.leaving = true;
      fish.direction = fish.x < 0 ? -1 : 1;
    }
    this.fish.push(...scared);
    return true;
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
      x: this.withinReach(point.x),
      depth: clamp(point.depth, MIN_CAST_DEPTH, MAX_CAST_DEPTH),
    };
    this.phase = { name: "casting", time: 0 };
    this.events.push({ type: "cast" });

    if (this.target.x < this.edge - SHORE.width) {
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
    this.fish = this.fish.filter(
      (fish) => fish.species !== BONUS_SPECIES && !fish.leaving,
    );
    this.fish.length = Math.min(this.fish.length, this.fishCount - 1);
    this.fish.push({
      key: this.nextKey++,
      species: BONUS_SPECIES,
      variant: this.bonusVariant(),
      homeDepth: depth,
      depth,
      direction: -1,
      x: this.edge,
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
    spot.x = clamp(spot.x, -this.edge + 4, this.edge - 4);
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
    if (fish.variant) this.variants[fish.variant].add(fish.species.id);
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
    if (!fish.leaving) this.addFish();
  }

  /** Only one fish in the lake is special at a time, also while it is hooked. */
  private newVariant(): Variant | undefined {
    const variant = rollVariant(this.rng, this.chances);
    return this.hasSpecial ? undefined : variant;
  }

  /** Once every species was caught in a variant, all of them can return. */
  private isComplete(variant: Variant): boolean {
    return SPECIES.every(({ id }) => this.variants[variant].has(id));
  }

  /** Normal instead of golden or shiny, if it would only be a repeat. */
  private bonusVariant(): Variant | undefined {
    const variant = this.newVariant();
    if (!variant || this.isComplete(variant)) return variant;
    return this.variants[variant].has(BONUS_SPECIES.id) ? undefined : variant;
  }

  /** What swims in next. A golden or shiny fish is never a repeat. */
  private nextFish(): Pick<Swimmer, "species" | "variant"> {
    const { caught, rng, variants } = this;
    const allowLegendary = !this.fish.some(
      (fish) => fish.species.rarity === "legendary",
    );
    const variant = this.newVariant();
    if (!variant || this.isComplete(variant)) {
      return { species: pickSpecies(caught, rng, allowLegendary), variant };
    }
    const species = pickMissing(caught, variants[variant], rng, allowLegendary);
    return species
      ? { species, variant }
      : { species: pickSpecies(caught, rng, allowLegendary) };
  }

  /**
   * What the bait brings: a look that some species still misses, or any once
   * nothing is missing. Golden and shiny keep their chances next to each other.
   */
  private baitedFish(): Pick<Swimmer, "species" | "variant"> {
    const { caught, rng, variants } = this;
    const missing = VARIANTS.filter((variant) => !this.isComplete(variant));
    const variant = pickWeighted(
      missing.length > 0 ? missing : VARIANTS,
      (one) => this.chances[one],
      rng,
    );
    const species =
      missing.length > 0
        ? pickMissing(caught, variants[variant], rng)
        : undefined;
    return { species: species ?? pickSpecies(caught, rng), variant };
  }

  private addFish(anywhere = false, next = this.nextFish()) {
    const { species, variant } = next;
    const [min, max] = RULES[species.rarity].depth;
    const homeDepth = min + this.rng() * (max - min);
    const direction = this.rng() < 0.5 ? 1 : -1;
    this.fish.push({
      key: this.nextKey++,
      species,
      variant,
      homeDepth,
      depth: homeDepth,
      direction,
      x: anywhere
        ? (this.rng() - 0.5) * this.width * 0.9
        : -this.edge * direction,
      age: this.rng() * 10,
    });
  }

  private moveFish(dt: number) {
    const { phase } = this;
    const busy = "fish" in phase ? phase.fish : null;
    for (const fish of [...this.fish]) {
      fish.age += dt;
      if (fish === busy) continue;
      const hurry = fish.leaving || (fish.dash ?? 0) > 0;
      const speed = hurry ? DASH_SPEED : RULES[fish.species.rarity].speed;
      if (fish.dash) fish.dash -= speed * dt;
      fish.x += fish.direction * speed * dt;
      const depth = fish.homeDepth + Math.sin(fish.age * 0.8) * 3;
      fish.depth += (depth - fish.depth) * Math.min(1, dt * 2);
      if (fish.x * fish.direction > this.edge) this.removeFish(fish);
    }
  }

  private nearestFish(reach: number): Swimmer | null {
    // Whoever found the bonus species shouldn't lose it to a passing fish
    const bonus = this.fish.find((fish) => fish.species === BONUS_SPECIES);
    if (bonus) return bonus;
    let nearest: Swimmer | null = null;
    let best = reach;
    for (const fish of this.fish) {
      if (fish.leaving) continue;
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
