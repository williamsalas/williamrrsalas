import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderAbout, renderCompendium } from "../dialogs.ts";
import { addCatch, emptySave } from "../save.ts";
import { BONUS_SPECIES, SPECIES } from "../species.ts";

// jsdom can't draw, and what is drawn doesn't matter here
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect() {},
  } as unknown as null);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the compendium", () => {
  const withStory = SPECIES.find((species) => species.story)!;

  function open(caught: typeof SPECIES) {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    for (const species of caught) addCatch(save, { species, weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn());
    return dialog;
  }

  it("tells a story only once its fish is caught", () => {
    expect(open([]).textContent).not.toContain(withStory.story!.text);
    expect(open([withStory]).textContent).toContain(withStory.story!.text);
  });

  it("hides the bonus species until it is caught", () => {
    expect(open([]).querySelectorAll(".grid button")).toHaveLength(
      SPECIES.length,
    );
    expect(open([BONUS_SPECIES]).querySelectorAll(".grid button")).toHaveLength(
      SPECIES.length + 1,
    );
  });
});

describe("the about page", () => {
  it("tells every story without a single catch", () => {
    const dialog = document.createElement("dialog");
    renderAbout(dialog, emptySave());
    for (const { story } of SPECIES) {
      if (story) expect(dialog.textContent).toContain(story.text);
    }
  });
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
