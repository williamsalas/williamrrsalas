import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderCatch, renderCompendium } from "../dialogs.ts";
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
  function open(caught: typeof SPECIES) {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    for (const species of caught) addCatch(save, { species, weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn());
    return dialog;
  }

  it("hides the bonus species until it is caught", () => {
    expect(open([]).querySelectorAll(".grid button")).toHaveLength(
      SPECIES.length,
    );
    expect(open([BONUS_SPECIES]).querySelectorAll(".grid button")).toHaveLength(
      SPECIES.length + 1,
    );
  });
});

describe("the golden sticker", () => {
  it("is only on species that were caught in gold", () => {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    const [plain, golden] = SPECIES;
    addCatch(save, { species: plain, weight: 1 });
    addCatch(save, { species: golden, variant: "golden", weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn());

    const buttons = [...dialog.querySelectorAll<HTMLElement>(".grid button")];
    const stickered = buttons.filter((b) => b.querySelector(".sticker"));
    expect(stickered.map((b) => b.getAttribute("aria-label"))).toEqual([
      `${golden.name}, golden sticker`,
    ]);

    const entry = dialog.querySelector(".entry")!;
    expect(entry.querySelector(".sticker")).toBeNull();
    stickered[0].click();
    expect(entry.querySelector(".sticker")).not.toBeNull();
    expect(entry.textContent).toContain("caught: 1, golden: 1");
  });

  it("comes with a picture that changes between the caught looks", () => {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    const [golden, plain] = SPECIES;
    addCatch(save, { species: golden, variant: "golden", weight: 1 });
    addCatch(save, { species: plain, weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn());

    const entry = dialog.querySelector(".entry")!;
    const name = () => entry.querySelector("h3")!.textContent;
    const names = [name()];
    for (let i = 0; i < 3; i++) {
      entry.querySelector<HTMLElement>("button.frame")!.click();
      expect(entry.querySelectorAll(".fish-picture")).toHaveLength(1);
      names.push(name());
    }
    expect(names).toEqual([
      golden.name,
      `Golden ${golden.name}`,
      golden.name,
      `Golden ${golden.name}`,
    ]);

    dialog.querySelectorAll<HTMLElement>(".grid button")[1].click();
    expect(name()).toBe(plain.name);
    expect(entry.querySelector("button")).toBeNull();
  });

  it("is announced with the first golden catch", () => {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    const [species] = SPECIES;
    const golden = { species, variant: "golden", weight: 1 } as const;
    addCatch(save, { species, weight: 2 });
    renderCatch(dialog, golden, addCatch(save, golden));
    expect(dialog.querySelector("h2")!.textContent).toBe(
      `Golden ${species.name}`,
    );
    expect(dialog.querySelector(".tag")!.textContent).toBe(
      "new golden sticker!",
    );
    renderCatch(dialog, golden, addCatch(save, golden));
    expect(dialog.querySelector(".tag")!.textContent).toBe("");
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
