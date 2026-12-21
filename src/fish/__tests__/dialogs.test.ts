import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderCompendium } from "../dialogs.ts";
import { emptySave } from "../save.ts";

// jsdom can't draw, and what is drawn doesn't matter here
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect() {},
  } as unknown as null);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the compendium cheat", () => {
  function setup() {
    const dialog = document.createElement("dialog");
    const onCheat = vi.fn();
    renderCompendium(dialog, emptySave(), vi.fn(), onCheat);
    const title = dialog.querySelector("h2")!;
    function tapAt(time: number) {
      const click = new MouseEvent("click");
      Object.defineProperty(click, "timeStamp", { value: time });
      title.dispatchEvent(click);
    }
    return { onCheat, tapAt };
  }

  it("runs on the seventh quick tap on the title", () => {
    const { onCheat, tapAt } = setup();
    for (let i = 1; i <= 6; i++) tapAt(5000 + i * 200);
    expect(onCheat).not.toHaveBeenCalled();
    tapAt(6400);
    expect(onCheat).toHaveBeenCalledOnce();
  });

  it("starts counting again after a pause", () => {
    const { onCheat, tapAt } = setup();
    for (let i = 1; i <= 6; i++) tapAt(5000 + i * 200);
    tapAt(9000);
    expect(onCheat).not.toHaveBeenCalled();
  });
});
