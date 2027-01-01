import { BufferAttribute, BufferGeometry, Color } from "three";
import { makeNoise, mix, seeded, smooth } from "./random.ts";
import type { Noise } from "./random.ts";
import { colorOf } from "./sculpt.ts";

/** Half the width of a tile. The visitor can walk almost to the end of it. */
export const HALF = 28;
export const REACH = 26.5;
/** How far the surroundings go on around a world. */
const FAR = 190;
export const WATER = 0;

export interface LandSpec {
  /** Height of the plain, in meters above the water. */
  base: number;
  /** Height of the bumps, and how wide they are. */
  rough: number;
  scale?: number;
  /** Added to the plain. A negative height digs a lake or a valley. */
  hills?: [x: number, z: number, radius: number, height: number][];
  /** A cone with a crater, steeper than a hill. */
  volcano?: { x: number; z: number; radius: number; height: number };
  /** Level ground for buildings. */
  flats?: [x: number, z: number, radius: number, height: number][];
  /** Rivers and canals, which also go on through the surroundings. */
  rivers?: {
    width: number;
    depth: number;
    /** How wide the sides are. A canal has narrow ones. */
    bank: number;
    points: [x: number, z: number][];
  }[];
  paths?: { width: number; points: [x: number, z: number][] }[];
  /** What is around it: open sea, or hills of this height. */
  edge: "sea" | { hills: number };
  colors: {
    low: number;
    high: number;
    steep: number;
    shore: number;
    path: number;
    /** The hills in the distance. */
    far?: number;
    /** The top of the volcano. */
    summit?: number;
    shallow: number;
    deep: number;
  };
  /** Patches of another ground, such as a field of ash. */
  patches?: [x: number, z: number, radius: number, color: number][];
}

/** Like a distance, but for a square with round corners. */
export function edgeDistance(x: number, z: number): number {
  return (x ** 4 + z ** 4) ** 0.25;
}

