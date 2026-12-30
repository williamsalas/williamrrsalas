import "./fish.less";
import { loadAnalytics } from "../lib/analytics.ts";
import { chancesFor, showsShinyBoat } from "./achievements.ts";
import { AquariumView, SEA_COLOR } from "./aquarium-view.ts";
import {
  BAIT_CATCHES,
  baitLabel,
  baitProblem,
  earnBait,
  isBaitReady,
  throwBait,
} from "./bait.ts";
import { CalloutView, calloutFor, calloutSpot } from "./callout.ts";
import { wavingCrew } from "./crew.ts";
import {
  renderCatch,
  renderCompendium,
  renderComplete,
  renderVariantComplete,
} from "./dialogs.ts";
import type { Beat } from "./fights.ts";
import { Game, ZONE } from "./game.ts";
import type { GameEvent, Point } from "./game.ts";
import { settleText, showScrambled } from "./glitch.ts";
import { LEAP_SECONDS, landing, parade } from "./moments.ts";
import type { Moment } from "./moments.ts";
import {
  addCatch,
  caughtCount,
  emptySave,
  fillNext,
  loadSave,
  storeSave,
  totalCatches,
} from "./save.ts";
import { Scene, toArt } from "./scene.ts";
import { LOOKS, loadSeason, nextSeason, storeSeason } from "./seasons.ts";
import {
  bark,
  beatSound,
  bite,
  cast,
  fanfare,
  jingle,
  ripple,
  slipped,
  snap,
  splash,
  strain,
  tapSound,
} from "./sounds.ts";
import { Speaker, loadSound, storeSound } from "./speaker.ts";
import { BONUS_SPECIES, SPECIES } from "./species.ts";
import type { Variant } from "./species.ts";
import {
  BAIT_ICON,
  FACE_ICON,
  LINK_ICONS,
  SEASON_ICONS,
  SOUND_ICONS,
} from "./sprites.ts";
import type { Sprite } from "./sprites.ts";
import { capitalize } from "./text.ts";
import { titleSprite } from "./title.ts";

function byId<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const canvas = byId<HTMLCanvasElement>("scene");
const title = titleSprite().toCanvas();
const hint = byId("hint");
const callout = new CalloutView(byId("callout"));
const catchDialog = byId<HTMLDialogElement>("catch");
const compendium = byId<HTMLDialogElement>("compendium");
const complete = byId<HTMLDialogElement>("complete");
const hi = byId<HTMLDialogElement>("hi");
const aquariumDialog = byId<HTMLDialogElement>("aquarium");
const dialogs = [catchDialog, compendium, complete, hi, aquariumDialog];

let save = loadSave();
let season = loadSeason();
const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const scene = new Scene(canvas, still, season);
const game = new Game(
  save.records,
  Math.random,
  chancesFor(save),
  scene.view.zone,
);
const speaker = new Speaker(loadSound());
const aquarium = new AquariumView(aquariumDialog, speaker, still, () =>
  storeSave(save),
);
/** Only set once someone plays with the keyboard. */
let aim: Point | null = null;
/** A short message that replaces the hint, and when it goes away. */
let notice = { text: "", until: 0 };

const ESCAPED: Record<
  Extract<GameEvent, { type: "escaped" }>["reason"],
  string
> = {
  missed: "Too slow, it got away",
  snapped: "The line snapped!",
  slack: "It slipped off the hook",
};

/** What the fish on the line wants. */
const BEAT_HINTS: Record<Beat, string> = {
  calm: "Tap to reel it in",
  pull: "It's pulling, wait!",
  flush: "It's turning red...",
  ask: "Count the bubbles...",
  answer: "Tap once for each bubble",
  check: "Now wait, it's checking",
  guard: "Wait for the flash...",
  flash: "Tap now!",
  dive: "It's diving, wait!",
  leap: "It's in the air, reel!",
  heavy: "Tap fast, that sack is heavy",
  chase: "It wants its coin back, wait!",
  burn: "It's burning, wait!",
  sputter: "It's sputtering, reel!",
  dart: "It's darting, wait!",
  fake: "It looks calm...",
  rush: "It's coming for the boat!",
  climb: "Tap to make the collie bark!",
};

