import {
  ACHIEVEMENTS,
  achievement,
  progressOf,
  showsShinyBoat,
} from "./achievements.ts";
import type { Achievement, AchievementId } from "./achievements.ts";
import {
  AQUARIUM_LIMIT,
  addResident,
  canAdd,
  caughtLooks,
  countOf,
  removeResident,
} from "./aquarium.ts";
import {
  BONUS_SPECIES,
  SPECIES,
  VARIANTS,
  formatWeight,
  fullName,
} from "./species.ts";
import type { Species, Variant } from "./species.ts";
import type { Catch } from "./game.ts";
import { caughtCount, formatDuration, totalCatches } from "./save.ts";
import type { Save, addCatch } from "./save.ts";
import {
  FISH_SPRITES,
  STICKERS,
  TROPHIES,
  VARIANT_SPRITES,
} from "./sprites.ts";
import { capitalize } from "./text.ts";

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
function picture(
  species: Species,
  scale: number,
  { caught = true, variant }: { caught?: boolean; variant?: Variant } = {},
) {
  const sprites = variant ? VARIANT_SPRITES[variant] : FISH_SPRITES;
  const sprite = sprites[species.id];
  const canvas = sprite.toCanvas(caught ? undefined : "#8f7a58");
  canvas.className = "fish-picture";
  canvas.style.width = `${sprite.width * scale}px`;
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}

/** The variants of a species that were caught at least once. */
function caughtVariants(species: Species, save: Save): Variant[] {
  return VARIANTS.filter((variant) => save.records[species.id]?.[variant]);
}

/** One for each variant, for the corner of a picture. */
function stickers(variants: Variant[]): Child[] {
  if (variants.length === 0) return [];
  const images = variants.map((variant) => {
    const canvas = STICKERS[variant].toCanvas();
    canvas.className = `sticker sticker--${variant}`;
    return canvas;
  });
  const corner = el("span", { className: "stickers" }, ...images);
  corner.setAttribute("aria-hidden", "true");
  return [corner];
}

function rarityLabel(species: Species) {
  return el(
    "span",
    { className: `rarity rarity--${species.rarity}` },
    capitalize(species.rarity),
  );
}

function closeButton(dialog: HTMLDialogElement, label: string) {
  return el(
    "button",
    { type: "button", className: "primary", onclick: () => dialog.close() },
    label,
  );
}

/** The note, and the aside if there is one. */
function about({ note, aside }: Species) {
  return el(
    "div",
    { className: "note" },
    el("p", {}, note),
    ...(aside ? [el("p", { className: "aside" }, aside)] : []),
  );
}

export function renderCatch(
  dialog: HTMLDialogElement,
  { species, variant, weight }: Catch,
  { isNew, isNewVariant, isRecord }: ReturnType<typeof addCatch>,
) {
  let tag = isNew ? "New species!" : isRecord ? "New record!" : "";
  if (isNewVariant) {
    tag = isNew
      ? `New species, and it's ${variant}!`
      : `New ${variant} sticker!`;
  }
  dialog.replaceChildren(
    el("p", { className: "lead" }, "You caught a"),
    el("h2", { id: "catch-name" }, fullName(species, variant)),
    el(
      "div",
      { className: "frame" },
      picture(species, 5, { variant }),
      ...stickers(isNewVariant ? [variant!] : []),
    ),
    el("p", { className: "weight" }, formatWeight(weight)),
    el("p", {}, rarityLabel(species)),
    el("p", { className: "tag" }, tag),
    // Only once, so that catching the same species again stays quick
    ...(isNew ? [about(species)] : []),
    closeButton(dialog, "Keep fishing"),
  );
}

/** What a completion unlocked, for its card. */
function reward(id: AchievementId) {
  return el(
    "p",
    { className: "reward" },
    `Unlocked: ${achievement(id).reward}`,
  );
}

/** For every species in one variant. The bonus species isn't needed. */
export function renderVariantComplete(
  dialog: HTMLDialogElement,
  save: Save,
  variant: Variant,
) {
  dialog.replaceChildren(
    el(
      "p",
      { className: "lead" },
      `${capitalize(variant)} compendium complete`,
    ),
    el(
      "h2",
      { id: "complete-title" },
      `Every fish in the lake, all ${variant}`,
    ),
    el(
      "div",
      { className: "frame parade" },
      ...SPECIES.map((species) => picture(species, 2, { variant })),
    ),
    el(
      "p",
      {},
      `${formatDuration(save.seconds)} on the water, ${totalCatches(save)} fish caught`,
    ),
    reward(variant),
    el(
      "p",
      {},
      variant === "golden" && !save.achievements.includes("golden-aquarium")
        ? "They say golden fish like company. There's room in the aquarium."
        : "Nobody on shore is going to believe this.",
    ),
    closeButton(dialog, "Keep fishing"),
  );
}

