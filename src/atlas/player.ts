import type { Solid } from "./parts.ts";

export interface Ground {
  heightAt(x: number, z: number): number;
}

export interface Wish {
  /** Where to go, as a direction in the world. At most 1 long. */
  x: number;
  z: number;
  run: boolean;
  jump: boolean;
}

/** Crossing a world at a walk takes about 20 seconds. */
export const WALK = 2.6;
export const RUN = 5.6;
const JUMP = 5.4;
const GRAVITY = 14;
const RADIUS = 0.36;
/** The highest step that needs no jump. */
const STEP = 0.45;
/** Deeper water than this is where the walk ends. */
const WADE = -0.45;
const STEEP = 1.5;

export class Player {
  x = 0;
  y = 0;
  z = 0;
  turn = 0;
  speed = 0;
  inAir = false;
  private fall = 0;
  private readonly ground: Ground;
  private readonly solids: readonly Solid[];
  private readonly inReach: (x: number, z: number) => boolean;

  constructor(
    ground: Ground,
    solids: readonly Solid[],
    inReach: (x: number, z: number) => boolean,
  ) {
    this.ground = ground;
    this.solids = solids;
    this.inReach = inReach;
  }

  place(x: number, z: number, turn: number) {
    this.x = x;
    this.z = z;
    this.turn = turn;
    this.y = this.floorAt(x, z, Infinity);
    this.fall = 0;
  }

  step(wish: Wish, seconds: number) {
    const length = Math.hypot(wish.x, wish.z);
    const pace = (wish.run ? RUN : WALK) * Math.min(1, length);
    const [fromX, fromZ] = [this.x, this.z];
    if (length > 0.05) {
      const goal = Math.atan2(wish.x, wish.z);
      const off = Math.atan2(
        Math.sin(goal - this.turn),
        Math.cos(goal - this.turn),
      );
      this.turn += off * (1 - Math.exp(-seconds * 12));
      const dx = (wish.x / length) * pace * seconds;
      const dz = (wish.z / length) * pace * seconds;
      // Along one axis at a time, to slide along whatever is in the way
      if (!this.tryMove(dx, dz))
        void (this.tryMove(dx, 0) || this.tryMove(0, dz));
    }

    if (wish.jump && !this.inAir) {
      this.inAir = true;
      this.fall = -JUMP;
    }
    const floor = this.floorAt(this.x, this.z, this.y);
    if (this.inAir) {
      this.fall += GRAVITY * seconds;
      this.y -= this.fall * seconds;
      if (this.fall > 0 && this.y <= floor) {
        this.y = floor;
        this.inAir = false;
        this.fall = 0;
      }
    } else if (this.y - floor > STEP) {
      this.inAir = true;
      this.fall = 0;
    } else {
      // Glides over steps, instead of snapping to each one
      this.y += (floor - this.y) * (1 - Math.exp(-seconds * 18));
    }
    const moved = Math.hypot(this.x - fromX, this.z - fromZ);
    this.speed = seconds > 0 ? moved / seconds : 0;
  }

  /** The highest thing to stand on, without climbing. */
  floorAt(x: number, z: number, feet: number): number {
    let floor = this.ground.heightAt(x, z);
    if (feet === Infinity) return floor;
    for (const solid of this.solids) {
      if (solid.top <= floor || solid.top > feet + STEP) continue;
      if (distanceTo(solid, x, z).away <= 0.08) floor = solid.top;
    }
    return floor;
  }

  private tryMove(dx: number, dz: number): boolean {
    let x = this.x + dx;
    let z = this.z + dz;
    for (const solid of this.solids) {
      if (solid.top <= this.y + STEP) continue;
      const { away, outX, outZ } = distanceTo(solid, x, z);
      if (away >= RADIUS) continue;
      x += outX * (RADIUS - away);
      z += outZ * (RADIUS - away);
    }
    if (!this.inReach(x, z)) return false;
    const before = this.floorAt(this.x, this.z, this.y);
    const after = this.floorAt(x, z, this.y);
    if (after < WADE && after < before) return false;
    const moved = Math.hypot(x - this.x, z - this.z);
    const hill = this.ground.heightAt(x, z);
    // From a floor, such as the end of a bridge, the ground can be a step up
    const onFloor = before > this.ground.heightAt(this.x, this.z) + 0.001;
    const most = Math.max(moved * STEEP, onFloor ? STEP : 0);
    const climbs = hill >= after - 0.001 && hill - before > most;
    if (climbs && (!this.inAir || hill > this.y)) return false;
    this.x = x;
    this.z = z;
    return true;
  }
}

/**
 * How far a point is from the side of a solid, negative inside of it, and the
 * shortest way out.
 */
export function distanceTo(solid: Solid, x: number, z: number) {
  const dx = x - solid.x;
  const dz = z - solid.z;
  if ("radius" in solid) {
    const distance = Math.hypot(dx, dz) || 0.0001;
    return {
      away: distance - solid.radius,
      outX: dx / distance,
      outZ: dz / distance,
    };
  }
  const cos = Math.cos(solid.turn);
  const sin = Math.sin(solid.turn);
  // Into the frame of the box
  const u = dx * cos - dz * sin;
  const v = dx * sin + dz * cos;
  const overU = Math.abs(u) - solid.width / 2;
  const overV = Math.abs(v) - solid.depth / 2;
  let away: number;
  let outU = 0;
  let outV = 0;
  if (overU <= 0 && overV <= 0) {
    away = Math.max(overU, overV);
    if (overU > overV) outU = Math.sign(u) || 1;
    else outV = Math.sign(v) || 1;
  } else {
    const nearU = Math.max(overU, 0);
    const nearV = Math.max(overV, 0);
    away = Math.hypot(nearU, nearV);
    outU = (nearU / away) * Math.sign(u);
    outV = (nearV / away) * Math.sign(v);
  }
  return {
    away,
    outX: outU * cos + outV * sin,
    outZ: -outU * sin + outV * cos,
  };
}
