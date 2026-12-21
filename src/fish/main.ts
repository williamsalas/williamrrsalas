import "./fish.less";
import { renderCatch, renderCompendium, renderComplete } from "./dialogs.ts";
import { Game, ZONE } from "./game.ts";
import type { GameEvent, Point } from "./game.ts";
import { landing, parade } from "./moments.ts";
import type { Moment } from "./moments.ts";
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
const dialogs = [catchDialog, compendium, complete];

let save = loadSave();
const game = new Game(Object.keys(save.records));
let season = loadSeason();
const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const scene = new Scene(canvas, still, season);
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

/** The moment that is playing, and what comes after it. */
let moment: Moment | null = null;
let afterMoment = () => {};
/** The latest landing. The fisherman holds the fish until its card closes. */
let landed: Moment | null = null;

function play(next: Moment, after: () => void) {
  if (still) {
    after();
    return;
  }
  moment = next;
  afterMoment = after;
}

function endMoment() {
  moment = null;
  afterMoment();
}

/** Whether a tap was for the moment. The first ones were still for the fish. */
function skipMoment(): boolean {
  if (!moment) return false;
  if (moment.time > 0.45) endMoment();
  return true;
}

function open(dialog: HTMLDialogElement) {
  dialog.showModal();
  openedAt = performance.now();
}

function showProgress() {
  byId("progress").textContent = `${caughtCount(save)}/${SPECIES.length}`;
}

function hintText(): string {
  if (moment) return "";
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
      scene.sigh();
      say(ESCAPED[event.reason]);
      break;
    case "caught": {
      const news = addCatch(save, event.result);
      storeSave(save);
      showProgress();
      scene.splash(game.hook.x);
      scene.cheer(3);
      celebrate = news.justCompleted;
      const { species } = event.result;
      landed = landing(species, game.hook.x, news.isNew);
      play(landed, () => {
        renderCatch(catchDialog, event.result, news);
        open(catchDialog);
      });
      break;
    }
  }
}

// The taps that land a fish must not also close its card
let openedAt = 0;
/** Start the parade as soon as the open dialog closes. */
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
    if (!celebrate || moment) return;
    celebrate = false;
    play(parade(), () => {
      renderComplete(complete, save);
      open(complete);
    });
  });
}
compendium.addEventListener("click", (e) => {
  // Only the area around the page is the dialog itself
  if (e.target === compendium) compendium.close();
});

function resetProgress() {
  save = emptySave();
  storeSave(save);
  game.reset();
  showProgress();
  celebrate = false;
  moment = null;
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
  if (skipMoment()) return;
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
    if (e.repeat || skipMoment()) return;
    aim ??= { ...game.target };
    game.tap({ ...aim });
  }
});

// Not only when the window changes: Safari can run this before the styles have
// loaded, and the lake would keep the canvas's first size and look squished
new ResizeObserver(() => scene.resize()).observe(canvas);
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
    if (!moment) save.seconds += dt;
    else if ((moment.time += dt) >= moment.length) endMoment();
    for (const event of game.takeEvents()) handle(event);
    const text = hintText();
    if (hint.textContent !== text) hint.textContent = text;
  }
  scene.draw(game, dt, {
    aim,
    caught: new Set(Object.keys(save.records)),
    moment: moment ?? (catchDialog.open && !still ? landed : null),
  });
  requestAnimationFrame(frame);
}

showProgress();
showSeason();
canvas.focus({ preventScroll: true });
requestAnimationFrame(frame);