export function renderComplete(dialog: HTMLDialogElement, save: Save) {
  const { seconds, catches } = save.completed!;
  dialog.replaceChildren(
    el("p", { className: "lead" }, "Compendium complete"),
    el("h2", { id: "complete-title" }, "That's every fish in the lake"),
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
    reward("compendium"),
    el(
      "p",
      {},
      save.records[BONUS_SPECIES.id]
        ? "The lake stays open if you want bigger ones."
        : "But they say something odd bites if you keep casting up and down the eastern shore.",
    ),
    closeButton(dialog, "Keep fishing"),
  );
}

/** The picture and the name. A tap shows the next look that was caught. */
function lookSwitcher(species: Species, variants: Variant[]): Child[] {
  const looks = [undefined, ...variants];
  let shown = 0;
  let fish = picture(species, 4);
  const name = el("h3", {}, species.name);
  const frame = el(
    "button",
    { type: "button", className: "frame", onclick: showNext },
    fish,
    ...stickers(variants),
  );

  function describe() {
    const next = looks[(shown + 1) % looks.length] ?? "normal";
    frame.setAttribute("aria-label", `Show the ${next} one`);
  }
  function showNext() {
    shown = (shown + 1) % looks.length;
    const variant = looks[shown];
    const other = picture(species, 4, { variant });
    fish.replaceWith(other);
    fish = other;
    name.textContent = fullName(species, variant);
    describe();
  }
  describe();
  return [frame, name];
}

function renderEntry(species: Species, save: Save): Child[] {
  const record = save.records[species.id];
  const variants = caughtVariants(species, save);
  const frame = el(
    "div",
    { className: "frame" },
    picture(species, 4, { caught: !!record }),
  );
  if (!record) {
    return [
      frame,
      el("h3", {}, "???"),
      el("p", {}, rarityLabel(species)),
      el("p", { className: "note" }, "Not caught yet"),
    ];
  }
  return [
    ...(variants.length > 0
      ? lookSwitcher(species, variants)
      : [frame, el("h3", {}, species.name)]),
    el("p", {}, rarityLabel(species)),
    el("p", {}, `Biggest: ${formatWeight(record.best)}`),
    el(
      "p",
      {},
      [
        `Caught: ${record.count}`,
        ...variants.map((variant) => `${variant}: ${record[variant]}`),
      ].join(", "),
    ),
    about(species),
  ];
}

/** The trophy, or only its shape until it is earned. */
function trophyPicture({ id }: Achievement, save: Save, scale: number) {
  const sprite = TROPHIES[id];
  const earned = save.achievements.includes(id);
  const canvas = sprite.toCanvas(earned ? undefined : "#8f7a58");
  canvas.className = "fish-picture";
  canvas.style.width = `${sprite.width * scale}px`;
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}

function renderAchievement(
  one: Achievement,
  save: Save,
  onBoat: () => void,
): Child[] {
  const earned = save.achievements.includes(one.id);
  const progress = `${progressOf(save, one)} of ${SPECIES.length} species`;
  const children = [
    el("div", { className: "frame" }, trophyPicture(one, save, 8)),
    el("h3", {}, one.name),
    el("p", {}, earned ? "Earned" : progress),
    el(
      "div",
      { className: "note" },
      el("p", {}, one.goal),
      el("p", {}, `${earned ? "Unlocked" : "Unlocks"}: ${one.reward}`),
    ),
  ];
  if (one.id === "shiny" && earned) {
    const button = el("button", { type: "button" }, "Shiny boat");
    const show = () => {
      button.textContent = `Shiny boat: ${showsShinyBoat(save) ? "on" : "off"}`;
    };
    button.addEventListener("click", () => {
      save.shinyBoat = !save.shinyBoat;
      show();
      onBoat();
    });
    show();
    children.at(-1)!.append(button);
  }
  return children;
}

