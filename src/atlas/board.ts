import {
  BoxGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
} from "three";
import type { BufferGeometry, Object3D } from "three";
import { BASE, HALF } from "./land.ts";
import { arrange } from "./layout.ts";
import type { Cell } from "./layout.ts";
import { smooth } from "./random.ts";
import { regionById } from "./regions.ts";
import type { Pick } from "./save.ts";
import { buildSea } from "./sea.ts";
import { buildTile } from "./world.ts";
import { worldOf } from "./worlds/index.ts";

const SIZE = HALF * 2;
const SPACING = SIZE + 5;
const LOWEST = 3;
const TALLEST = 26;

/** The base of a tile shows which part of the world it is from. */
export const GROUP_COLORS: Record<string, number> = {
  Europe: 0x4f7cac,
  Mediterranean: 0xe08e45,
  Jewish: 0x7c6fb0,
  Africa: 0xd65f4c,
  "West Asia": 0xc9a227,
  "South Asia": 0xc75b8f,
  "East Asia": 0x4f9d8f,
  "Southeast Asia": 0x6a9e4b,
  Oceania: 0x3ea5c4,
  Americas: 0xa9693f,
};
const SEA = 0x2f6b86;
const TABLE = 0x2b4152;

interface Tile {
  id: string | null;
  group: Group;
  base: Mesh;
  goal: Vector3;
  height: number;
  /** From 0, high above the board, to 1, in its place. */
  landed: number;
}

/** A tile's height above the table. The highest percentage is the tallest. */
export function tileHeight(percent: number | null, highest: number): number {
  if (percent === null || highest <= 0) return LOWEST;
  return LOWEST + (TALLEST - LOWEST) * (percent / highest);
}

export class Board {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(26, 1, 10, 9000);
  /** Set when shadows have to be drawn again. */
  changed = true;
  cells: Cell[] = [];
  private tiles = new Map<string, Tile>();
  private waiting: string[] = [];
  private detail = 1;
  private readonly sun = new DirectionalLight(0xfff1da, 2.7);
  private readonly table: Mesh;
  private readonly box = new BoxGeometry(SIZE + 1.6, 1, SIZE + 1.6).translate(
    0,
    0.5,
    0,
  );
  private readonly paints = new Map<number, MeshLambertMaterial>();
  private extent = { width: SPACING, depth: SPACING };
  private view = { width: 1, height: 1, left: 0, top: 0, bottom: 0 };
  private closeness = 1;
  private pan = new Vector2();
  private distance = 400;
  private center = new Vector3();
  private flight: { id: string; at: number } | null = null;
  private highlighted: string | null = null;

  constructor(shadowSize: number) {
    this.table = new Mesh(
      new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new MeshLambertMaterial({ color: TABLE }),
    );
    this.table.scale.setScalar(20000);
    this.table.receiveShadow = true;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.normalBias = 0.4;
    this.sun.shadow.bias = -0.0008;
    this.scene.add(
      this.table,
      new HemisphereLight(0xe6f0ff, 0x8a7f74, 1.45),
      this.sun,
      this.sun.target,
    );
  }

  private paint(hex: number): MeshLambertMaterial {
    let found = this.paints.get(hex);
    if (!found) {
      found = new MeshLambertMaterial({ color: hex });
      this.paints.set(hex, found);
    }
    return found;
  }

  /** Changes the board. Tiles that stay move to their new places. */
  setPicks(picks: readonly Pick[], instantly: boolean) {
    const regions = picks.flatMap(({ id }) => regionById(id) ?? []);
    this.cells = arrange(regions);
    // A very large board gets simpler tiles, so that phones can keep up
    this.detail = regions.length > 120 ? 0.25 : regions.length > 50 ? 0.5 : 1;
    const cols = Math.max(1, ...this.cells.map((cell) => cell.col + 1));
    const rows = Math.max(1, ...this.cells.map((cell) => cell.row + 1));
    this.extent = { width: cols * SPACING, depth: rows * SPACING };
    const highest = Math.max(0, ...picks.map(({ percent }) => percent ?? 0));
    const percents = new Map(picks.map(({ id, percent }) => [id, percent]));

    const wanted = new Set<string>();
    let seas = 0;
    for (const { id, col, row } of this.cells) {
      const key = id ?? `sea ${seas++}`;
      wanted.add(key);
      const goal = new Vector3(
        (col - (cols - 1) / 2) * SPACING,
        0,
        (row - (rows - 1) / 2) * SPACING,
      );
      let tile = this.tiles.get(key);
      if (!tile) {
        tile = this.addTile(key, id);
        tile.group.position.copy(goal);
        if (instantly) tile.landed = 1;
      }
      tile.goal = goal;
      tile.height = id ? tileHeight(percents.get(id) ?? null, highest) : 1.2;
      tile.base.scale.y = tile.height;
      tile.base.position.y = -BASE - tile.height;
      if (instantly) tile.group.position.copy(goal);
    }
    for (const [key, tile] of this.tiles) {
      if (wanted.has(key)) continue;
      this.scene.remove(tile.group);
      disposeTile(tile.group, this.box);
      this.tiles.delete(key);
    }
    this.waiting = this.waiting.filter((id) => wanted.has(id));

    const reach = Math.max(cols, rows) * SPACING * 0.8 + 30;
    const { camera } = this.sun.shadow;
    camera.left = camera.bottom = -reach;
    camera.right = camera.top = reach;
    camera.near = 1;
    camera.far = reach * 5;
    camera.updateProjectionMatrix();
    this.sun.position.set(-0.55, 1, 0.5).multiplyScalar(reach * 1.9);
    this.closeness = 1;
    this.pan.set(0, 0);
    this.fit();
    this.changed = true;
  }