/** Other mistakes only get the plain warning. */
const MISTAKES: Partial<Record<Beat, string>> = {
  check: "Too many, it asks again",
  guard: "Too early!",
  flash: "Too slow!",
  fake: "It was only pretending!",
  climb: "It reached the boat!",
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

/** In the lake and on the hi card, after it may have been painted. */
function showBoat() {
  scene.shinyBoat = showsShinyBoat(save);
  byId("crew").replaceChildren(wavingCrew(scene.shinyBoat));
}

function changeBoat() {
  storeSave(save);
  showBoat();
}

function renderBook() {
  renderCompendium(
    compendium,
    save,
    resetProgress,
    cheat,
    visitAquarium,
    changeBoat,
  );
}

function showProgress() {
  byId("progress").textContent = `${caughtCount(save)}/${SPECIES.length}`;
}

const baitButton = byId("bait");
const baitText = document.createElement("span");
/**
 * Gray until there is bait, and filling up with each catch. It turns bright
 * gold only while a tap would throw the bait.
 */
function showBait() {
  // One thing at a time: it comes with the first catch
  baitButton.hidden = totalCatches(save) === 0;
  const text = baitLabel(save);
  if (baitText.textContent !== text) {
    const empty = !isBaitReady(save);
    baitText.textContent = text;
    // Only the gray worm says what the catches are for
    baitButton.title = empty ? `${text} for bait` : text;
    baitButton.setAttribute("aria-label", baitButton.title);
    baitButton.classList.toggle("empty", empty);
    const filled = (save.bait / BAIT_CATCHES) * 100;
    baitButton.style.setProperty("--filled", `${filled}%`);
  }
  baitButton.classList.toggle("ready", !baitProblem(save, game));
}

/** Whether the fish that breaks the game's text is at the hook. */
function isBroken(): boolean {
  return "fish" in game.phase && game.phase.fish.species === BONUS_SPECIES;
}

function showHint() {
  const text = hintText();
  if (text && isBroken()) {
    showScrambled(hint, text, still ? 1 : Math.floor(performance.now() / 110));
  } else if (hint.textContent !== text) {
    hint.textContent = text;
  }
}

/** How much larger the buttons, cards and texts are, set by the styles. */
let zoom = 1;

/** Between the hint and what is above or below it. */
const HINT_GAP = 8;
const HINT_HEIGHT = 32;

/**
 * Puts the hint right on top of the reel's meter, where everyone looks during
 * a fight. On wide screens the title is there until the first cast.
 */
function placeHint() {
  let bottom = scene.meterTop - HINT_GAP * zoom;
  if (!title.classList.contains("gone")) {
    const below = title.getBoundingClientRect().bottom + HINT_GAP * zoom;
    bottom = Math.max(bottom, below + HINT_HEIGHT * zoom);
  }
  hint.style.setProperty("--bottom", `${Math.round(bottom / zoom)}px`);
}

/** The first catches also explain the basics. */
function isLearning(): boolean {
  return totalCatches(save) < 3;
}

/** The first bait is ready, so it needs an explanation. */
function isFirstBait(): boolean {
  return totalCatches(save) === BAIT_CATCHES && !baitProblem(save, game);
}

function showCallout(dt: number) {
  const { phase, hook } = game;
  const spot = calloutSpot(phase, hook);
  const below = spot.depth > 0;
  const { x, y } = scene.toPage(spot);
  const tip = { x: x / zoom, y: y / zoom };
  callout.show(
    calloutFor(phase, isLearning()),
    tip,
    below,
    window.innerWidth / zoom,
    dt,
  );
}

function hintText(): string {
  if (moment) return "";
  const { phase } = game;
  const fight = phase.name === "reeling" ? phase.fight : null;
  // A cue that is about to pass can't wait for a message
  if (fight?.step.tap === "answer") return BEAT_HINTS[fight.beat];
  if (performance.now() < notice.until) return notice.text;
  // Each fight belongs to one species, so its hints are always worth repeating
  if (fight && fight.beat !== "calm") return BEAT_HINTS[fight.beat];
  if (isFirstBait()) return "Throw your bait to lure a golden or shiny fish";
  if (!isLearning() && !isBroken()) return "";
  switch (phase.name) {
    case "idle":
      return "Tap the water to cast near a fish";
    case "waiting":
    case "approaching":
      return "Wait for a bite...";
    case "bite":
      return "Tap now!";
    case "reeling":
      return BEAT_HINTS.calm;
    default:
      return "";
  }
}

function handle(event: GameEvent) {
  const fight = game.phase.name === "reeling" ? game.phase.fight : null;
  switch (event.type) {
    case "cast":
      title.classList.add("gone");
      placeHint();
      speaker.play(cast);
      break;
    case "splash":
      scene.splash(game.hook.x);
      speaker.play(splash(0.2));
      break;
    case "bite":
      speaker.play(bite);
      break;
    case "hooked":
      notice.until = 0;
      break;
    case "beat":
      speaker.playBeat(fight && beatSound(fight, isBroken()));
      break;
    case "worked":
      scene.react(event.beat, game);
      speaker.play(tapSound(event.beat, fight));
      break;
    case "strain":
      say(MISTAKES[event.beat] ?? "Easy, the line is straining!", 0.9);
      speaker.play(strain);
      break;
    case "escaped":
      scene.splash(game.hook.x);
      scene.sigh();
      say(ESCAPED[event.reason]);
      speaker.playBeat(null);
      speaker.play(event.reason === "snapped" ? snap : slipped);
      break;
    case "caught": {
      const news = addCatch(save, event.result);
      earnBait(save);
      storeSave(save);
      game.chances = chancesFor(save);
      showProgress();
      scene.splash(game.hook.x);
      scene.cheer(3);
      const { species, variant } = event.result;
      // One catch can finish both. The normal parade is the finale.
      parades = [];
      if (news.justCompletedVariant) parades.push(variant);
      if (news.justCompleted) parades.push(undefined);
      const special = news.isNew || news.isRecord || !!variant;
      speaker.playBeat(null);
      speaker.play(splash(1));
      speaker.play(jingle(species.rarity, special), still ? 0 : LEAP_SECONDS);
      landed = landing(event.result, game.hook.x, news.isNew);
      play(landed, () => {
        renderCatch(catchDialog, event.result, news);
        open(catchDialog);
        if (species === BONUS_SPECIES && !still) {
          for (const text of catchDialog.querySelectorAll<HTMLElement>(
            "h2, .weight",
          )) {
            settleText(text, text.textContent);
          }
        }
      });
      break;
    }
  }
}

// The taps that land a fish must not also close its card
let openedAt = 0;
/**
 * Each starts as soon as the open dialog closes, and ends with a card of its
 * own. The normal parade has no variant.
 */
let parades: (Variant | undefined)[] = [];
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
    // The compendium closes when the visitor goes on to the aquarium
    if (isPaused()) return;
    showThemeColor(LOOKS[season].sky[0]);
    canvas.focus({ preventScroll: true });
    if (parades.length === 0 || moment) return;
    const variant = parades.shift();
    speaker.play(fanfare);
    // The parade of shiny fish meets the freshly painted boat
    showBoat();
    play(parade(variant, game.edge), () => {
      if (variant) renderVariantComplete(complete, save, variant);
      else renderComplete(complete, save);
      open(complete);
    });
  });
}
for (const dialog of [compendium, hi]) {
  dialog.addEventListener("click", (e) => {
    // Only the area around the page is the dialog itself
    if (e.target === dialog) dialog.close();
  });
}

