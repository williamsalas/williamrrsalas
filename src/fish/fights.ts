import type { Point, Rng } from "./game.ts";

/** What a hooked fish is doing. Most of these belong to one species. */
export type Beat =
  | "calm"
  | "pull"
  // Red Snapper
  | "flush"
  // Tutor Tuna
  | "ask"
  | "answer"
  | "check"
  // Raider Swordfish
  | "guard"
  | "flash"
  // Dolphin Fish
  | "dive"
  | "leap"
  // Goldfin Sacks
  | "heavy"
  | "chase"
  // Rocket Fish
  | "burn"
  | "sputter"
  // Rabid Squirrel Fish
  | "dart"
  | "fake"
  | "rush"
  | "climb";

/** One beat of a fight. It ends after enough time or enough taps. */
interface Step {
  beat: Beat;
  /**
   * What a tap does: reel the fish in, strain the line, answer a cue that adds
   * strain when it is missed, or nothing.
   */
  tap: "reel" | "strain" | "answer" | "nothing";
  seconds?: number;
  taps?: number;
  /** How much of the reel one tap is worth. The whole reel is 1. */
  gain?: number;
  /** How much of the reel the fish takes back per second. */
  drag?: number;
  /** How much of the reel this is worth when it adds no strain. */
  reward?: number;
  /** What is left in the sack or the fuel tank, from 1 down to 0. */
  load?: number;
}

/** Yields the beats in order, and hears whether each one went without strain. */
type Script = Generator<Step, never, boolean>;

/** Stops one long mash of the screen from landing a fish instantly. */
const TAP_COOLDOWN = 0.13;
/** After a wrong tap, there is time to notice before the next one counts. */
const WRONG_TAP_COOLDOWN = 0.8;
/** A tap this soon after the fish changes its mind was already on its way. */
const GRACE = 0.35;
/** Mistakes before the line snaps. */
export const MAX_STRAIN = 3;
/** Leave the line alone this long and the fish takes some of it back. */
const SLACK_SECONDS = 3;
const SLACK_LOSS = 0.15;