  private addTile(key: string, id: string | null): Tile {
    const group = new Group();
    const region = id ? regionById(id) : undefined;
    const color = region ? GROUP_COLORS[region.group] : SEA;
    const base = new Mesh(this.box, this.paint(color));
    base.castShadow = base.receiveShadow = true;
    group.add(base);
    if (region) {
      const top = new Mesh(this.box, this.paint(0xcfc4ae));
      top.scale.y = BASE;
      top.position.y = -BASE;
      top.receiveShadow = true;
      group.add(top);
    } else group.add(buildSea(key));
    const tile: Tile = {
      id,
      group,
      base,
      goal: new Vector3(),
      height: LOWEST,
      landed: 0,
    };
    this.tiles.set(key, tile);
    this.scene.add(group);
    if (id) {
      group.userData.id = id;
      this.waiting.push(id);
    }
    return tile;
  }

  /** Builds tiles for a few milliseconds, so the page never freezes. */
  private buildWaiting() {
    const end = performance.now() + 9;
    while (this.waiting.length > 0 && performance.now() < end) {
      const id = this.waiting.shift()!;
      const tile = this.tiles.get(id);
      const region = regionById(id);
      if (!tile || !region) continue;
      // The plain top was only there until the real one was ready
      tile.group.remove(tile.group.children[1]);
      tile.group.add(buildTile(worldOf(region), id, this.detail));
      this.changed = true;
    }
  }

  get isBuilding(): boolean {
    return this.waiting.length > 0;
  }

  resize(view: {
    width: number;
    height: number;
    left: number;
    top: number;
    bottom: number;
  }) {
    this.view = view;
    this.fit();
  }

  /** Moves back until the board fits in the free part of the screen. */
  private fit() {
    const { width, height, left, top, bottom } = this.view;
    const freeWidth = Math.max(80, width - left) * 0.94;
    const freeHeight = Math.max(80, height - top - bottom) * 0.94;
    const corners = this.cells.flatMap(({ id, col, row }) => {
      const x = (col + 0.5) * SPACING - this.extent.width / 2;
      const z = (row + 0.5) * SPACING - this.extent.depth / 2;
      const high = id ? (this.tiles.get(id)?.height ?? LOWEST) + 14 : 4;
      return [-HALF, HALF].flatMap((dx) =>
        [-HALF, HALF].flatMap((dz) =>
          [0, high].map((y) => new Vector3(x + dx, y, z + dz)),
        ),
      );
    });
    const { fov } = this.camera;
    const plain = new PerspectiveCamera(fov, width / height, 10, 9000);
    const at = new Vector3();
    for (let distance = 120; distance < 8000; distance *= 1.03) {
      this.aim(plain, distance, new Vector3());
      const [min, max] = [new Vector2(9, 9), new Vector2(-9, -9)];
      for (const corner of corners) {
        at.copy(corner).project(plain);
        min.min(new Vector2(at.x, at.y));
        max.max(new Vector2(at.x, at.y));
      }
      this.distance = distance;
      // In pixels from the middle of the screen
      const middleX = ((min.x + max.x) / 4) * width;
      const middleY = (-(min.y + max.y) / 4) * height;
      this.camera.aspect = width / height;
      this.camera.setViewOffset(
        width,
        height,
        middleX - left / 2,
        middleY - (top - bottom) / 2,
        width,
        height,
      );
      const fits =
        ((max.x - min.x) / 2) * width < freeWidth &&
        ((max.y - min.y) / 2) * height < freeHeight;
      if (fits && min.x > -3) break;
    }
  }

