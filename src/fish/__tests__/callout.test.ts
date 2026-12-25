import { describe, it, expect } from "vitest";
import { calloutFor, calloutSpot } from "../callout.ts";
import { Fight } from "../fights.ts";
import type { Phase, Swimmer } from "../game.ts";
import { BONUS_SPECIES, SPECIES } from "../species.ts";

const STEP = 1 / 30;
const fish = {} as Swimmer;

function reeling(fight: Fight): Phase {
  return { name: "reeling", fish, fight, from: { x: 30, depth: 40 } };
}

/** Taps only when the callout says so, and lists what it said per beat. */
function obey(id: string) {
  const fight = new Fight(id, () => 0.5);
  const said: Record<string, Set<string>> = {};
  let sinceTap = 0;
  for (let t = 0; t < 90 && !fight.landed && !fight.snapped; t += STEP) {
    const callout = calloutFor(reeling(fight), false);
    (said[fight.beat] ??= new Set()).add(callout?.text ?? "");
    if (callout?.mood === "tap" && sinceTap > 0.3) {
      fight.tap();
      sinceTap = 0;
    }
    fight.tick(STEP);
    sinceTap += STEP;
  }
  return { fight, said };
}

describe("calloutFor", () => {
  it.each([...SPECIES, BONUS_SPECIES].map(({ id }) => id))(
    "lands a %s without strain for who only follows the callout",
    (id) => {
      const { fight } = obey(id);
      expect(fight.landed).toBe(true);
      expect(fight.strain).toBe(0);
    },
  );

  it("counts down the tuna's bubbles", () => {
    const { said } = obey("tutor-tuna");
    expect([...said.answer]).toEqual(["x2", "x1", "x4", "x3"]);
    expect([...said.ask]).toEqual([""]);
  });

  it("doesn't give the tricks away", () => {
    expect([...obey("rabid-squirrel-fish").said.fake]).toEqual([""]);
    expect([...obey("red-snapper").said.flush]).toEqual([""]);
  });

  it("only explains the wait to beginners, but always the bite", () => {
    const waiting: Phase = { name: "waiting", time: 1, delay: 2 };
    expect(calloutFor(waiting, true)?.text).toBe("...");
    expect(calloutFor(waiting, false)).toBeNull();
    expect(calloutFor({ name: "bite", time: 0, fish }, false)?.text).toBe(
      "TAP!",
    );
    expect(calloutFor({ name: "idle" }, true)).toBeNull();
  });
});

describe("calloutSpot", () => {
  /** Plays until the beat, and says where the callout is on that side. */
  function spotAt(id: string, beat: string, x: number) {
    const fight = new Fight(id, () => 0.5);
    let sinceTap = 0;
    for (let i = 0; i < 1000 && fight.beat !== beat; i++) {
      if (fight.step.tap === "reel" && sinceTap > 0.3) {
        fight.tap();
        sinceTap = 0;
      }
      fight.tick(STEP);
      sinceTap += STEP;
    }
    expect(fight.beat).toBe(beat);
    return calloutSpot(reeling(fight), { x, depth: 0 });
  }

  it("is in the water while the fish is in the air", () => {
    expect(spotAt("dolphin-fish", "leap", 60).depth).toBeGreaterThan(0);
    expect(spotAt("dolphin-fish", "dive", 60).depth).toBeLessThan(0);
  });

  it("is behind the climbing squirrel, on both sides of the boat", () => {
    const climb = (x: number) => spotAt("rabid-squirrel-fish", "climb", x).x;
    expect(climb(58)).toBeGreaterThan(58);
    expect(climb(-58)).toBe(-climb(58));
  });
});