function between(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

/** Without a number of taps, it stays calm until it is landed. */
function calm(gain: number, taps?: number): Step {
  return { beat: "calm", tap: "reel", gain, taps };
}

function hold(beat: Beat, seconds: number, drag = 0): Step {
  return { beat, tap: "strain", seconds, drag };
}

/** Teaches reeling. */
function* bluegill(): Script {
  while (true) yield calm(1 / 4);
}

/** Teaches waiting: it turns red before it pulls. */
function* redSnapper(rng: Rng): Script {
  const gain = 1 / 6;
  yield calm(gain, 2);
  yield { beat: "flush", tap: "reel", gain, seconds: 0.7, taps: 2 };
  yield hold("pull", between(rng, 1, 1.4));
  while (true) yield calm(gain);
}

/** Between two bubbles. */
export const BUBBLE_SECONDS = 0.28;

/** Blows bubbles, and wants one tap for each. */
function* tutorTuna(rng: Rng): Script {
  let bubbles = 2;
  while (true) {
    yield {
      beat: "ask",
      tap: "nothing",
      seconds: bubbles * BUBBLE_SECONDS + 0.1,
      taps: bubbles,
    };
    yield { beat: "answer", tap: "reel", taps: bubbles };
    const right = yield { ...hold("check", 0.9), reward: 1 / 2 };
    // Too many, so it asks the same question again
    if (right) bubbles = 3 + Math.floor(rng() * 2);
  }
}
/** Three exchanges. A tap parries while the blade flashes. */
function* raiderSwordfish(rng: Rng): Script {
  while (true) {
    yield hold("guard", between(rng, 0.8, 1.6));
    yield {
      beat: "flash",
      tap: "answer",
      seconds: 1,
      taps: 1,
      reward: 1 / 3,
    };
  }
}

/** Only gives line while it is in the air. */
function* dolphinFish(rng: Rng): Script {
  const gain = 1 / 9;
  yield calm(gain, 2);
  while (true) {
    yield hold("dive", between(rng, 1, 1.4));
    yield { beat: "leap", tap: "reel", gain, seconds: 1.15 };
  }
}

const COINS = 10;

/** Its sack drags it down. Every tap spills a coin, so it gets lighter. */
function* goldfinSacks(rng: Rng): Script {
  const gain = 1 / COINS;
  for (let coins = COINS; coins > 0; coins--) {
    const load = coins / COINS;
    yield {
      beat: "heavy",
      tap: "reel",
      gain,
      taps: 1,
      drag: 0.17 * load,
      load,
    };
    // It wants some of them back
    if (coins === 7 || coins === 3) {
      yield { ...hold("chase", between(rng, 1.1, 1.5)), load };
    }
  }
  while (true) yield { ...calm(gain), load: 0 };
}

/** Burns too hard to reel, sputters, and reignites until it is out of fuel. */
function* rocketFish(): Script {
  const gain = 1 / 9;
  yield calm(gain, 2);
  for (const seconds of [1.8, 1.5, 1.2]) {
    yield hold("burn", seconds, 0.05);
    yield { beat: "sputter", tap: "reel", gain, seconds: 1.3, load: 0 };
  }
  while (true) yield { ...calm(gain), load: 0 };
}

/** Darts, plays dead, and then comes for the boat. */
function* rabidSquirrelFish(rng: Rng): Script {
  const gain = 1 / 12;
  yield calm(gain, 3);
  yield hold("dart", between(rng, 1, 1.4));
  yield calm(gain, 3);
  yield hold("fake", between(rng, 1.3, 1.8));
  yield calm(gain, 2);
  yield hold("dart", between(rng, 1, 1.4));
  yield { beat: "rush", tap: "nothing", seconds: 1.1 };
  // Each tap makes the collie bark
  yield { beat: "climb", tap: "answer", seconds: 2.8, taps: 4 };
  while (true) yield calm(gain);
}

/** A plain fight. Everything else about it is broken. */
function* missingNoFish(rng: Rng): Script {
  const gain = 1 / 8;
  for (const taps of [3, 2]) {
    yield calm(gain, taps);
    yield hold("pull", between(rng, 1.1, 1.8));
  }
  while (true) yield calm(gain);
}

const SCRIPTS: Record<string, (rng: Rng) => Script> = {
  bluegill,
  "red-snapper": redSnapper,
  "tutor-tuna": tutorTuna,
  "raider-swordfish": raiderSwordfish,
  "dolphin-fish": dolphinFish,
  "goldfin-sacks": goldfinSacks,
  "rocket-fish": rocketFish,
  "rabid-squirrel-fish": rabidSquirrelFish,
  "missingno-fish": missingNoFish,
};

/** The struggle between hooking a fish and landing it. */
export class Fight {
  /** From 0 to 1, where the fish is landed. */
  progress = 0;
  strain = 0;
  step: Step;
  /** Seconds since the beat started. */
  time = 0;
  /** Taps that counted during this beat. */
  taps = 0;
  sinceTap = Infinity;
  private cooldown = 0;
  private slack = 0;
  private clean = true;
  private script: Script;

  constructor(speciesId: string, rng: Rng) {
    this.script = SCRIPTS[speciesId](rng);
    this.step = this.script.next().value;
  }

  get beat(): Beat {
    return this.step.beat;
  }

  /** Allows for the rounding in, say, six times a sixth. */
  get landed(): boolean {
    return this.progress > 0.999;
  }

  get snapped(): boolean {
    return this.strain >= MAX_STRAIN;
  }

  tap(): "worked" | "strained" | null {
    const { tap, taps, gain = 0 } = this.step;
    if (this.cooldown > 0 || tap === "nothing") return null;
    if (tap === "strain") {
      if (this.time < GRACE) return null;
      this.cooldown = WRONG_TAP_COOLDOWN;
      this.addStrain();
      return "strained";
    }
    this.cooldown = TAP_COOLDOWN;
    this.sinceTap = 0;
    this.slack = 0;
    this.taps += 1;
    this.progress = Math.min(1, this.progress + gain);
    if (this.taps === taps) this.next();
    return "worked";
  }

  tick(dt: number): "strained" | "slack" | null {
    const { tap, seconds = Infinity, drag = 0 } = this.step;
    this.time += dt;
    this.sinceTap += dt;
    this.cooldown -= dt;
    this.progress = Math.max(0, this.progress - drag * dt);
    if (tap === "reel") {
      this.slack += dt;
      if (this.slack >= SLACK_SECONDS) {
        this.slack = 0;
        if (this.progress === 0) return "slack";
        this.progress = Math.max(0, this.progress - SLACK_LOSS);
      }
    }
    if (this.time < seconds) return null;
    const missed = tap === "answer";
    if (missed) this.addStrain();
    this.next();
    return missed ? "strained" : null;
  }

  private addStrain() {
    this.strain += 1;
    this.clean = false;
  }

  private next() {
    const { reward = 0 } = this.step;
    if (this.clean) this.progress = Math.min(1, this.progress + reward);
    this.step = this.script.next(this.clean).value;
    this.time = 0;
    this.taps = 0;
    this.clean = true;
  }
}

/** How far through a timed beat the fight is, from 0 to 1. */
export function beatShare({ step, time }: Fight): number {
  return Math.min(1, time / (step.seconds ?? Infinity));
}

/** How far up the line the squirrel gets before the collie notices. */
const HEAD_START = 0.45;

/** How far up the line the squirrel is. Every bark knocks it back a little. */
export function climbed(fight: Fight): number {
  const share = beatShare(fight);
  if (fight.beat === "rush") return HEAD_START * Math.max(0, share * 2 - 1);
  if (fight.beat !== "climb") return 0;
  return HEAD_START + (1 - HEAD_START) * share - fight.taps * 0.09;
}

/** Between two turns of the darting squirrel. */
export const DASH_SECONDS = 0.27;
/** Where the line pulls the fish to, on the side that it was hooked on. */
const BOAT_X = 30;

/**
 * Where the mouth of the fish is headed, and how fast. A fish in the air has a
 * negative depth.
 */
export function fightSpot(
  fight: Fight,
  from: Point,
): Point & { speed: number } {
  const { progress, time, beat } = fight;
  const side = from.x < 0 ? -1 : 1;
  const x = from.x + (side * BOAT_X - from.x) * progress * 0.7;
  const depth = from.depth * (1 - progress) + 4 * progress;
  const speed = 55;
  // A fish that lies level needs room for its tail on narrow screens
  const level = Math.min(50, Math.max(-50, x));
  switch (beat) {
    case "pull":
      return { x, depth: depth + 5, speed };
    case "chase":
      return { x, depth: depth + 24, speed: 40 };
    // Leaves room for the bubbles
    case "ask":
    case "answer":
    case "check":
      return { x: level, depth: Math.max(36, depth), speed };
    case "guard":
      return {
        x: level + side * (10 + Math.sin(time * 3.4) * 9),
        depth: Math.max(30, depth) + Math.cos(time * 4.6) * 5,
        speed: 70,
      };
    case "flash":
      return { x: level - side * 6, depth: Math.max(26, depth), speed: 120 };
    case "dive":
      return { x: side * 56, depth: 30, speed: 80 };
    case "leap": {
      const share = beatShare(fight);
      return {
        x: side * (56 + 30 * share),
        depth: 14 - Math.sin(share * Math.PI) * 46,
        speed: 400,
      };
    }
    case "burn":
      return {
        x: level * 0.7 + Math.sin(time * 4.4) * 34,
        depth: Math.max(30, depth) + Math.sin(time * 8.8) * 7,
        speed: 170,
      };
    case "sputter":
      return { x, depth: Math.max(20, depth), speed: 40 };
    case "dart":
      return {
        x: level * 0.7 + (Math.floor(time / DASH_SECONDS) % 2 ? -30 : 30),
        depth: Math.max(28, depth) + Math.sin(time * 9) * 6,
        speed: 210,
      };
    case "rush":
    case "climb":
      return { x: side * 58, depth: 0, speed: 130 };
    default:
      return { x, depth, speed };
  }
}
