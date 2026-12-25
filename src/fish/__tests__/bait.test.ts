import { describe, expect, it } from "vitest";
import {
  BAIT_CATCHES,
  baitLabel,
  baitProblem,
  earnBait,
  isBaitReady,
  throwBait,
} from "../bait.ts";
import { Game } from "../game.ts";
import { emptySave } from "../save.ts";

function calmGame(): Game {
  const game = new Game();
  for (const fish of game.fish) fish.variant = undefined;
  return game;
}

function readySave() {
  const save = emptySave();
  for (let i = 0; i < BAIT_CATCHES; i++) earnBait(save);
  return save;
}

describe("bait", () => {
  it("takes a few catches, and says how many are left", () => {
    const save = emptySave();
    const game = calmGame();
    expect(baitProblem(save, game)).toBe(
      `${BAIT_CATCHES} more catches for bait`,
    );
    for (let i = 1; i < BAIT_CATCHES; i++) earnBait(save);
    expect(baitProblem(save, game)).toBe("1 more catch for bait");
    expect(throwBait(save, game)).toBe(false);
    expect(save.bait).toBe(BAIT_CATCHES - 1);
    earnBait(save);
    expect(baitProblem(save, game)).toBeUndefined();
  });

  it("counts down on the button until it can be thrown", () => {
    const save = emptySave();
    const labels = [baitLabel(save)];
    for (let i = 0; i < BAIT_CATCHES; i++) {
      earnBait(save);
      labels.push(baitLabel(save));
    }
    expect(labels).toEqual([
      "Catch 3 more",
      "Catch 2 more",
      "Catch 1 more",
      "Throw bait",
    ]);
  });

  it("never holds more than one throw", () => {
    const save = readySave();
    earnBait(save);
    expect(save.bait).toBe(BAIT_CATCHES);
    expect(throwBait(save, calmGame())).toBe(true);
    expect(save.bait).toBe(0);
  });

  it("isn't used up when it can't be thrown", () => {
    const save = readySave();
    const casting = calmGame();
    casting.tap({ x: 0, depth: 50 });
    const lucky = calmGame();
    lucky.fish[0].variant = "golden";
    for (const game of [casting, lucky]) {
      expect(baitProblem(save, game)).toBeTruthy();
      expect(throwBait(save, game)).toBe(false);
      expect(isBaitReady(save)).toBe(true);
    }
  });
});
