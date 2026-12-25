import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  renderCatch,
  renderChooser,
  renderComplete,
  renderCompendium,
  renderVariantComplete,
} from "../dialogs.ts";
import { addCatch, emptySave, fillNext } from "../save.ts";
import { BONUS_SPECIES, SPECIES } from "../species.ts";

// jsdom can't draw, and what is drawn doesn't matter here
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect() {},
  } as unknown as null);
  // Missing in jsdom
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the compendium", () => {
  function open(caught: typeof SPECIES) {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    for (const species of caught) addCatch(save, { species, weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn(), vi.fn(), vi.fn());
    return dialog;
  }

  it("hides the bonus species until it is caught", () => {
    expect(
      open([]).querySelectorAll(".grid:not(.trophies) button"),
    ).toHaveLength(SPECIES.length);
    expect(
      open([BONUS_SPECIES]).querySelectorAll(".grid:not(.trophies) button"),
    ).toHaveLength(SPECIES.length + 1);
  });

  it("shows an aside only once its species is caught", () => {
    const species = SPECIES.find(({ aside }) => aside)!;
    const plain = SPECIES.find(({ aside }) => !aside)!;
    const aside = (caught: typeof SPECIES, shown = species) => {
      const dialog = open(caught);
      const buttons = dialog.querySelectorAll<HTMLElement>(
        ".grid:not(.trophies) button",
      );
      buttons[SPECIES.indexOf(shown)].click();
      return dialog.querySelector(".aside")?.textContent;
    };
    expect(aside([plain])).toBeUndefined();
    expect(aside([species])).toBe(species.aside);
    expect(aside([plain], plain)).toBeUndefined();
  });
});

describe("the card of a catch", () => {
  it("shows the note and the aside only for a new species", () => {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    const species = SPECIES.find(({ aside }) => aside)!;
    const land = (variant?: "golden") => {
      const caught = { species, variant, weight: 1 };
      renderCatch(dialog, caught, addCatch(save, caught));
      return dialog.textContent;
    };
    const first = land();
    expect(first).toContain(species.note);
    expect(first).toContain(species.aside);
    for (const later of [land(), land("golden")]) {
      expect(later).not.toContain(species.note);
      expect(later).not.toContain(species.aside);
    }
  });
});

