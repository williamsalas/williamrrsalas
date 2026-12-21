import { BONUS_SPECIES, SPECIES, formatWeight } from "./species.ts";
import type { Species } from "./species.ts";
import type { Catch } from "./game.ts";
import { caughtCount, formatDuration, totalCatches } from "./save.ts";
import type { Save } from "./save.ts";
import { FISH_SPRITES } from "./sprites.ts";

type Child = Node | string;

/** Tap the compendium's title this often, without a long pause, to cheat. */
const CHEAT_TAPS = 7;
const CHEAT_PAUSE_MS = 1000;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}

/** The fish, or only its shape while it hasn't been caught. */
function picture(species: Species, scale: number, caught = true) {
  const sprite = FISH_SPRITES[species.id];
  const canvas = sprite.toCanvas(caught ? undefined : "#8f7a58");
  canvas.className = "fish-picture";
  canvas.style.width = `${sprite.width * scale}px`;
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}

function rarityLabel(species: Species) {
  return el(
    "span",
    { className: `rarity rarity--${species.rarity}` },
    species.rarity,
  );
}

function closeButton(dialog: HTMLDialogElement, label: string) {
  return el(
    "button",
    { type: "button", className: "primary", onclick: () => dialog.close() },
    label,
  );
}

export function renderCatch(
  dialog: HTMLDialogElement,
  { species, weight }: Catch,
  { isNew, isRecord }: { isNew: boolean; isRecord: boolean },
) {
  const tag = isNew ? "new species!" : isRecord ? "new record!" : "";
  dialog.replaceChildren(
    el("p", { className: "lead" }, "you caught a"),
    el("h2", { id: "catch-name" }, species.name),
    el("div", { className: "frame" }, picture(species, 5)),
    el("p", { className: "weight" }, formatWeight(weight)),
    el("p", {}, rarityLabel(species)),
    el("p", { className: "tag" }, tag),
    ...(isNew && species.story
      ? [el("p", {}, "read its story in the compendium")]
      : []),
    closeButton(dialog, "keep fishing"),
  );
}

export function renderComplete(dialog: HTMLDialogElement, save: Save) {
  const { seconds, catches } = save.completed!;
  dialog.replaceChildren(
    el("p", { className: "lead" }, "compendium complete"),
    el("h2", { id: "complete-title" }, "that's every fish in the lake"),
    el(
      "div",
      { className: "frame parade" },
      ...SPECIES.map((species) => picture(species, 2)),
    ),
    el(
      "p",
      {},
      `${formatDuration(seconds)} on the water, ${catches} fish caught`,
    ),
    el(
      "p",
      {},
      save.records[BONUS_SPECIES.id]
        ? "the lake stays open if you want bigger ones."
        : "but they say something odd bites if you keep casting up and down the eastern shore.",
    ),
    closeButton(dialog, "keep fishing"),
  );
}

/** Every story on one page, for people who would rather not fish. */
export function renderAbout(dialog: HTMLDialogElement, save: Save) {
  const stories = [...SPECIES].reverse().flatMap((species) => {
    const { story } = species;
    if (!story) return [];
    // Still only a shape until it is caught, so there is something left to find
    const caught = !!save.records[species.id];
    return [
      el(
        "li",
        {},
        el("div", { className: "frame" }, picture(species, 2, caught)),
        el(
          "div",
          {},
          el("h3", {}, story.title),
          el("p", { className: "detail" }, story.detail),
          el("p", {}, story.text),
        ),
      ),
    ];
  });
  const link = (href: string, label: string) =>
    el("a", { href, target: "_blank", rel: "noopener noreferrer" }, label);
  const close = closeButton(dialog, "close");
  // Otherwise the first link gets the focus when the page opens
  close.autofocus = true;
  dialog.replaceChildren(
    el(
      "div",
      { className: "page" },
      el("h2", { id: "about-title" }, "hi, i'm william salas"),
      el("p", {}, "software developer from southern california"),
      el("ul", {}, ...stories),
    ),
    el(
      "footer",
      {},
      link("https://linkedin.com/in/williamsalas", "linkedin"),
      link("https://github.com/williamsalas", "github"),
      close,
    ),
  );
}

