import {
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";
import { buildMascot } from "./mascots.ts";
import type { Mascot } from "./mascots.ts";
import { Player, distanceTo } from "./player.ts";
import type { Wish } from "./player.ts";
import { mix, smooth } from "./random.ts";
import type { MascotId } from "./save.ts";
import { colorOf } from "./sculpt.ts";
import { buildWorld, inReach } from "./world.ts";
import type { BuiltWorld, Spot, World } from "./world.ts";

const NEAR_SPOT = 2.3;
const EYE = 1.35;
const ARRIVAL = 1.7;
const PITCH = 0.2;
/** Looks over the head of the mascot, at the world behind it. */
const OVER = 1.2;

function markAsSeen(marker: Mesh) {
  const material = marker.material as MeshLambertMaterial;
  material.color.set(0xffffff);
  material.emissive.set(0x777777);
}

/** One world with the mascot in it, and the camera that follows. */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(50, 1, 0.1, 700);
  private readonly sun = new DirectionalLight();
  private readonly sky = new HemisphereLight();
  private built: BuiltWorld | null = null;
  private player: Player | null = null;
  private mascot: Mascot;
  private markers: Mesh[] = [];
  private yaw = 0;
  private pitch = PITCH;
  private distance = 7.4;
  private room = 7.4;
  private sinceLook = 10;
  private arriving = 1;

  constructor(mascot: MascotId, shadowSize: number) {
    this.mascot = buildMascot(mascot);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    const { camera } = this.sun.shadow;
    camera.left = camera.bottom = -38;
    camera.right = camera.top = 38;
    camera.near = 1;
    camera.far = 170;
    this.scene.add(this.sun, this.sun.target, this.sky, this.mascot.group);
  }

  /** The markers of the spots that `seen` names start out white. */
  load(
    world: World,
    seed: string,
    arrive: boolean,
    seen: (title: string) => boolean,
  ) {
    this.leave();
    const built = buildWorld(world, seed);
    const { mood } = world;
    this.built = built;
    this.scene.add(built.group);
    this.scene.fog = new Fog(mood.horizon, ...mood.fog);
    this.sun.color = colorOf(mood.sun);
    this.sun.intensity = mood.sunStrength;
    this.sky.color = colorOf(mood.sky);
    this.sky.groundColor = colorOf(mood.ground);
    this.sky.intensity = mood.glow;
    const [compass, height] = mood.sunFrom.map((d) => (d * Math.PI) / 180);
    this.sun.position.set(
      Math.sin(compass) * Math.cos(height) * 80,
      Math.sin(height) * 80,
      -Math.cos(compass) * Math.cos(height) * 80,
    );

    const turn = (world.start.turn * Math.PI) / 180;
    this.player = new Player(built.land, built.obstacles, inReach);
    this.player.place(...world.start.at, turn);
    this.yaw = turn - Math.PI;
    this.pitch = PITCH;
    this.arriving = arrive ? 0 : 1;
    this.markers = world.spots.map((spot) => {
      const marker = new Mesh(
        new OctahedronGeometry(0.22),
        new MeshLambertMaterial({ color: 0xffc23d, emissive: 0xc26a00 }),
      );
      if (seen(spot.title)) markAsSeen(marker);
      marker.scale.y = 1.5;
      marker.position.set(
        spot.at[0],
        built.land.heightAt(...spot.at),
        spot.at[1],
      );
      this.scene.add(marker);
      return marker;
    });
  }

  leave() {
    if (this.built) {
      this.scene.remove(this.built.group);
      this.built.dispose();
    }
    for (const marker of this.markers) {
      this.scene.remove(marker);
      marker.geometry.dispose();
      (marker.material as MeshLambertMaterial).dispose();
    }
    this.markers = [];
    this.built = null;
    this.player = null;
  }

  /** How far the visitor is from where they arrived. */
  get strayed(): number {
    const { built, player } = this;
    if (!built || !player) return 0;
    const [x, z] = built.world.start.at;
    return Math.hypot(player.x - x, player.z - z);
  }

  setMascot(id: MascotId) {
    this.scene.remove(this.mascot.group);
    this.mascot.dispose();
    this.mascot = buildMascot(id);
    this.scene.add(this.mascot.group);
  }

  look(turn: number, tilt: number) {
    this.yaw -= turn;
    this.pitch = Math.min(1.25, Math.max(0.06, this.pitch + tilt));
    this.sinceLook = 0;
  }

  zoom(factor: number) {
    this.distance = Math.min(12, Math.max(3.5, this.distance * factor));
  }

  /** `ahead` and `aside` are where the visitor steers, seen from the camera. */
  update(
    seconds: number,
    step: number,
    steer: { ahead: number; aside: number; run: boolean; jump: boolean },
  ): Spot | null {
    const { built, player } = this;
    if (!built || !player) return null;
    this.arriving = Math.min(1, this.arriving + step / ARRIVAL);
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const wish: Wish = {
      x: -sin * steer.ahead + cos * steer.aside,
      z: -cos * steer.ahead - sin * steer.aside,
      run: steer.run,
      jump: steer.jump,
    };
    player.step(wish, step);
    this.mascot.group.position.set(player.x, player.y, player.z);
    this.mascot.group.rotation.y = player.turn;
    this.mascot.animate(seconds, step, player);

    // Swings around behind the mascot, unless the visitor just looked around
    this.sinceLook += step;
    if (player.speed > 0.5 && this.sinceLook > 1.2) {
      this.yaw += steer.aside * -0.75 * step;
    }
    this.placeCamera(step);
    built.update(seconds);

    let near: Spot | null = null;
    built.world.spots.forEach((spot, i) => {
      const away = Math.hypot(player.x - spot.at[0], player.z - spot.at[1]);
      const marker = this.markers[i];
      if (away < NEAR_SPOT) {
        near = spot;
        markAsSeen(marker);
      }
      marker.rotation.y = seconds * 1.4;
      marker.position.y =
        built.land.heightAt(...spot.at) +
        2.5 +
        Math.sin(seconds * 2 + i) * 0.12;
    });
    return near;
  }

  private placeCamera(step: number) {
    const { built, player, camera } = this;
    if (!built || !player) return;
    const eye = new Vector3(player.x, player.y + EYE, player.z);
    const back = new Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      Math.cos(this.yaw) * Math.cos(this.pitch),
    );
    // Comes closer when a hill or a wall is in between
    let room = this.distance;
    for (let at = 0.8; at < this.distance; at += 0.35) {
      const x = eye.x + back.x * at;
      const y = eye.y + back.y * at;
      const z = eye.z + back.z * at;
      const blocked =
        built.land.heightAt(x, z) > y - 0.35 ||
        built.obstacles.some((solid) => {
          const { away } = distanceTo(solid, x, z);
          if ("width" in solid || solid.radius > 0.8) {
            return solid.top > y && away < 0.25;
          }
          // The crown of a tree, which is much wider than its trunk
          return (
            solid.radius > 0.3 && Math.abs(solid.top - y) < 2.4 && away < 1.1
          );
        });
      if (blocked) {
        room = Math.max(1.6, at - 0.35);
        break;
      }
    }
    const speed = room < this.room ? 14 : 3;
    this.room += (room - this.room) * (1 - Math.exp(-step * speed));

    const from = eye.clone().addScaledVector(back, this.room);
    const high = built.land.heightAt(from.x, from.z) + 0.35;
    from.y = Math.max(from.y, high, 0.4);
    if (this.arriving < 1) {
      const t = smooth(0, 1, this.arriving);
      const above = new Vector3(back.x * 46, 46, back.z * 46).add(eye);
      from.set(
        mix(above.x, from.x, t),
        mix(above.y, from.y, t),
        mix(above.z, from.z, t),
      );
    }
    camera.position.copy(from);
    camera.lookAt(eye.x, eye.y + OVER * (1 - this.pitch / 1.3), eye.z);
  }
}