describe("the way to the aquarium", () => {
  it("is there from the first catch", () => {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    const visit = vi.fn();
    const button = () => dialog.querySelector<HTMLElement>(".visit-aquarium");
    renderCompendium(dialog, save, vi.fn(), vi.fn(), visit, vi.fn());
    expect(button()).toBeNull();
    addCatch(save, { species: SPECIES[0], weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn(), visit, vi.fn());
    button()!.click();
    expect(visit).toHaveBeenCalledOnce();
  });
});

describe("choosing fish for the aquarium", () => {
  it("adds and removes them, up to what was caught", () => {
    const panel = document.createElement("section");
    const save = emptySave();
    const [species] = SPECIES;
    const golden = { species, variant: "golden", weight: 1 } as const;
    addCatch(save, { species, weight: 1 });
    addCatch(save, golden);
    const onChange = vi.fn();
    renderChooser(panel, save, onChange, vi.fn());

    const press = (label: string) =>
      panel.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click();
    expect(panel.querySelectorAll("li")).toHaveLength(2);
    press(`Add one ${species.name}`);
    press(`Add one ${species.name}`);
    press(`Add one Golden ${species.name}`);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(save.aquarium).toEqual([
      { id: species.id },
      { id: species.id, variant: "golden" },
    ]);
    expect(panel.querySelector(".count")!.textContent).toBe("2 of 12 fish");
    press(`Remove one ${species.name}`);
    press(`Remove one ${species.name}`);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(save.aquarium).toEqual([{ id: species.id, variant: "golden" }]);
  });
});

describe("the golden sticker", () => {
  it("is only on species that were caught in gold", () => {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    const [plain, golden] = SPECIES;
    addCatch(save, { species: plain, weight: 1 });
    addCatch(save, { species: golden, variant: "golden", weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn(), vi.fn(), vi.fn());

    const buttons = [...dialog.querySelectorAll<HTMLElement>(".grid button")];
    const stickered = buttons.filter((b) => b.querySelector(".sticker"));
    expect(stickered.map((b) => b.getAttribute("aria-label"))).toEqual([
      `${golden.name}, golden sticker`,
    ]);

    const entry = dialog.querySelector(".entry")!;
    expect(entry.querySelector(".sticker")).toBeNull();
    stickered[0].click();
    expect(entry.querySelector(".sticker")).not.toBeNull();
    expect(entry.textContent).toContain("Caught: 1, golden: 1");
  });

  it("comes with a picture that changes between the caught looks", () => {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    const [golden, plain] = SPECIES;
    addCatch(save, { species: golden, variant: "golden", weight: 1 });
    addCatch(save, { species: plain, weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn(), vi.fn(), vi.fn());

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

  it("sits next to the shiny one, with every look in the picture", () => {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    const [species] = SPECIES;
    addCatch(save, { species, variant: "shiny", weight: 1 });
    addCatch(save, { species, variant: "golden", weight: 1 });
    renderCompendium(dialog, save, vi.fn(), vi.fn(), vi.fn(), vi.fn());

    const button = dialog.querySelector(".grid button")!;
    expect(button.getAttribute("aria-label")).toBe(
      `${species.name}, golden sticker, shiny sticker`,
    );
    expect(button.querySelectorAll(".sticker")).toHaveLength(2);
    const entry = dialog.querySelector(".entry")!;
    expect(entry.textContent).toContain("Caught: 2, golden: 1, shiny: 1");
    const names = Array.from({ length: 3 }, () => {
      entry.querySelector<HTMLElement>("button.frame")!.click();
      return entry.querySelector("h3")!.textContent;
    });
    expect(names).toEqual([
      `Golden ${species.name}`,
      `Shiny ${species.name}`,
      species.name,
    ]);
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
      "New golden sticker!",
    );
    renderCatch(dialog, golden, addCatch(save, golden));
    expect(dialog.querySelector(".tag")!.textContent).toBe("");
  });
});

describe("the compendium cheat", () => {
  function setup() {
    const dialog = document.createElement("dialog");
    const onCheat = vi.fn();
    renderCompendium(dialog, emptySave(), vi.fn(), onCheat, vi.fn(), vi.fn());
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

describe("the achievements", () => {
  function open(cheats: number) {
    const dialog = document.createElement("dialog");
    const save = emptySave();
    for (let i = 0; i < cheats; i++) fillNext(save);
    const onBoat = vi.fn();
    const show = () =>
      renderCompendium(dialog, save, vi.fn(), vi.fn(), vi.fn(), onBoat);
    show();
    const trophies = () => [
      ...dialog.querySelectorAll<HTMLElement>(".trophies button"),
    ];
    const entry = () => dialog.querySelector(".entry")!;
    return { save, onBoat, show, trophies, entry };
  }

  it("say how far along the visitor is", () => {
    const { save, show, trophies, entry } = open(0);
    addCatch(save, { species: SPECIES[0], weight: 1 });
    show();
    trophies()[0].click();
    expect(entry().textContent).toContain("1 of 8 species");
    expect(entry().textContent).toContain("Unlocks: golden fish");
  });

  it("don't mention the hidden one until it is earned", () => {
    const { save, show, trophies } = open(3);
    expect(trophies()).toHaveLength(3);
    save.achievements.push("golden-aquarium");
    show();
    expect(trophies()).toHaveLength(4);
  });

  it("let the visitor turn the shiny boat off, but only once it is earned", () => {
    const early = open(2);
    early.trophies()[2].click();
    expect(early.entry().querySelector("button")).toBeNull();

    const { save, onBoat, trophies, entry } = open(3);
    trophies()[2].click();
    const button = entry().querySelector("button")!;
    expect(button.textContent).toBe("Shiny boat: on");
    button.click();
    expect(button.textContent).toBe("Shiny boat: off");
    expect(save.shinyBoat).toBe(false);
    expect(onBoat).toHaveBeenCalledOnce();
  });

  it("are on the card of each completion", () => {
    const { save } = open(3);
    const dialog = document.createElement("dialog");
    renderComplete(dialog, save);
    expect(dialog.textContent).toContain("Unlocked: golden fish");
    renderVariantComplete(dialog, save, "golden");
    expect(dialog.textContent).toContain("Unlocked: shiny fish");
    expect(dialog.textContent).toContain("room in the aquarium");
    renderVariantComplete(dialog, save, "shiny");
    expect(dialog.textContent).toContain("coat of paint for the boat");
  });
});
