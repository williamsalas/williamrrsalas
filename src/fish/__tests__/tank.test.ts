import { describe, expect, it } from "vitest";
import { seededRandom } from "../pixels.ts";
import { BONUS_SPECIES, SPECIES } from "../species.ts";
import { Tank } from "../tank.ts";
import type { TankFish } from "../tank.ts";

const EVERY_ID = [...SPECIES, BONUS_SPECIES].map(({ id }) => id);
const ROOM = { left: 0, right: 195, top: 8, bottom: 380 };

function tankWith(ids: string[], calm = false) {
  const tank = new Tank(calm, seededRandom(7));
  tank.setRoom(ROOM);
  tank.fill(ids.map((id) => ({ id })));
  return tank;
}

function run(tank: Tank, seconds: number, each = () => {}) {
  for (let i = 0; i < seconds * 60; i++) {
    tank.tick(1 / 60);
    each();
  }
}

/** Puts a fish somewhere and leaves it there. */
function park(fish: TankFish, x: number, y: number) {
  Object.assign(fish, { x, y, goal: { x, y }, vx: 0, vy: 0, rest: 100 });
}

describe("swimming", () => {
  it("keeps every fish in the water, whatever gets tapped", () => {
    const tank = tankWith([...EVERY_ID, "bluegill", "bluegill", "rocket-fish"]);
    for (let round = 0; round < 40; round++) {
      const fish = tank.fish[round % tank.fish.length];
      tank.tap(round % 3 ? fish : { x: 20 + round * 4, y: round * 9 });
      run(tank, 0.7, () => {
        for (const { id, x, y } of tank.fish) {
          expect(x, id).toBeGreaterThan(ROOM.left + 5);
          expect(x, id).toBeLessThan(ROOM.right - 5);
          expect(y, id).toBeGreaterThan(ROOM.top - 30);
          expect(y, id).toBeLessThan(ROOM.bottom);
        }
      });
    }
  });

  it("goes back into the water that the list doesn't cover", () => {
    const tank = tankWith(EVERY_ID);
    tank.setRoom({ ...ROOM, bottom: 180 });
    run(tank, 40);
    for (const { y, height } of tank.fish) {
      expect(y).toBeLessThan(180 - height / 2 + 3);
    }
  });
});

describe("choosing fish", () => {
  it("only changes the fish that were added or removed", () => {
    const tank = tankWith(["bluegill", "red-snapper"]);
    const [bluegill, snapper] = tank.fish;
    tank.update([{ id: "red-snapper" }, { id: "tutor-tuna" }]);
    expect(tank.takeEvents().map(({ type }) => type)).toEqual(["joined"]);
    expect(bluegill.leaving).toBe(true);
    run(tank, 12);
    expect(tank.fish).toHaveLength(2);
    expect(tank.fish[0]).toBe(snapper);
    expect(tank.fish[1].id).toBe("tutor-tuna");
  });

  it("tells a golden fish from a normal one", () => {
    const tank = tankWith(["bluegill"]);
    tank.update([{ id: "bluegill", variant: "golden" }]);
    const staying = tank.fish.filter(({ leaving }) => !leaving);
    expect(staying.map(({ variant }) => variant)).toEqual(["golden"]);
  });
});

describe("tapping a fish", () => {
  it.each(EVERY_ID)("gets one reaction from %s, which ends", (id) => {
    const tank = tankWith([id]);
    const [fish] = tank.fish;
    expect(tank.tap(fish)).toBe(fish);
    tank.tap(fish);
    const reacted = tank.takeEvents().filter(({ type }) => type === "reacted");
    expect(reacted).toHaveLength(1);
    run(tank, 3);
    expect(fish.reaction).toBeNull();
  });

  it("picks the closest of two fish at the same spot", () => {
    const tank = tankWith(["bluegill", "red-snapper"]);
    const [near, far] = tank.fish;
    expect(near.distance).toBeGreaterThan(far.distance);
    park(near, 100, 100);
    park(far, 100, 100);
    expect(tank.fishAt({ x: 100, y: 100 })).toBe(near);
  });

  it("scatters the fish around the squirrel", () => {
    const tank = tankWith(["rabid-squirrel-fish", "bluegill", "red-snapper"]);
    const [squirrel, close, distant] = tank.fish;
    park(squirrel, 100, 100);
    park(close, 60, 130);
    park(distant, 100, 330);
    tank.tap(squirrel);
    const bolted = tank.takeEvents().filter(({ type }) => type === "bolted");
    expect(bolted.map(({ fish }) => fish)).toEqual([close]);
  });

  it("makes no fish bolt for visitors who want less motion", () => {
    const tank = tankWith(EVERY_ID, true);
    for (const fish of tank.fish) tank.tap(fish);
    run(tank, 4, () => {
      for (const { vx, vy } of tank.fish) {
        expect(Math.hypot(vx, vy)).toBeLessThan(25);
      }
    });
    const types = tank.takeEvents().map(({ type }) => type);
    expect(types).not.toContain("bolted");
  });
});

describe("tapping the water", () => {
  it("brings the fish nearby, who look at the spot and then move on", () => {
    const tank = tankWith(["bluegill", "red-snapper", "tutor-tuna"]);
    const [left, right, distant] = tank.fish;
    park(left, 40, 100);
    park(right, 160, 110);
    park(distant, 100, 330);
    const spot = { x: 100, y: 100 };
    expect(tank.tap(spot)).toBeNull();
    expect(distant.curious).toBeNull();
    run(tank, 3);
    for (const fish of [left, right]) {
      expect(Math.abs(fish.x - spot.x)).toBeLessThan(fish.width / 2 + 12);
      expect(fish.direction).toBe(fish.x < spot.x ? 1 : -1);
    }
    run(tank, 4);
    expect(left.curious).toBeNull();
    expect(right.curious).toBeNull();
  });
});