function resetProgress() {
  save = emptySave();
  storeSave(save);
  game.reset();
  showBoat();
  showProgress();
  parades = [];
  moment = null;
  compendium.close();
}

function cheat() {
  const variant = fillNext(save);
  storeSave(save);
  game.reset(save.records, chancesFor(save));
  showProgress();
  parades = [variant];
  renderBook();
  compendium
    .querySelector(".count")!
    .prepend(variant ? `${capitalize(variant)} woof! ` : "Woof! ");
}

function visitAquarium() {
  compendium.close();
  aquarium.open(save);
  showThemeColor(SEA_COLOR);
}

byId("open-compendium").addEventListener("click", () => {
  // The fight pauses, so the fish should be quiet too
  speaker.playBeat(null);
  renderBook();
  compendium.showModal();
});

byId("open-hi").addEventListener("click", () => {
  speaker.playBeat(null);
  hi.showModal();
});

function showThemeColor(color: string) {
  document
    .querySelector('meta[name="theme-color"]')!
    .setAttribute("content", color);
}

/** The text next to it, or the button's label, already says what it means. */
function iconCanvas(sprite: Sprite) {
  const icon = sprite.toCanvas();
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

const seasonButton = byId("season");
function showSeason() {
  seasonButton.replaceChildren(iconCanvas(SEASON_ICONS[season]));
  seasonButton.setAttribute("aria-label", `Season: ${season}`);
  seasonButton.title = `${capitalize(season)}, tap for ${nextSeason(season)}`;
  showThemeColor(LOOKS[season].sky[0]);
}

seasonButton.addEventListener("click", (e) => {
  season = nextSeason(season);
  storeSeason(season);
  scene.setSeason(season);
  showSeason();
  // Hints about the fish on the line matter more
  if (game.phase.name === "idle" || game.phase.name === "waiting") {
    say(capitalize(season), 1.2);
  }
  // After a click, space should cast again. Keyboard users stay on the button.
  if (e.detail > 0) canvas.focus({ preventScroll: true });
});

baitButton.addEventListener("click", (e) => {
  if (skipMoment()) return;
  const { name } = game.phase;
  if (throwBait(save, game)) {
    storeSave(save);
    scene.throwBait();
    speaker.play(bark);
    speaker.play(splash(0.4), 0.5);
    say("Something special is coming!");
    canvas.focus({ preventScroll: true });
    return;
  }
  // Hints about the fish on the line matter more
  if (name === "idle" || name === "waiting") {
    say(baitProblem(save, game) ?? "");
  }
  if (e.detail > 0) canvas.focus({ preventScroll: true });
});

/** One over the lake, and one in the aquarium. */
const soundButtons = document.querySelectorAll<HTMLElement>("button.sound");
function showSound() {
  for (const button of soundButtons) {
    button.replaceChildren(iconCanvas(SOUND_ICONS[speaker.on ? "on" : "off"]));
    button.setAttribute("aria-label", "Sound");
    button.setAttribute("aria-pressed", String(speaker.on));
    button.title = speaker.on ? "Turn sound off" : "Turn sound on";
  }
}

for (const button of soundButtons) {
  button.addEventListener("click", (e) => {
    const inAquarium = aquariumDialog.open;
    if (speaker.on) speaker.turnOff();
    else speaker.turnOn(inAquarium ? ripple : bark);
    storeSound(speaker.on);
    showSound();
    if (e.detail === 0) return;
    if (inAquarium) aquarium.focus();
    else canvas.focus({ preventScroll: true });
  });
}
// Someone who left the sound on still has to tap or press something first
for (const type of ["pointerup", "keydown"]) {
  window.addEventListener(type, () => void speaker.wake());
}

canvas.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  if (skipMoment()) return;
  aim = null;
  const spot = toArt(canvas, e.clientX, e.clientY);
  const calm = game.phase.name === "idle" || game.phase.name === "waiting";
  if (calm && scene.isDog(spot)) {
    scene.cheer(2);
    speaker.play(bark);
    say("Woof!", 1.2);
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
    aim.x = game.withinReach(aim.x + move[0]);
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
new ResizeObserver(() => {
  scene.resize();
  game.resize(scene.view.zone);
  if (aim) aim.x = game.withinReach(aim.x);
  const styles = getComputedStyle(document.documentElement);
  zoom = Number(styles.getPropertyValue("--zoom")) || 1;
  // As large as the lake's own pixels
  title.style.width = `${(title.width * canvas.clientWidth) / canvas.width}px`;
  placeHint();
}).observe(canvas);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    storeSave(save);
    speaker.sleep();
  } else void speaker.wake();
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
    showHint();
    showBait();
    showCallout(dt);
  }
  if (aquariumDialog.open) aquarium.frame(dt);
  else {
    scene.draw(game, dt, {
      aim,
      records: save.records,
      moment: moment ?? (catchDialog.open && !still ? landed : null),
    });
  }
  requestAnimationFrame(frame);
}

title.setAttribute("aria-hidden", "true");
byId("title").append(title);
showBoat();
byId("open-hi").prepend(iconCanvas(FACE_ICON));
for (const link of hi.querySelectorAll<HTMLElement>("[data-icon]")) {
  link.prepend(
    iconCanvas(LINK_ICONS[link.dataset.icon as keyof typeof LINK_ICONS]),
  );
}
baitButton.append(iconCanvas(BAIT_ICON), baitText);
showProgress();
showSeason();
showSound();
canvas.focus({ preventScroll: true });
requestAnimationFrame(frame);
// Last, so that counting visits never slows the game down
window.addEventListener("load", () => setTimeout(() => loadAnalytics(), 2000));