  private aim(camera: PerspectiveCamera, distance: number, center: Vector3) {
    // A little from the side, but straight on where the screen is narrow
    const side = this.view.width > this.view.height ? 0.14 : 0;
    const tilt = 0.94;
    camera.position.set(
      center.x + Math.sin(side) * Math.cos(tilt) * distance,
      center.y + Math.sin(tilt) * distance,
      center.z + Math.cos(side) * Math.cos(tilt) * distance,
    );
    camera.lookAt(center);
    camera.updateMatrixWorld();
  }

  zoom(factor: number) {
    this.closeness = Math.min(8, Math.max(1, this.closeness * factor));
    this.movePan(0, 0);
  }

  /** By pixels on the screen. */
  movePan(dx: number, dy: number) {
    const scale = (this.distance / this.closeness / this.view.height) * 0.47;
    const room = 1 - 1 / this.closeness;
    const limitX = (this.extent.width / 2) * Math.min(1, room * 1.6);
    const limitZ = (this.extent.depth / 2) * Math.min(1, room * 1.6);
    this.pan.x = Math.min(limitX, Math.max(-limitX, this.pan.x - dx * scale));
    this.pan.y = Math.min(
      limitZ,
      Math.max(-limitZ, this.pan.y - (dy * scale) / 0.8),
    );
  }

  highlight(id: string | null) {
    this.highlighted = id;
  }

  /** The tile under a point, given from -1 to 1 like in a shader. */
  tileAt(x: number, y: number): string | null {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x, y), this.camera);
    const groups = [...this.tiles.values()].map((tile) => tile.group);
    const [hit] = ray.intersectObjects(groups, true);
    for (let node: Object3D | null = hit?.object ?? null; node; ) {
      if (typeof node.userData.id === "string") return node.userData.id;
      node = node.parent;
    }
    // In the gap between two tiles, the nearest one counts
    const { origin, direction } = ray.ray;
    const reach = (LOWEST + BASE - origin.y) / direction.y;
    const at = origin.clone().addScaledVector(direction, reach);
    for (const { id, goal } of this.tiles.values()) {
      const away = Math.max(Math.abs(at.x - goal.x), Math.abs(at.z - goal.z));
      if (away <= SPACING / 2 && !hit) return id;
    }
    return null;
  }

  /** Where the label of a tile goes on the screen, in pixels. */
  labelSpot(id: string): { x: number; y: number } | null {
    const tile = this.tiles.get(id);
    if (!tile) return null;
    const at = tile.group.position.clone();
    at.y += 6;
    at.z -= HALF * 0.6;
    at.project(this.camera);
    return {
      x: ((at.x + 1) / 2) * this.view.width,
      y: ((1 - at.y) / 2) * this.view.height,
    };
  }

  flyTo(id: string) {
    this.flight = { id, at: 0 };
  }

  /** Starts close to a tile, to pull back from it. */
  flyFrom(id: string) {
    const tile = this.tiles.get(id);
    this.flight = null;
    if (!tile) return;
    this.center.copy(tile.group.position);
    this.current = this.distance * 0.3;
  }

  private current = 0;

  update(step: number) {
    this.buildWaiting();
    for (const [key, tile] of this.tiles) {
      const { group, goal } = tile;
      if (tile.landed < 1) {
        tile.landed = Math.min(1, tile.landed + step * 2.2);
        this.changed = true;
      }
      const drop = (1 - smooth(0, 1, tile.landed)) * 90;
      const raised = key === this.highlighted ? 5 : 0;
      const y = tile.height + BASE + drop + raised;
      const ease = 1 - Math.exp(-step * 9);
      const before = group.position.clone();
      group.position.x += (goal.x - group.position.x) * ease;
      group.position.z += (goal.z - group.position.z) * ease;
      group.position.y += (y - group.position.y) * (drop > 0 ? 1 : ease);
      if (before.distanceTo(group.position) > 0.02) this.changed = true;
    }

    let distance = this.distance / this.closeness;
    const center = new Vector3(this.pan.x, 0, this.pan.y);
    let speed = 5;
    if (this.flight) {
      const tile = this.tiles.get(this.flight.id);
      this.flight.at += step;
      if (tile) center.copy(tile.group.position);
      distance = 60;
      speed = 2 + this.flight.at * 5;
    }
    if (this.current === 0) this.current = distance;
    const ease = 1 - Math.exp(-step * speed);
    this.current += (distance - this.current) * ease;
    this.center.lerp(center, ease);
    this.aim(this.camera, this.current, this.center);
  }

  /** Back to the overview, for when the next visit starts there. */
  land() {
    this.flight = null;
  }
}

function disposeTile(group: Group, shared: BufferGeometry) {
  group.traverse((node) => {
    if (node instanceof Mesh && node.geometry !== shared) {
      (node.geometry as BufferGeometry).dispose();
    }
  });
}