function renderEntry(species: Species, save: Save): Child[] {
  const record = save.records[species.id];
  const frame = el(
    "div",
    { className: "frame" },
    picture(species, 4, !!record),
  );
  if (!record) {
    return [
      frame,
      el("h3", {}, "???"),
      el("p", {}, rarityLabel(species)),
      el(
        "p",
        { className: "note" },
        species.story
          ? "Not caught yet. It knows a part of my story."
          : "Not caught yet.",
      ),
    ];
  }
  return [
    frame,
    el("h3", {}, species.name),
    el("p", {}, rarityLabel(species)),
    el("p", {}, `biggest: ${formatWeight(record.best)}`),
    el("p", {}, `caught: ${record.count}`),
    el("p", { className: "note" }, species.note),
  ];
}

function renderStory({ id, story }: Species, save: Save): Child[] {
  if (!story || !save.records[id]) return [];
  return [
    el("h3", {}, story.title),
    el("p", { className: "detail" }, story.detail),
    el("p", {}, story.text),
  ];
}

export function renderCompendium(
  dialog: HTMLDialogElement,
  save: Save,
  onReset: () => void,
  onCheat: () => void,
) {
  const entry = el("section", { className: "entry" });
  entry.setAttribute("aria-live", "polite");
  // Below the grid, so the grid stays put whatever the length of the story
  const story = el("section", { className: "story" });
  story.setAttribute("aria-live", "polite");
  const buttons = new Map<Species, HTMLButtonElement>();

  function select(species: Species) {
    entry.replaceChildren(...renderEntry(species, save));
    story.replaceChildren(...renderStory(species, save));
    for (const [other, button] of buttons) {
      button.setAttribute("aria-pressed", String(other === species));
    }
  }

  const grid = el("div", { className: "grid" });
  const hasBonus = !!save.records[BONUS_SPECIES.id];
  for (const species of hasBonus ? [...SPECIES, BONUS_SPECIES] : SPECIES) {
    const scale = Math.min(2, 66 / FISH_SPRITES[species.id].width);
    const caught = !!save.records[species.id];
    const button = el(
      "button",
      { type: "button", onclick: () => select(species) },
      caught ? picture(species, scale) : "?",
    );
    button.setAttribute(
      "aria-label",
      caught ? species.name : `Not caught yet, ${species.rarity}`,
    );
    buttons.set(species, button);
    grid.append(button);
  }

  let taps = 0;
  let lastTap = 0;
  function countTap(e: MouseEvent) {
    taps = e.timeStamp - lastTap > CHEAT_PAUSE_MS ? 1 : taps + 1;
    lastTap = e.timeStamp;
    if (taps === CHEAT_TAPS) onCheat();
  }

  const footer = el("footer");
  function showReset() {
    const reset = el(
      "button",
      { type: "button", className: "quiet", onclick: confirmReset },
      "reset",
    );
    reset.disabled = totalCatches(save) === 0;
    footer.replaceChildren(reset, closeButton(dialog, "back to the lake"));
  }
  function confirmReset() {
    const keep = el(
      "button",
      { type: "button", className: "primary", onclick: showReset },
      "keep it",
    );
    footer.replaceChildren(
      el("span", {}, "erase everything you caught?"),
      el(
        "button",
        { type: "button", className: "quiet", onclick: onReset },
        "erase",
      ),
      keep,
    );
    keep.focus();
  }
  showReset();

  dialog.replaceChildren(
    el(
      "div",
      { className: "pages" },
      entry,
      el(
        "section",
        {},
        el("h2", { id: "compendium-title", onclick: countTap }, "compendium"),
        el(
          "p",
          { className: "count" },
          `${caughtCount(save)} of ${SPECIES.length} species${hasBonus ? " + 1" : ""}`,
        ),
        grid,
        story,
      ),
    ),
    footer,
  );
  select(SPECIES.find((species) => save.records[species.id]) ?? SPECIES[0]);
}
