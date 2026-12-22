import { describe, it, expect } from "vitest";
import { Fight, MAX_STRAIN, climbed, fightSpot } from "../fights.ts";
import type { Beat } from "../fights.ts";
import { ZONE } from "../game.ts";
import { BONUS_SPECIES, SPECIES } from "../species.ts";

const STEP = 1 / 30;
const ALL = [...SPECIES, BONUS_SPECIES].map(({ id }) => id);

/** Always picks the middle, so every fight goes the same way. */
function start(id: string): Fight {
  return new Fight(id, () => 0.5);
}

function wait(fight: Fight, seconds: number) {
  for (let t = 0; t < seconds; t += STEP) fight.tick(STEP);
}

/** Waits for a beat, and only taps when `eager` says so. */
function until(fight: Fight, beat: Beat, eager = false) {
  for (let i = 0; i < 1000 && fight.beat !== beat; i++) {
    if (eager && fight.step.tap === "reel") fight.tap();
    fight.tick(STEP);
  }
  expect(fight.beat).toBe(beat);
}

/** Does what every cue asks for, and lists the beats on the way. */
function playWell(fight: Fight): { beats: Beat[]; seconds: number } {
  const beats: Beat[] = [];
  let seconds = 0;
  let sinceTap = 0;
  while (!fight.landed && !fight.snapped && seconds < 60) {
    if (beats.at(-1) !== fight.beat) beats.push(fight.beat);
    if (/reel|answer/.test(fight.step.tap) && sinceTap > 0.3) {
      fight.tap();
      sinceTap = 0;
    }
    fight.tick(STEP);
    seconds += STEP;
    sinceTap += STEP;
  }
  return { beats, seconds };
}

