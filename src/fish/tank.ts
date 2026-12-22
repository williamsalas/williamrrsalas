import { sameLook } from "./aquarium.ts";
import type { Resident } from "./aquarium.ts";
import type { Rng } from "./game.ts";
import { clamp } from "./pixels.ts";
import type { Variant } from "./species.ts";
import { FISH_SPRITES } from "./sprites.ts";

export interface Spot {
  x: number;
  y: number;
}

/** The part of the water where fish swim, in art pixels. */
export interface Room {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** How far away a fish swims: 0 is the furthest. */
export type Distance = 0 | 1 | 2;

/** What a fish does after a tap. */
export interface Reaction {
  time: number;
  seconds: number;
  /** When it bolts, or null when it doesn't. */
  boltAt: number | null;
  /** How many bubbles the tuna blows. */
  bubbles: number;
  /** Where the fish was when it started. */
  from: Spot;
}

export interface TankFish extends Spot {
  key: number;
  id: string;
  variant?: Variant;
  distance: Distance;
  width: number;
  height: number;
  vx: number;
  vy: number;
  /** From -1 for left to 1 for right. In between, it is turning around. */
  facing: number;
  direction: 1 | -1;
  /** How fast it likes to swim, in art pixels per second. */
  pace: number;
  goal: Spot;
  /** Seconds left to hang around at the goal. */
  rest: number;
  /** How much faster than normal it swims. Falls back to 1. */
  hurry: number;
  /** What it came to look at, and for how long it still cares. */
  curious: (Spot & { seconds: number }) | null;
  reaction: Reaction | null;
  /** On its way out, because the visitor took it out of the aquarium. */
  leaving: boolean;
  /** Where its tail is in a beat, in radians. Goes faster when it hurries. */
  stroke: number;
}

export type TankEvent =
  | { type: "reacted"; fish: TankFish }
  /** Quick enough to leave bubbles behind. */
  | { type: "bolted"; fish: TankFish }
  | { type: "joined"; fish: TankFish };

/**
 * How long each reaction takes, and when the fish bolts. Most bolt right away.
 * What the reactions look like is in tank-scene.ts.
 */
const REACTIONS: Record<string, { seconds: number; boltAt: number | null }> = {
  "red-snapper": { seconds: 2.4, boltAt: 0 },
  // Stands its ground first
  bluegill: { seconds: 1.8, boltAt: 1.5 },
  "raider-swordfish": { seconds: 1, boltAt: 0.7 },
  "tutor-tuna": { seconds: 1.8, boltAt: 1.5 },
  "dolphin-fish": { seconds: 1.1, boltAt: 1 },
  "goldfin-sacks": { seconds: 2, boltAt: 0 },
  "rocket-fish": { seconds: 2.6, boltAt: 0 },
  "rabid-squirrel-fish": { seconds: 1.4, boltAt: 1.1 },
  // Doesn't need to swim to be somewhere else
  "missingno-fish": { seconds: 1.2, boltAt: null },
};

/** The rocket burns for this long, and sputters after that. */
export const BURN_SECONDS = 1.1;
/** How wide the dolphin's loop is. */
const LOOP_RADIUS = 15;
/** How close fish have to be to notice something. */
const NOTICE = 95;
const CURIOUS_SECONDS = 4;
const TURN_SECONDS = 0.3;
/** Room for a finger around a fish. */
const FINGER = 3;

function between(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

function apart(a: Spot, b: Spot): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The fish in the aquarium. Knows nothing about how they are drawn. */
export class Tank {
  fish: TankFish[] = [];
  private room: Room = { left: 0, right: 200, top: 0, bottom: 200 };
  private events: TankEvent[] = [];
  private nextKey = 0;
  private rng: Rng;
  private calm: boolean;

  /** `calm` is for visitors who asked for less motion. */
  constructor(calm = false, rng: Rng = Math.random) {
    this.calm = calm;
    this.rng = rng;
  }

  takeEvents(): TankEvent[] {
    const { events } = this;
    this.events = [];
    return events;
  }

  /** Fish that end up outside the room swim back into it. */
  setRoom(room: Room) {
    this.room = room;
    for (const fish of this.fish) {
      if (!fish.leaving && !fish.curious) fish.goal = this.inside(fish, fish);
    }
  }

  /** Puts every fish somewhere, for when the visitor comes in. */
  fill(residents: Resident[]) {
    this.fish = [];
    this.events = [];
    for (const resident of residents) {
      const fish = this.add(resident);
      Object.assign(fish, this.findSpot(fish));
      fish.goal = this.findSpot(fish);
      fish.direction = fish.goal.x < fish.x ? -1 : 1;
      fish.facing = fish.direction;
    }
  }

  /** Brings in the fish that are missing, and sends away those that are gone. */
  update(residents: Resident[]) {
    const staying = this.fish.filter(({ leaving }) => !leaving);
    for (const resident of residents) {
      const at = staying.findIndex((fish) => sameLook(fish, resident));
      if (at >= 0) {
        staying.splice(at, 1);
        continue;
      }
      // Dropped in from above
      const fish = this.add(resident);
      const { top, bottom } = this.room;
      const spot = this.findSpot(fish);
      // Not too deep, so it is there right away
      const deepest = top + (bottom - top) * 0.4;
      fish.goal = this.inside(fish, {
        x: spot.x,
        y: Math.min(spot.y, deepest),
      });
      fish.x = fish.goal.x;
      fish.y = this.room.top - fish.height;
      fish.vy = 60;
      fish.hurry = 6;
      this.events.push({ type: "joined", fish });
    }
    for (const fish of staying) {
      fish.leaving = true;
      fish.curious = null;
      fish.reaction = null;
      fish.rest = 0;
      fish.hurry = 4;
      fish.goal = {
        x: fish.x + fish.direction * 30,
        y: this.room.top - fish.height * 2,
      };
    }
  }

  /** The fish at a spot. The closest one wins when there are more. */
  fishAt({ x, y }: Spot): TankFish | null {
    const hit = this.fish.filter(
      (fish) =>
        !fish.leaving &&
        Math.abs(x - fish.x) <= fish.width / 2 + FINGER &&
        Math.abs(y - fish.y) <= fish.height / 2 + FINGER,
    );
    hit.sort(
      (a, b) =>
        b.distance - a.distance || apart(a, { x, y }) - apart(b, { x, y }),
    );
    return hit[0] ?? null;
  }

  /** Startles the fish there, or makes the others come and look. */
  tap(spot: Spot): TankFish | null {
    const fish = this.fishAt(spot);
    if (fish) this.startle(fish);
    else this.attract(spot);
    return fish;
  }

  tick(dt: number) {
    for (const fish of this.fish) {
      if (fish.reaction) this.react(fish, fish.reaction, dt);
      this.swim(fish, dt);
    }
    this.spread(dt);
    this.fish = this.fish.filter(
      (fish) => !fish.leaving || fish.y > this.room.top - fish.height,
    );
  }

  private add({ id, variant }: Resident): TankFish {
    const { width, height } = FISH_SPRITES[id];
    const fish: TankFish = {
      key: this.nextKey++,
      id,
      variant,
      distance: this.emptiestDistance(),
      width,
      height,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: -1,
      direction: -1,
      // Small fish are quicker
      pace: between(this.rng, 10, 17) * (width > 45 ? 0.8 : 1),
      goal: { x: 0, y: 0 },
      rest: 0,
      hurry: 1,
      curious: null,
      reaction: null,
      leaving: false,
      stroke: this.rng() * 6,
    };
    this.fish.push(fish);
    return fish;
  }

  private emptiestDistance(): Distance {
    const distances: Distance[] = [2, 1, 0];
    const count = (at: Distance) =>
      this.fish.filter(({ distance, leaving }) => distance === at && !leaving)
        .length;
    return distances.reduce((best, at) =>
      count(at) < count(best) ? at : best,
    );
  }

  /** The nearest spot where the whole fish fits. */
  private inside({ width, height }: TankFish, { x, y }: Spot): Spot {
    const { left, right, top, bottom } = this.room;
    const middle = (min: number, max: number, at: number) =>
      min > max ? (min + max) / 2 : clamp(at, min, max);
    return {
      x: middle(left + width / 2, right - width / 2, x),
      y: middle(top + height / 2, bottom - height / 2, y),
    };
  }

  /** Picks the emptiest of a few spots, sometimes close to its own kind. */
  private findSpot(fish: TankFish): Spot {
    const { left, right, top, bottom } = this.room;
    const others = this.fish.filter((one) => one !== fish && !one.leaving);
    const kin = others.filter(({ id }) => id === fish.id);
    if (kin.length > 0 && this.rng() < 0.45) {
      const friend = kin[Math.floor(this.rng() * kin.length)];
      const side = this.rng() < 0.5 ? -1 : 1;
      return this.inside(fish, {
        x: friend.goal.x + between(this.rng, -0.5, 0.5) * fish.width,
        y: friend.goal.y + side * fish.height * between(this.rng, 0.9, 1.3),
      });
    }
    let best = { spot: { x: 0, y: 0 }, space: -1 };
    for (let i = 0; i < 5; i++) {
      const spot = this.inside(fish, {
        x: between(this.rng, left, right),
        y: between(this.rng, top, bottom),
      });
      // Fish are wide, so being above or below each other is enough
      const space = Math.min(
        ...others.map(({ goal }) =>
          Math.hypot(spot.x - goal.x, (spot.y - goal.y) * 1.8),
        ),
        1000,
      );
      if (space > best.space) best = { spot, space };
    }
    return best.spot;
  }

  private startle(fish: TankFish) {
    // It has to finish what it is doing first
    if (fish.reaction) return;
    const { seconds, boltAt } = REACTIONS[fish.id];
    fish.reaction = {
      time: 0,
      seconds,
      boltAt,
      bubbles: 2 + Math.floor(this.rng() * 3),
      from: { x: fish.x, y: fish.y },
    };
    fish.curious = null;
    fish.rest = 0;
    this.events.push({ type: "reacted", fish });
    if (fish.id !== "rabid-squirrel-fish") return;
    for (const other of this.fish) {
      if (other === fish || other.leaving || other.reaction) continue;
      if (apart(other, fish) < NOTICE) this.bolt(other, fish);
    }
  }

  /** Away from something, as fast as it can. */
  private bolt(fish: TankFish, from: Spot) {
    const away = fish.x === from.x ? -fish.direction : fish.x - from.x;
    let side = away < 0 ? -1 : 1;
    const { left, right } = this.room;
    const reach = between(this.rng, 60, 90);
    // Not into the wall
    const space = side < 0 ? fish.x - left : right - fish.x;
    if (space < fish.width / 2 + 25) side = -side;
    fish.curious = null;
    fish.rest = 0;
    fish.goal = this.inside(fish, {
      x: fish.x + side * reach,
      y: fish.y + between(this.rng, -22, 22),
    });
    fish.hurry = this.calm ? 1.5 : 6;
    if (!this.calm) this.events.push({ type: "bolted", fish });
  }

  private attract(spot: Spot) {
    const near = this.fish.filter(
      (fish) => !fish.leaving && !fish.reaction && apart(fish, spot) < NOTICE,
    );
    near.sort((a, b) => apart(a, spot) - apart(b, spot));
    const queue = { left: 0, right: 0 };
    for (const fish of near) {
      // They line up on both sides, with their noses at the spot
      const side = fish.x < spot.x ? "left" : "right";
      const place = queue[side]++;
      const out = fish.width / 2 + 5 + Math.floor(place / 3) * 14;
      const row = [0, -1, 1][place % 3] * (fish.height * 0.8);
      fish.goal = this.inside(fish, {
        x: spot.x + (side === "left" ? -out : out),
        y: spot.y + row,
      });
      fish.curious = {
        ...spot,
        seconds: CURIOUS_SECONDS + this.rng() * 1.5,
      };
      fish.rest = 0;
      fish.hurry = this.calm ? 1.3 : 3.5;
    }
  }

  private react(fish: TankFish, reaction: Reaction, dt: number) {
    const before = reaction.time;
    reaction.time += dt;
    const { time, seconds, boltAt, from } = reaction;
    const passed = (at: number) => before <= at && time > at;
    if (boltAt !== null && passed(boltAt)) {
      if (fish.id === "rocket-fish") this.launch(fish);
      else this.bolt(fish, { x: fish.x + fish.direction, y: fish.y });
    }
    if (fish.id === "rocket-fish" && passed(BURN_SECONDS)) {
      // Out of fuel
      fish.hurry = 0.4;
    }
    if (fish.id === "missingno-fish" && passed(seconds / 2)) {
      Object.assign(fish, this.findSpot(fish), { vx: 0, vy: 0 });
      fish.goal = { x: fish.x, y: fish.y };
    }
    if (fish.id === "dolphin-fish" && !this.calm) {
      const angle = loopAngle(reaction);
      fish.x = from.x + fish.direction * Math.sin(angle) * LOOP_RADIUS;
      fish.y = from.y - (1 - Math.cos(angle)) * LOOP_RADIUS;
    }
    if (time >= seconds) fish.reaction = null;
  }

  /** To the side with the most room. */
  private launch(fish: TankFish) {
    const { left, right } = this.room;
    const side = fish.x - left > right - fish.x ? -1 : 1;
    fish.goal = this.inside(fish, {
      x: fish.x + side * (this.calm ? 60 : 1000),
      y: fish.y,
    });
    fish.hurry = this.calm ? 1.5 : 11;
    if (!this.calm) this.events.push({ type: "bolted", fish });
  }

  /** Whether it stays where it is until it bolts. */
  private isPosing({ reaction }: TankFish): boolean {
    if (!reaction) return false;
    const { time, boltAt } = reaction;
    return boltAt === null || time < boltAt;
  }

  /** Fish that cover each other drift apart, one up and one down. */
  private spread(dt: number) {
    const free = this.fish.filter(
      ({ leaving, reaction, curious }) => !leaving && !reaction && !curious,
    );
    free.forEach((a, i) => {
      for (const b of free.slice(i + 1)) {
        const wide = ((a.width + b.width) / 2) * 0.85 - Math.abs(a.x - b.x);
        const high = ((a.height + b.height) / 2) * 0.85 - Math.abs(a.y - b.y);
        if (wide <= 0 || high <= 0) continue;
        const push = (a.y < b.y ? -1 : 1) * Math.min(high, 9) * dt;
        a.y = this.inside(a, { x: a.x, y: a.y + push }).y;
        b.y = this.inside(b, { x: b.x, y: b.y - push }).y;
      }
    });
  }

  private swim(fish: TankFish, dt: number) {
    if (fish.curious) {
      fish.curious.seconds -= dt;
      if (fish.curious.seconds <= 0) {
        fish.curious = null;
        fish.rest = 0;
        fish.goal = this.findSpot(fish);
      }
    }
    const posing = this.isPosing(fish);
    const dx = fish.goal.x - fish.x;
    const dy = fish.goal.y - fish.y;
    const far = Math.hypot(dx, dy);
    fish.rest = Math.max(0, fish.rest - dt);
    if (far < 3 && !fish.curious && !posing && !fish.leaving) {
      if (fish.rest === 0) {
        fish.rest = this.rng() < 0.4 ? between(this.rng, 0.6, 2.4) : 0;
        fish.goal = this.findSpot(fish);
      }
    }
    const waiting = posing || (fish.rest > 0 && !fish.curious);
    const fastest = fish.pace * fish.hurry * (this.calm ? 0.6 : 1);
    // The faster it goes, the earlier it slows down
    const brake = Math.min(1, far / Math.max(9, fastest * 0.35));
    const speed = waiting ? 0 : fastest * brake;
    const wantX = far ? (dx / far) * speed : 0;
    const wantY = far ? (dy / far) * speed : 0;
    // Also right after a burst, or it would drift out of sight
    const quick = fish.hurry > 2 || Math.hypot(fish.vx, fish.vy) > 30;
    const grip = Math.min(1, dt * (quick ? 6 : 2));
    fish.vx += (wantX - fish.vx) * grip;
    fish.vy += (wantY - fish.vy) * grip;
    fish.x += fish.vx * dt;
    fish.y += fish.vy * dt;
    if (!this.calm) {
      fish.stroke +=
        dt * (3.5 + Math.min(16, Math.hypot(fish.vx, fish.vy) / 4));
    }
    // A burst fades, but a sputtering rocket takes a while to recover
    const relax = fish.hurry < 1 ? 0.3 : 1.3;
    if (!fish.leaving && !(fish.reaction && fish.hurry > 8)) {
      fish.hurry += (1 - fish.hurry) * Math.min(1, dt * relax);
    }

    if (!posing) {
      const { curious } = fish;
      if (curious && far < 12) fish.direction = curious.x < fish.x ? -1 : 1;
      else if (Math.abs(wantX) > 2) fish.direction = wantX < 0 ? -1 : 1;
    }
    const turn = (2 * dt) / TURN_SECONDS;
    fish.facing = this.calm
      ? fish.direction
      : clamp(
          fish.facing + clamp(fish.direction - fish.facing, -turn, turn),
          -1,
          1,
        );
  }
}

/** How far the dolphin is around its loop, in radians. */
export function loopAngle({ time, boltAt }: Reaction): number {
  const share = clamp(time / (boltAt || 1));
  return share * share * (3 - 2 * share) * Math.PI * 2;
}
