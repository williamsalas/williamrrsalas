import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector3,
} from "three";
import type { Rng } from "./random.ts";

export type Vec3 = [number, number, number];

/**
 * Unit shapes. Everything that stands on something has its origin at the
 * bottom, so parts stack by adding heights. Balls and rings are centered.
 */
const SHAPES = {
  box: () => new BoxGeometry().translate(0, 0.5, 0),
  tube: () => new CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0),
  trunk: () => new CylinderGeometry(0.34, 0.5, 1, 7).translate(0, 0.5, 0),
  cone: () => new ConeGeometry(0.5, 1, 8).translate(0, 0.5, 0),
  spike: () => new ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0),
  ball: () => new IcosahedronGeometry(0.5, 1),
  orb: () => new IcosahedronGeometry(0.5, 2),
  rock: () => new IcosahedronGeometry(0.5, 0),
  ring: () => new TorusGeometry(0.5, 0.1, 5, 12).rotateX(Math.PI / 2),
  /** A gable: a triangle along x, as long as the box is deep. */
  gable: () => {
    const shape = new CylinderGeometry(0.5, 0.5, 1, 3, 1);
    shape.rotateX(Math.PI / 2).rotateZ(Math.PI);
    shape.computeBoundingBox();
    const { min, max } = shape.boundingBox!;
    return shape
      .translate(0, -min.y, 0)
      .scale(1 / (max.x - min.x), 1 / (max.y - min.y), 1);
  },
};

export type Shape = keyof typeof SHAPES;

const points = new Map<Shape, Float32Array>();

function pointsOf(shape: Shape): Float32Array {
  let found = points.get(shape);
  if (!found) {
    const geometry = SHAPES[shape]();
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    found = flat.getAttribute("position").array as Float32Array;
    points.set(shape, found);
  }
  return found;
}

const colors = new Map<number, Color>();

export function colorOf(hex: number): Color {
  let found = colors.get(hex);
  if (!found) colors.set(hex, (found = new Color(hex)));
  return found;
}

/**
 * Collects colored shapes into one geometry, so that a whole world is a single
 * draw call however many trees it has.
 */
export class Sculpt {
  private positions: number[] = [];
  private tints: number[] = [];
  private frame = new Matrix4();
  private readonly rng: Rng;

  constructor(rng: Rng) {
    this.rng = rng;
  }

  get triangles(): number {
    return this.positions.length / 9;
  }

  /** Everything that `draw` adds is moved, turned and scaled along. */
  at(place: Vec3, turn: number, size: number, draw: () => void): this {
    return this.within(place, [0, turn, 0], [size, size, size], draw);
  }

  within(place: Vec3, turn: Vec3, size: Vec3, draw: () => void): this {
    const outer = this.frame;
    this.frame = outer.clone().multiply(matrix(place, turn, size));
    draw();
    this.frame = outer;
    return this;
  }

  add(
    shape: Shape,
    hex: number,
    place: Vec3,
    size: Vec3,
    turn: Vec3 = [0, 0, 0],
  ): this {
    const transform = this.frame.clone().multiply(matrix(place, turn, size));
    const source = pointsOf(shape);
    const color = colorOf(hex);
    const point = new Vector3();
    for (let i = 0; i < source.length; i += 9) {
      // A little variation per face, as if it was cut by hand
      const light = 0.94 + this.rng() * 0.12;
      for (let j = 0; j < 9; j += 3) {
        point.fromArray(source, i + j).applyMatrix4(transform);
        this.positions.push(point.x, point.y, point.z);
        this.tints.push(color.r * light, color.g * light, color.b * light);
      }
    }
    return this;
  }

  triangle(a: Vec3, b: Vec3, c: Vec3, color: Color, light = 1): this {
    for (const corner of [a, b, c]) {
      const point = new Vector3(...corner).applyMatrix4(this.frame);
      this.positions.push(point.x, point.y, point.z);
      this.tints.push(color.r * light, color.g * light, color.b * light);
    }
    return this;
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

function matrix(place: Vec3, turn: Vec3, size: Vec3): Matrix4 {
  return new Matrix4().compose(
    new Vector3(...place),
    new Quaternion().setFromEuler(new Euler(turn[0], turn[1], turn[2], "YXZ")),
    new Vector3(...size),
  );
}