describe("every fight", () => {
  it.each(ALL)("lands a %s without strain for who follows the cues", (id) => {
    const fight = start(id);
    const { seconds } = playWell(fight);
    expect(fight.landed).toBe(true);
    expect(fight.strain).toBe(0);
    expect(seconds).toBeLessThan(18);
  });

  it("is different for every species", () => {
    const seen = ALL.map((id) => [...new Set(playWell(start(id)).beats)]);
    const plain = seen.filter((beats) =>
      beats.every((beat) => beat === "calm" || beat === "pull"),
    );
    // The bluegill, which teaches reeling, and the broken bonus species
    expect(plain).toHaveLength(2);
    expect(new Set(seen.map(String)).size).toBe(ALL.length);
  });

  it.each(ALL)("keeps a %s in water that every screen shows", (id) => {
    for (const x of [-82, 0, 82]) {
      const fight = start(id);
      for (let i = 0; i < 900 && !fight.landed && !fight.snapped; i++) {
        if (fight.step.tap === "reel" && i % 10 === 0) fight.tap();
        fight.tick(STEP);
        const spot = fightSpot(fight, { x, depth: 94 });
        expect(spot.depth).toBeLessThan(ZONE.depth + 20);
        if (fight.beat !== "leap") {
          expect(spot.depth).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it("reels the fish in on the side it was hooked on", () => {
    const fight = start("bluegill");
    while (fight.progress < 0.8) {
      fight.tap();
      wait(fight, 0.3);
    }
    const right = fightSpot(fight, { x: 60, depth: 40 }).x;
    expect(right).toBeGreaterThan(0);
    expect(fightSpot(fight, { x: -60, depth: 40 }).x).toBeCloseTo(-right);
  });

  it("never snaps the line on the first mistake", () => {
    expect(MAX_STRAIN).toBeGreaterThan(1);
    for (const id of ALL) {
      const fight = start(id);
      while (fight.strain === 0 && !fight.landed) {
        fight.tap();
        fight.tick(STEP);
      }
      expect(fight.snapped).toBe(false);
    }
  });
});

describe("the red snapper", () => {
  it("turns red before it pulls", () => {
    const { beats } = playWell(start("red-snapper"));
    expect(beats).toEqual(["calm", "flush", "pull", "calm"]);
  });
});

describe("the tutor tuna", () => {
  it("wants exactly one tap for each bubble", () => {
    const fight = start("tutor-tuna");
    until(fight, "answer");
    expect(fight.step.taps).toBe(2);
    fight.tap();
    wait(fight, 0.3);
    expect(fight.beat).toBe("answer");
    fight.tap();
    expect(fight.beat).toBe("check");
    wait(fight, 1);
    expect(fight.progress).toBe(0.5);
  });

  it("asks again after a tap too many", () => {
    const fight = start("tutor-tuna");
    until(fight, "check", true);
    wait(fight, 0.5);
    expect(fight.tap()).toBe("strained");
    until(fight, "ask");
    expect(fight.progress).toBe(0);
    expect(fight.step.taps).toBe(2);
  });
});

describe("the raider swordfish", () => {
  it("strains the line when a flash is missed or tapped too early", () => {
    const fight = start("raider-swordfish");
    wait(fight, 0.5);
    expect(fight.tap()).toBe("strained");
    until(fight, "flash");
    until(fight, "guard");
    expect(fight.strain).toBe(2);
    expect(fight.progress).toBe(0);
  });
});

describe("the dolphin fish", () => {
  it("only comes closer while it is in the air", () => {
    const fight = start("dolphin-fish");
    until(fight, "dive", true);
    const before = fight.progress;
    fight.tap();
    expect(fight.progress).toBe(before);
    until(fight, "leap");
    wait(fight, 0.5);
    expect(fightSpot(fight, { x: 40, depth: 60 }).depth).toBeLessThan(-20);
    fight.tap();
    expect(fight.progress).toBeGreaterThan(before);
  });
});

describe("goldfin sacks", () => {
  it("sinks back between taps, but less with every coin it loses", () => {
    const fight = start("goldfin-sacks");
    const drag = () => fight.step.drag ?? 0;
    const heaviest = drag();
    fight.tap();
    const reeled = fight.progress;
    wait(fight, 0.3);
    expect(fight.progress).toBeLessThan(reeled);
    expect(drag()).toBeLessThan(heaviest);
  });
});

describe("the rocket fish", () => {
  it("runs out of fuel", () => {
    const fight = start("rocket-fish");
    const beats: Beat[] = [];
    for (let i = 0; i < 1000 && !fight.landed; i++) {
      if (beats.at(-1) !== fight.beat) beats.push(fight.beat);
      // Just often enough to keep the line tight
      if (fight.step.tap === "reel" && i % 45 === 0) fight.tap();
      fight.tick(STEP);
    }
    expect(beats.filter((beat) => beat === "burn")).toHaveLength(3);
    expect(beats.at(-1)).toBe("calm");
  });
});

describe("the rabid squirrel fish", () => {
  it("plays dead, and a tap then strains the line", () => {
    const fight = start("rabid-squirrel-fish");
    until(fight, "fake", true);
    wait(fight, 0.5);
    expect(fight.tap()).toBe("strained");
  });

  it("runs up the line until the collie has barked four times", () => {
    const fight = start("rabid-squirrel-fish");
    until(fight, "rush", true);
    expect(fight.tap()).toBe(null);
    until(fight, "climb");
    // Barking never comes before there is something to see
    expect(climbed(fight)).toBeGreaterThan(0.4);
    for (let i = 0; i < 4; i++) {
      fight.tap();
      wait(fight, 0.2);
    }
    expect(fight.beat).toBe("calm");
    expect(fight.strain).toBe(0);
  });

  it("climbs on the side it was hooked on", () => {
    const fight = start("rabid-squirrel-fish");
    until(fight, "climb", true);
    expect(fightSpot(fight, { x: 40, depth: 60 }).x).toBeGreaterThan(0);
    expect(fightSpot(fight, { x: -40, depth: 60 }).x).toBeLessThan(0);
  });

  it("strains the line when it reaches the boat", () => {
    const fight = start("rabid-squirrel-fish");
    until(fight, "climb", true);
    until(fight, "calm");
    expect(fight.strain).toBe(1);
  });
});
