import "./fish.less";
import {
  renderAbout,
  renderCatch,
  renderCompendium,
  renderComplete,
} from "./dialogs.ts";
import { Game, ZONE } from "./game.ts";
import type { GameEvent, Point } from "./game.ts";
import {
  addCatch,
  caughtCount,
  emptySave,
  fillCompendium,
  loadSave,
  storeSave,
  totalCatches,
} from "./save.ts";
import { Scene } from "./scene.ts";
import { LOOKS, loadSeason, nextSeason, storeSeason } from "./seasons.ts";
import { SPECIES } from "./species.ts";
import { SEASON_ICONS } from "./sprites.ts";

function byId<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const canvas = byId<HTMLCanvasElement>("scene");
const hint = byId("hint");
const catchDialog = byId<HTMLDialogElement>("catch");
const compendium = byId<HTMLDialogElement>("compendium");
const complete = byId<HTMLDialogElement>("complete");
const about = byId<HTMLDialogElement>("about");
const dialogs = [catchDialog, compendium, complete, about];

let save = loadSave();
const game = new Game(Object.keys(save.records));
let season = loadSeason();
const scene = new Scene(
  canvas,
  window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  season,
);
/** Only set once someone plays with the keyboard. */
let aim: Point | null = null;
/** A short message that replaces the hint, and when it goes away. */
let notice = { text: "", until: 0 };

const ESCAPED: Record<
  Extract<GameEvent, { type: "escaped" }>["reason"],
  string
> = {
  missed: "too slow, it got away",
  snapped: "the line snapped!",
  slack: "it slipped off the hook",
};

function say(text: string, seconds = 2) {
  notice = { text, until: performance.now() + seconds * 1000 };
}

function isPaused() {
  return dialogs.some((dialog) => dialog.open);
}

function showProgress() {
  byId("progress").textContent = `${caughtCount(save)}/${SPECIES.length}`;
}

function hintText(): string {
  if (performance.now() < notice.until) return notice.text;
  const { phase } = game;
  // The pull is worth repeating, because it only comes with rarer fish
  if (phase.name === "reeling" && phase.pull > 0) return "it's pulling, wait!";
  if (totalCatches(save) >= 3) return "";
  switch (phase.name) {
    case "idle":
      return "tap the water to cast near a fish";
    case "waiting":
    case "approaching":
      return "wait for a bite...";
    case "bite":
      return "tap now!";
    case "reeling":
      return "tap to reel it in";
    default:
      return "";
  }
}

function handle(event: GameEvent) {
  switch (event.type) {
    case "splash":
      scene.splash(game.hook.x);
      break;
    case "hooked":
      notice.until = 0;
      break;
    case "strain":
      say("easy, the line is straining!", 0.8);
      break;
    case "escaped":
      scene.splash(game.hook.x);
      say(ESCAPED[event.reason]);
      break;
    case "caught": {
      const news = addCatch(save, event.result);
      storeSave(save);
      showProgress();
      scene.splash(game.hook.x);
      scene.cheer(3);
      renderCatch(catchDialog, event.result, news);
      catchDialog.showModal();
      openedAt = performance.now();
      celebrate = news.justCompleted;
      break;
    }
  }
}

// The taps that land a fish must not also close its card
let openedAt = 0;
/** Show the completion screen as soon as the open dialog closes. */
let celebrate = false;
for (const dialog of [catchDialog, complete]) {
  dialog.addEventListener(
    "click",
    (e) => {
      e.stopPropagation();
      if (performance.now() - openedAt > 600) dialog.close();
    },
    { capture: true },
  );
}
for (const dialog of dialogs) {
  dialog.addEventListener("close", () => {
    canvas.focus({ preventScroll: true });
    if (!celebrate) return;
    celebrate = false;
    renderComplete(complete, save);
    complete.showModal();
    openedAt = performance.now();
  });
}
for (const dialog of [compendium, about]) {
  dialog.addEventListener("click", (e) => {
    // Only the area around the page is the dialog itself
    if (e.target === dialog) dialog.close();
  });
}

function resetProgress() {
  save = emptySave();
  storeSave(save);
  game.reset();
  showProgress();
  celebrate = false;
  compendium.close();
}

function cheat() {
  fillCompendium(save);
  storeSave(save);
  game.reset(Object.keys(save.records));
  showProgress();
  celebrate = true;
  renderCompendium(compendium, save, resetProgress, cheat);
  compendium.querySelector(".count")!.prepend("woof! ");
}

byId("open-compendium").addEventListener("click", () => {
  renderCompendium(compendium, save, resetProgress, cheat);
  compendium.showModal();
});

about
  .querySelector("footer button")!
  .addEventListener("click", () => about.close());
byId("open-about").addEventListener("click", () => {
  renderAbout(save);
  about.showModal();
  about.querySelector(".page")!.scrollTop = 0;
});

const seasonButton = byId("season");
function showSeason() {
  const icon = SEASON_ICONS[season].toCanvas();
  icon.setAttribute("aria-hidden", "true");
  seasonButton.replaceChildren(icon);
  seasonButton.setAttribute("aria-label", `Season: ${season}`);
  seasonButton.title = `${season}, tap for ${nextSeason(season)}`;
  document
    .querySelector('meta[name="theme-color"]')!
    .setAttribute("content", LOOKS[season].sky[0]);
}

seasonButton.addEventListener("click", (e) => {
  season = nextSeason(season);
  storeSeason(season);
  scene.setSeason(season);
  showSeason();
  // Hints about the fish on the line matter more
  if (game.phase.name === "idle" || game.phase.name === "waiting") {
    say(season, 1.2);
  }
  // After a click, space should cast again. Keyboard users stay on the button.
  if (e.detail > 0) canvas.focus({ preventScroll: true });
});

canvas.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  aim = null;
  const spot = scene.toArt(e.clientX, e.clientY);
  const calm = game.phase.name === "idle" || game.phase.name === "waiting";
  if (calm && scene.isDog(spot)) {
    scene.cheer(2);
    say("woof!", 1.2);
    return;
  }
  game.tap(scene.toWater(spot));
});

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-6, 0],
  ArrowRight: [6, 0],
  ArrowUp: [0, -6],
  ArrowDown: [0, 6],
};

canvas.addEventListener("keydown", (e) => {
  const move = ARROWS[e.key];
  if (move) {
    e.preventDefault();
    aim ??= { ...game.target };
    const edge = ZONE.width / 2 - 8;
    aim.x = Math.min(edge, Math.max(-edge, aim.x + move[0]));
    aim.depth = Math.min(ZONE.depth - 6, Math.max(12, aim.depth + move[1]));
  } else if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    if (e.repeat) return;
    aim ??= { ...game.target };
    game.tap({ ...aim });
  }
});

window.addEventListener("resize", () => scene.resize());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) storeSave(save);
});

let last = performance.now();
function frame(now: number) {
  // A long gap means that the tab was hidden, which shouldn't count
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!isPaused()) {
    game.tick(dt);
    save.seconds += dt;
    for (const event of game.takeEvents()) handle(event);
    const text = hintText();
    if (hint.textContent !== text) hint.textContent = text;
  }
  scene.draw(game, dt, aim);
  requestAnimationFrame(frame);
}

showProgress();
showSeason();
canvas.focus({ preventScroll: true });
requestAnimationFrame(frame);