/** Distance from a point to a line of points. */
export function pathDistance(
  points: readonly [number, number][],
  x: number,
  z: number,
): number {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const [bx, bz] = points[i];
    const dx = bx - ax;
    const dz = bz - az;
    const along = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
    const t = Math.min(1, Math.max(0, along));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

export class Land {
  readonly spec: LandSpec;
  private readonly noise: Noise;

  constructor(spec: LandSpec, seed: string) {
    this.spec = spec;
    this.noise = makeNoise(seeded(`${seed} land`));
  }

  heightAt(x: number, z: number): number {
    const { base, rough, scale = 9, hills, volcano, flats, edge } = this.spec;
    let height = base + this.noise(x / scale, z / scale) * rough;
    for (const [hx, hz, radius, rise] of hills ?? []) {
      const away = Math.hypot(x - hx, z - hz) / radius;
      if (away < 1) height += rise * (1 - smooth(0, 1, away));
    }
    if (volcano) {
      const away =
        Math.hypot(x - volcano.x, z - volcano.z) / volcano.radius +
        this.noise(x / 3, z / 3) * 0.05;
      if (away < 1) {
        const cone = volcano.height * (1 - away) ** 1.6;
        const rim = volcano.height * (1 - 0.13) ** 1.6;
        height += away < 0.13 ? rim - (0.13 - away) * 11 : cone;
      }
    }
    for (const [fx, fz, radius, level] of flats ?? []) {
      const away = Math.hypot(x - fx, z - fz) / radius;
      height = mix(level, height, smooth(0.7, 1.25, away));
    }
    const away = edgeDistance(x, z);
    if (edge === "sea") {
      const shore = smooth(21, 28, away + this.noise(x / 5 + 9, z / 5) * 2.5);
      return this.withRivers(x, z, mix(height, -3.5, shore));
    }
    const rise = smooth(27, 95, away);
    const ridge = 0.55 + 0.45 * this.noise(x / 24 + 30, z / 24 + 30);
    return this.withRivers(x, z, height + rise * edge.hills * ridge * 1.6);
  }

  private withRivers(x: number, z: number, height: number): number {
    let lowest = height;
    for (const { width, depth, bank, points } of this.spec.rivers ?? []) {
      const away = pathDistance(points, x, z) - width / 2;
      // The valley gets wider where the hills around it are higher
      const side = bank + Math.max(0, height - 4) * 1.5;
      if (away < side) {
        lowest = Math.min(lowest, mix(-depth, height, smooth(0, side, away)));
      }
    }
    return lowest;
  }

  /** How much the ground rises per meter. */
  slopeAt(x: number, z: number): number {
    const step = 0.4;
    const dx = this.heightAt(x + step, z) - this.heightAt(x - step, z);
    const dz = this.heightAt(x, z + step) - this.heightAt(x, z - step);
    return Math.hypot(dx, dz) / (2 * step);
  }

  /** Distance to the edge of the nearest path, negative on the path. */
  private pathEdge(x: number, z: number): number {
    let best = Infinity;
    for (const { width, points } of this.spec.paths ?? []) {
      best = Math.min(best, pathDistance(points, x, z) - width / 2);
    }
    return best - this.noise(x / 1.7, z / 1.7) * 0.35;
  }

  onPath(x: number, z: number, margin = 0): boolean {
    return this.pathEdge(x, z) < margin;
  }

  private colorAt(
    x: number,
    z: number,
    height: number,
    slope: number,
    path: boolean,
  ): Color {
    const { colors, patches, volcano } = this.spec;
    const speck = this.noise(x / 4 + 50, z / 4 + 50);
    const color = colorOf(colors.low)
      .clone()
      .lerp(colorOf(colors.high), smooth(-0.5, 0.6, speck));
    const away = edgeDistance(x, z);
    if (colors.far !== undefined) {
      color.lerp(colorOf(colors.far), smooth(34, 80, away));
    }
    for (const [px, pz, radius, hex] of patches ?? []) {
      const near = Math.hypot(x - px, z - pz) / radius + speck * 0.18;
      color.lerp(colorOf(hex), 1 - smooth(0.85, 1, near));
    }
    if (volcano && colors.summit !== undefined) {
      const near = Math.hypot(x - volcano.x, z - volcano.z) / volcano.radius;
      color.lerp(colorOf(colors.steep), 1 - smooth(0.7, 0.95, near));
      color.lerp(colorOf(colors.summit), 1 - smooth(0.12, 0.5, near));
    } else {
      color.lerp(colorOf(colors.steep), smooth(0.75, 1.1, slope));
    }
    if (path) color.copy(colorOf(colors.path));
    color.lerp(colorOf(colors.shore), 1 - smooth(0.25, 0.75, height));
    return color;
  }

  /** The ground. With `surroundings`, it goes on to the horizon. */
  ground(cell: number, surroundings: boolean): BufferGeometry {
    const mesh = new Faces();
    if (surroundings) {
      // Big faces in the distance, which start a little below the near ones
      this.surface(mesh, evenLines(FAR_CELL * 27, FAR_CELL), HALF);
      this.surface(mesh, evenLines(HALF + FAR_CELL, cell), 0);
      return mesh.build();
    }
    const lines = evenLines(HALF, cell);
    this.surface(mesh, lines, 0);
    const top = (x: number, z: number) => this.heightAt(x, z);
    this.skirt(mesh, lines, top, this.spec.colors.steep);
    return mesh.build();
  }

  /** Ground over a grid, except for the square in the middle. */
  private surface(mesh: Faces, lines: readonly number[], hole: number) {
    const count = lines.length;
    const heights = new Float32Array(count * count);
    lines.forEach((z, j) =>
      lines.forEach((x, i) => {
        const near = Math.max(Math.abs(x), Math.abs(z));
        const sunk = hole > 0 && near < HALF + FAR_CELL * 1.5 ? 0.5 : 0;
        heights[j * count + i] = this.heightAt(x, z) - sunk;
      }),
    );
    const inHole = (i: number) => lines[i] >= -hole && lines[i + 1] <= hole;
    for (let j = 0; j < count - 1; j++) {
      for (let i = 0; i < count - 1; i++) {
        if (hole > 0 && inHole(i) && inHole(j)) continue;
        const corner = (a: number, b: number): Point => [
          lines[i + a],
          heights[(j + b) * count + i + a],
          lines[j + b],
        ];
        const corners = [
          corner(0, 0),
          corner(1, 0),
          corner(0, 1),
          corner(1, 1),
        ];
        const edges = corners.map(([x, , z]) => this.pathEdge(x, z));
        // Turning every other diagonal hides the grid
        const faces =
          (i + j) % 2
            ? [
                [0, 2, 1],
                [1, 2, 3],
              ]
            : [
                [0, 2, 3],
                [0, 3, 1],
              ];
        for (const [a, b, c] of faces) {
          const [p, q, r] = [corners[a], corners[b], corners[c]];
          const x = (p[0] + q[0] + r[0]) / 3;
          const z = (p[2] + q[2] + r[2]) / 3;
          const high = Math.max(p[1], q[1], r[1]);
          const low = Math.min(p[1], q[1], r[1]);
          const slope = (high - low) / (lines[i + 1] - lines[i]);
          const light = 0.97 + ((i * 7 + j * 13 + a) % 5) * 0.012;
          const paint = (path: boolean) =>
            this.colorAt(x, z, (high + low) / 2, slope, path);
          const sides = [edges[a], edges[b], edges[c]];
          if (sides.every((side) => side >= 0)) {
            mesh.add(p, q, r, paint(false), light);
          } else if (sides.every((side) => side < 0)) {
            mesh.add(p, q, r, paint(true), light);
          } else {
            // The edge of a path runs through here, so cut along it
            mesh.addPart([p, q, r], sides, 1, paint(false), light);
            mesh.addPart([p, q, r], sides, -1, paint(true), light);
          }
        }
      }
    }
  }

  /** The water, lighter where it is shallow. Null if this land has none. */
  water(cell: number, surroundings: boolean): BufferGeometry | null {
    const lines = gridLines(cell, surroundings);
    const { shallow, deep } = this.spec.colors;
    const mesh = new Faces();
    for (let j = 0; j < lines.length - 1; j++) {
      for (let i = 0; i < lines.length - 1; i++) {
        const [x0, x1, z0, z1] = [
          lines[i],
          lines[i + 1],
          lines[j],
          lines[j + 1],
        ];
        const depths = [
          this.heightAt(x0, z0),
          this.heightAt(x1, z0),
          this.heightAt(x0, z1),
          this.heightAt(x1, z1),
        ];
        // Dry land all around: nobody would see this water
        if (Math.min(...depths) > WATER + 0.1) continue;
        const depth =
          WATER - (depths[0] + depths[1] + depths[2] + depths[3]) / 4;
        const color = colorOf(shallow)
          .clone()
          .lerp(colorOf(deep), smooth(0, 2.4, depth));
        if (depth < 0.3) color.lerp(colorOf(0xffffff), 0.35);
        const a: Point = [x0, WATER, z0];
        const b: Point = [x1, WATER, z0];
        const c: Point = [x0, WATER, z1];
        const d: Point = [x1, WATER, z1];
        mesh.add(a, c, d, color, 1);
        mesh.add(a, d, b, color, 1.02);
      }
    }
    if (mesh.empty) return null;
    if (!surroundings) {
      const top = (x: number, z: number) =>
        this.heightAt(x, z) < WATER ? WATER : -BASE;
      this.skirt(mesh, lines, top, deep);
    }
    return mesh.build();
  }

  /** The sides of a tile, down to its base. */
  private skirt(
    mesh: Faces,
    lines: readonly number[],
    top: (x: number, z: number) => number,
    hex: number,
  ) {
    const color = colorOf(hex);
    const wall = (ax: number, az: number, bx: number, bz: number) => {
      const a: Point = [ax, top(ax, az), az];
      const b: Point = [bx, top(bx, bz), bz];
      const c: Point = [ax, -BASE, az];
      const d: Point = [bx, -BASE, bz];
      mesh.add(a, c, d, color, 0.9);
      mesh.add(a, d, b, color, 0.9);
    };
    for (let i = 0; i < lines.length - 1; i++) {
      const [from, to] = [lines[i], lines[i + 1]];
      wall(from, HALF, to, HALF);
      wall(to, -HALF, from, -HALF);
      wall(HALF, to, HALF, from);
      wall(-HALF, from, -HALF, to);
    }
  }
}

/** How deep a tile goes below the water. */
export const BASE = 4;

type Point = [number, number, number];

class Faces {
  private positions: number[] = [];
  private tints: number[] = [];

  get empty(): boolean {
    return this.positions.length === 0;
  }

  add(a: Point, b: Point, c: Point, color: Color, light: number) {
    this.positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) {
      this.tints.push(color.r * light, color.g * light, color.b * light);
    }
  }

  /** The part of a triangle where `sides` has this sign. */
  addPart(
    corners: readonly Point[],
    sides: readonly number[],
    sign: 1 | -1,
    color: Color,
    light: number,
  ) {
    const kept: Point[] = [];
    corners.forEach((from, i) => {
      const next = (i + 1) % corners.length;
      const to = corners[next];
      const inside = sides[i] >= 0 === sign > 0;
      if (inside) kept.push(from);
      if (inside === (sides[next] >= 0 === sign > 0)) return;
      const t = sides[i] / (sides[i] - sides[next]);
      kept.push([
        mix(from[0], to[0], t),
        mix(from[1], to[1], t),
        mix(from[2], to[2], t),
      ]);
    });
    for (let i = 2; i < kept.length; i++) {
      this.add(kept[0], kept[i - 1], kept[i], color, light);
    }
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(this.positions), 3),
    );
    geometry.setAttribute(
      "color",
      new BufferAttribute(new Float32Array(this.tints), 3),
    );
    geometry.computeVertexNormals();
    return geometry;
  }
}

/** The size of the ground's faces in the distance. */
const FAR_CELL = 7;

function evenLines(reach: number, cell: number): number[] {
  const steps = Math.round((reach * 2) / cell);
  return Array.from(
    { length: steps + 1 },
    (_, i) => -reach + (i * reach * 2) / steps,
  );
}

/** Even steps on the tile, and wider and wider ones to the horizon. */
function gridLines(cell: number, surroundings: boolean): number[] {
  const lines = evenLines(HALF, cell);
  if (!surroundings) return lines;
  const outside: number[] = [];
  let step = cell * 1.5;
  for (let at = HALF + step; at < FAR; at += step) {
    outside.push(at);
    step *= 1.28;
  }
  outside.push(FAR);
  return [...outside.map((at) => -at).reverse(), ...lines, ...outside];
}