export function renderCompendium(
  dialog: HTMLDialogElement,
  save: Save,
  onReset: () => void,
  onCheat: () => void,
  onAquarium: () => void,
  onBoat: () => void,
) {
  const entry = el("section", { className: "entry" });
  entry.setAttribute("aria-live", "polite");
  const buttons = new Map<Species | Achievement, HTMLButtonElement>();

  function select(one: Species | Achievement) {
    entry.replaceChildren(
      ...("goal" in one
        ? renderAchievement(one, save, onBoat)
        : renderEntry(one, save)),
    );
    for (const [other, button] of buttons) {
      button.setAttribute("aria-pressed", String(other === one));
    }
  }

  const grid = el("div", { className: "grid" });
  const hasBonus = !!save.records[BONUS_SPECIES.id];
  for (const species of hasBonus ? [...SPECIES, BONUS_SPECIES] : SPECIES) {
    const scale = Math.min(2, 66 / FISH_SPRITES[species.id].width);
    const caught = !!save.records[species.id];
    const variants = caughtVariants(species, save);
    const button = el(
      "button",
      { type: "button", onclick: () => select(species) },
      caught ? picture(species, scale) : "?",
      ...stickers(variants),
    );
    button.setAttribute(
      "aria-label",
      caught
        ? [species.name, ...variants.map((v) => `${v} sticker`)].join(", ")
        : `Not caught yet, ${species.rarity}`,
    );
    buttons.set(species, button);
    grid.append(button);
  }

  const trophies = el("div", { className: "grid trophies" });
  for (const one of ACHIEVEMENTS) {
    const earned = save.achievements.includes(one.id);
    if (one.hidden && !earned) continue;
    const button = el(
      "button",
      {
        type: "button",
        onclick: () => {
          select(one);
          // On a phone, the text can be above what fits on the screen
          entry.querySelector("h3")!.scrollIntoView({ block: "nearest" });
        },
      },
      trophyPicture(one, save, one.id === "golden-aquarium" ? 4 : 3),
    );
    button.setAttribute(
      "aria-label",
      `${one.name}, ${earned ? "earned" : "not earned yet"}`,
    );
    buttons.set(one, button);
    trophies.append(button);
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
      "Reset",
    );
    reset.disabled = totalCatches(save) === 0;
    footer.replaceChildren(reset, closeButton(dialog, "Back to the lake"));
  }
  function confirmReset() {
    const keep = el(
      "button",
      { type: "button", className: "primary", onclick: showReset },
      "Keep it",
    );
    footer.replaceChildren(
      el("span", {}, "Erase everything you caught?"),
      el(
        "button",
        { type: "button", className: "quiet", onclick: onReset },
        "Erase",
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
        el("h2", { id: "compendium-title", onclick: countTap }, "Compendium"),
        el(
          "p",
          { className: "count" },
          `${caughtCount(save)} of ${SPECIES.length} species${hasBonus ? " + 1" : ""}`,
        ),
        grid,
        el("h3", {}, "Achievements"),
        trophies,
        ...(totalCatches(save) > 0
          ? [
              el(
                "button",
                {
                  type: "button",
                  className: "visit-aquarium",
                  onclick: onAquarium,
                },
                "Aquarium",
              ),
            ]
          : []),
      ),
    ),
    footer,
  );
  select(SPECIES.find((species) => save.records[species.id]) ?? SPECIES[0]);
}

/** Where the visitor picks who swims in the aquarium. */
export function renderChooser(
  panel: HTMLElement,
  save: Save,
  onChange: () => void,
  onDone: () => void,
) {
  const count = el("p", { className: "count" });
  count.setAttribute("role", "status");
  const updates: (() => void)[] = [];
  function update() {
    count.textContent = `${save.aquarium.length} of ${AQUARIUM_LIMIT} fish`;
    for (const one of updates) one();
  }

  const rows = caughtLooks(save.records).map(({ species, variant, caught }) => {
    const look = { id: species.id, variant };
    const name = fullName(species, variant);
    const amount = el("p", {});
    const change = (label: string, text: string, apply: () => void) => {
      const button = el(
        "button",
        {
          type: "button",
          onclick: () => {
            // Not disabled at the limit, or the keyboard would lose its place
            if (button.getAttribute("aria-disabled") === "true") return;
            apply();
            update();
            onChange();
          },
        },
        text,
      );
      button.setAttribute("aria-label", `${label} ${name}`);
      return button;
    };
    const less = change("Remove one", "−", () => removeResident(save, look));
    const more = change("Add one", "+", () => addResident(save, look));
    updates.push(() => {
      const inside = countOf(save.aquarium, look);
      amount.textContent = `${inside} of ${caught}`;
      less.setAttribute("aria-disabled", String(inside === 0));
      more.setAttribute("aria-disabled", String(!canAdd(save, look)));
    });
    const scale = Math.min(2, 60 / FISH_SPRITES[species.id].width);
    return el(
      "li",
      {},
      el("div", { className: "frame" }, picture(species, scale, { variant })),
      el("div", {}, el("h3", {}, name), amount),
      less,
      more,
    );
  });

  panel.replaceChildren(
    el(
      "header",
      {},
      el("div", {}, el("h2", { id: "chooser-title" }, "Choose fish"), count),
      el(
        "button",
        { type: "button", className: "primary", onclick: onDone },
        "Done",
      ),
    ),
    el("ul", {}, ...rows),
  );
  update();
}
