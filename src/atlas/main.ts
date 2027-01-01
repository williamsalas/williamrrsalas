import "./atlas.less";
import { PCFShadowMap, WebGLRenderer } from "three";
import { loadAnalytics } from "../lib/analytics.ts";
import { Soundscape } from "./ambience.ts";
import { Board } from "./board.ts";
import { Controls } from "./controls.ts";
import { EXAMPLE } from "./example.ts";
import { MASCOT_NAMES, portraits } from "./portraits.ts";
import { regionById } from "./regions.ts";
import { MASCOTS, hasSeen, loadSave, markSeen, storeSave } from "./save.ts";
import type { Pick } from "./save.ts";
import { Setup, groupColor } from "./setup.ts";
import { Stage } from "./stage.ts";
import { setWaterClock } from "./world.ts";
import type { Spot } from "./world.ts";
import { BUILT, isBuilt, worldOf } from "./worlds/index.ts";

type View = "setup" | "board" | "world";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>("canvas");
const mist = $("mist");
const label = $("tile-label");
const card = $("card");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const touch = window.matchMedia("(pointer: coarse)");
/** Where atlas.less has the compact controls and the card at the top. */
const small = window.matchMedia("(max-width: 720px), (max-height: 480px)");
/** How far a visitor walks before the note of a world is out of the way. */
const GREETING = 7;

/** What the empty board of a new visitor shows. */
const SHOWCASE: Pick[] = Object.keys(BUILT).map((id) => ({
  id,
  percent: null,
}));

loadAnalytics();
const renderer = makeRenderer();
if (renderer) start(renderer);
else showPlain();

function makeRenderer(): WebGLRenderer | null {
  try {
    return new WebGLRenderer({ canvas, antialias: true });
  } catch {
    return null;
  }
}

function start(renderer: WebGLRenderer) {
  const save = loadSave();
  const shadowSize = touch.matches ? 1024 : 2048;
  const pictures = portraits(renderer);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const board = new Board(shadowSize);
  const stage = new Stage(save.mascot, shadowSize);
  const sound = new Soundscape();
  let view: View = "setup";
  /** The example is only looked at. It never replaces what was saved. */
  let example = false;
  let here: string | null = null;
  let spot: Spot | null = null;
  /** Whether the card still shows the note from arriving. */
  let greeting = false;
  let selected: string | null = null;
  let sharpness = Math.min(window.devicePixelRatio, 2);
  let travelling = false;

  const shownPicks = () => (example ? EXAMPLE : save.picks);
  const order = () => board.cells.flatMap(({ id }) => id ?? []);

  // Views

  function show(next: View) {
    view = next;
    document.body.dataset.view = next;
    highlight(null);
    controls.release();
    resize();
  }

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(sharpness);
    renderer.setSize(width, height, false);
    stage.camera.aspect = width / height;
    // A phone held upright needs a wider view to see enough of the world
    stage.camera.fov = width < height ? 62 : 50;
    stage.camera.updateProjectionMatrix();
    const panel = $("setup").getBoundingClientRect();
    const beside = view === "setup" && panel.width < width * 0.7;
    board.resize({
      width,
      height,
      left: beside ? panel.right : 0,
      top: view === "board" ? 64 : 0,
      bottom: view === "board" ? $("tiles").offsetHeight + 12 : 0,
    });
    board.changed = true;
  }

  function openSetup() {
    example = false;
    const picks = save.picks.length > 0 ? save.picks : SHOWCASE;
    board.setPicks(picks, false);
    board.land();
    show("setup");
  }

  function openBoard(from: string | null = null) {
    board.land();
    $("board-title").textContent = example ? "William’s board" : "Your board";
    $("edit").textContent = example ? "Make your own" : "Edit regions";
    board.setPicks(shownPicks(), false);
    showTiles();
    show("board");
    if (from && !calm.matches) board.flyFrom(from);
  }

  function showTiles() {
    const percents = new Map(shownPicks().map((p) => [p.id, p.percent]));
    $("tiles").replaceChildren(
      ...order().map((id) => {
        const region = regionById(id)!;
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.id = id;
        button.style.setProperty("--group", groupColor(region));
        button.append(region.name);
        const percent = percents.get(id);
        if (percent) {
          const amount = document.createElement("b");
          amount.textContent = `${percent}%`;
          button.append(amount);
        }
        const { seen, all } = seenIn(id);
        if (all > 0) button.append(pips(seen, all), readOut(seen, all));
        button.addEventListener("click", () => void enter(id));
        button.addEventListener("pointerenter", () => highlight(id));
        button.addEventListener("pointerleave", () => highlight(null));
        button.addEventListener("focus", () => highlight(id));
        button.addEventListener("blur", () => highlight(null));
        return button;
      }),
    );
  }

  function highlight(id: string | null) {
    selected = id;
    board.highlight(id);
    for (const button of $("tiles").children) {
      const on = (button as HTMLElement).dataset.id === id;
      button.classList.toggle("on", on);
    }
    label.hidden = id === null;
    if (!id) return;
    label.textContent = regionById(id)?.name ?? "";
    const { seen, all } = seenIn(id);
    if (all === 0) return;
    const line = document.createElement("small");
    line.append(pips(seen, all), `${seen} of ${all} seen`);
    label.append(line);
  }

  // Which spots the visitor has seen

  const spotsOf = (id: string) => BUILT[id]?.spots ?? [];

  function seenIn(id: string) {
    const spots = spotsOf(id);
    const seen = spots.filter(({ title }) => hasSeen(save, id, title));
    return { seen: seen.length, all: spots.length };
  }

  /** A small diamond for each spot, solid once it has been seen. */
  function pips(seen: number, all: number) {
    const row = document.createElement("span");
    row.className = "pips";
    row.ariaHidden = "true";
    for (let i = 0; i < all; i++) {
      const pip = document.createElement("span");
      pip.className = i < seen ? "pip full" : "pip";
      row.append(pip);
    }
    return row;
  }

  function readOut(seen: number, all: number) {
    const words = document.createElement("span");
    words.className = "read-out";
    words.textContent = ` ${seen} of ${all} spots seen`;
    return words;
  }

  function showSeen() {
    const { seen, all } = seenIn(here!);
    const button = $("seen");
    button.hidden = all === 0;
    $("seen-count").textContent = `${seen}/${all}`;
    button.setAttribute("aria-label", `${seen} of ${all} spots seen`);
    button.querySelector(".pip")!.classList.toggle("full", seen === all);
  }

  /** The spots of this world in the card. The ones seen can be read again. */
  function listSpots() {
    const id = here!;
    const { seen, all } = seenIn(id);
    showCard({
      tag: "",
      title:
        seen === all
          ? `You have seen all ${all} spots here`
          : `${seen} of ${all} spots seen here`,
      text: "",
    });
    $("card-spots").replaceChildren(
      ...spotsOf(id).map((spot) => {
        const row = document.createElement("li");
        const known = hasSeen(save, id, spot.title);
        const pip = document.createElement("span");
        pip.className = known ? "pip full" : "pip";
        if (known) {
          const button = document.createElement("button");
          button.type = "button";
          button.append(pip, spot.title);
          button.addEventListener("click", () => showSpot(spot));
          row.append(button);
        } else {
          const note = document.createElement("small");
          note.textContent = "not seen yet";
          row.append(pip, spot.title, note);
        }
        return row;
      }),
    );
    $("card-spots").hidden = false;
    $("seen").setAttribute("aria-expanded", "true");
  }

  function showSpot({ title, text, source }: Spot) {
    showCard({ tag: "", title, text, source });
  }

  /** Puts the label above its tile, but never past the edge of the screen. */
  function placeLabel(x: number, y: number) {
    const edge = 8;
    const half = label.offsetWidth / 2 + edge;
    const left = Math.min(window.innerWidth - half, Math.max(half, x));
    const bottom = Math.min(
      window.innerHeight - $("tiles").offsetHeight,
      Math.max(label.offsetHeight + edge, y),
    );
    label.style.translate = `${left}px ${bottom}px`;
  }

  // Travelling

  const wait = (ms: number) =>
    new Promise<void>((done) => window.setTimeout(done, ms));

  async function fog(on: boolean, ms: number) {
    mist.style.transitionDuration = `${ms}ms`;
    mist.classList.toggle("on", on);
    await wait(ms);
  }

  /** Hides the change from one view to another behind some mist. */
  async function travel(change: () => void, before = 0) {
    if (travelling) return;
    travelling = true;
    try {
      await wait(calm.matches ? 0 : before);
      await fog(true, calm.matches ? 150 : 320);
      change();
      // One frame behind the mist, because the first one takes longest
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    } finally {
      travelling = false;
      void fog(false, calm.matches ? 150 : 600);
    }
  }

  async function enter(id: string) {
    if (travelling) return;
    const flies = view === "board" && !calm.matches;
    if (flies) {
      highlight(null);
      board.flyTo(id);
    }
    await travel(() => arrive(id, flies), flies ? 480 : 0);
  }

  function arrive(id: string, flown: boolean) {
    const region = regionById(id)!;
    const world = worldOf(region);
    here = id;
    spot = null;
    stage.load(world, id, flown, (title) => hasSeen(save, id, title));
    showSeen();
    sound.play(world.sounds);
    $("world-name").textContent = region.name;
    const alone = order().length < 2;
    $<HTMLButtonElement>("previous").disabled = alone;
    $<HTMLButtonElement>("next").disabled = alone;
    showCard({
      tag: isBuilt(id) ? world.place : "Not built yet",
      title: region.name,
      text: world.note,
      source: world.sources[0],
    });
    greeting = true;
    show("world");
    canvas.focus({ preventScroll: true });
  }

  function turnPage(by: number) {
    const ids = order();
    const at = ids.indexOf(here ?? "");
    if (at === -1 || ids.length < 2) return;
    void enter(ids[(at + by + ids.length) % ids.length]);
  }

  function leaveWorld() {
    void travel(() => {
      stage.leave();
      sound.play([]);
      openBoard(here);
      here = null;
    });
  }

  function showCard(
    content: {
      tag: string;
      title: string;
      text: string;
      source?: string;
    } | null,
  ) {
    card.hidden = content === null;
    greeting = false;
    $("card-spots").hidden = true;
    $("seen").setAttribute("aria-expanded", "false");
    if (!content) return;
    $("card-tag").textContent = content.tag;
    $("card-title").textContent = content.title;
    $("card-text").textContent = content.text;
    const source = $<HTMLAnchorElement>("card-source");
    source.hidden = !content.source;
    if (content.source) {
      source.href = content.source;
      source.textContent = content.source.includes("wikipedia.org")
        ? "Read more on Wikipedia"
        : "Source";
    }
  }

  // Input

  const controls = new Controls(canvas, $("stick"), $("jump"), {
    steers: () => view === "world",
    look(dx, dy) {
      if (view === "world") stage.look(dx * 0.0055, dy * 0.004);
      else board.movePan(dx, dy);
    },
    zoom(factor) {
      if (view === "world") stage.zoom(1 / factor);
      else board.zoom(factor);
    },
    hover(x, y) {
      if (view !== "board" || travelling) return;
      const id = tileUnder(x, y);
      if (id !== selected) highlight(id);
      canvas.style.cursor = id ? "pointer" : "";
    },
    tap(x, y, byTouch) {
      if (view !== "board") return;
      // With a mouse, a click opens the world that the label names, also when
      // the tile rose and moved out from under it
      const id = tileUnder(x, y) ?? (byTouch ? null : selected);
      // There is no hovering on a phone, so the first tap shows the name
      if (id && byTouch && id !== selected) {
        highlight(id);
        $("tiles")
          .querySelector(".on")
          ?.scrollIntoView({ inline: "center", block: "nearest" });
      } else if (id) void enter(id);
      else highlight(null);
    },
  });

  function tileUnder(x: number, y: number): string | null {
    return board.tileAt(
      (x / window.innerWidth) * 2 - 1,
      1 - (y / window.innerHeight) * 2,
    );
  }

  new Setup(
    {
      chosen: $("chosen"),
      search: $<HTMLInputElement>("search"),
      results: $("results"),
      open: $<HTMLButtonElement>("open-board"),
    },
    save.picks,
    (picks) => {
      save.picks = picks;
      storeSave(save);
      board.setPicks(picks.length > 0 ? picks : SHOWCASE, false);
    },
  );

  function showMascot() {
    stage.setMascot(save.mascot);
    for (const input of document.querySelectorAll<HTMLInputElement>(
      "#mascots input",
    )) {
      input.checked = input.value === save.mascot;
    }
    const button = $("mascot");
    const picture = new Image(36, 36);
    picture.src = pictures[save.mascot];
    picture.alt = "";
    button.replaceChildren(picture);
    button.setAttribute(
      "aria-label",
      `You are the ${MASCOT_NAMES[save.mascot].toLowerCase()}. Change mascot`,
    );
  }

  $("mascots").append(
    ...MASCOTS.map((id) => {
      const choice = document.createElement("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "mascot";
      input.value = id;
      input.addEventListener("change", () => {
        save.mascot = id;
        storeSave(save);
        showMascot();
      });
      const picture = new Image(84, 84);
      picture.src = pictures[id];
      picture.alt = "";
      choice.append(input, picture, MASCOT_NAMES[id]);
      return choice;
    }),
  );
  showMascot();

  function showSound() {
    $("sound-word").textContent = save.sound ? "Sound on" : "Sound off";
    $("sound").setAttribute("aria-pressed", String(save.sound));
  }
  showSound();

  $("open-board").addEventListener("click", () => {
    example = false;
    openBoard();
  });
  $("example").addEventListener("click", () => {
    example = true;
    openBoard();
  });
  $("edit").addEventListener("click", openSetup);
  $("to-board").addEventListener("click", leaveWorld);
  $("previous").addEventListener("click", () => turnPage(-1));
  $("next").addEventListener("click", () => turnPage(1));
  $("card-close").addEventListener("click", () => {
    showCard(null);
    canvas.focus({ preventScroll: true });
  });
  $("seen").addEventListener("click", () => {
    if ($("card-spots").hidden) listSpots();
    else showCard(null);
  });
  $("sound").addEventListener("click", () => {
    save.sound = !save.sound;
    storeSave(save);
    sound.setOn(save.sound);
    showSound();
  });
  $("mascot").addEventListener("click", () => {
    const at = MASCOTS.indexOf(save.mascot);
    save.mascot = MASCOTS[(at + 1) % MASCOTS.length];
    storeSave(save);
    showMascot();
  });
  window.addEventListener("keydown", (event) => {
    if (view !== "world" || event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Escape") leaveWorld();
    if (event.key === "q" || event.key === "[") turnPage(-1);
    if (event.key === "e" || event.key === "]") turnPage(1);
  });
  // A saved "on" still has to wait for the first tap or key
  const wake = () => {
    if (save.sound) sound.setOn(true);
    sound.wake();
  };
  window.addEventListener("pointerdown", wake);
  window.addEventListener("keydown", wake);
  document.addEventListener("visibilitychange", () =>
    sound.setHidden(document.hidden),
  );
  window.addEventListener("resize", resize);

  // The loop

  let last = performance.now();
  let slow = 0;
  function frame(now: number) {
    requestAnimationFrame(frame);
    const real = (now - last) / 1000;
    last = now;
    const step = Math.min(0.05, real);
    const seconds = now / 1000;
    setWaterClock(calm.matches ? 0 : seconds);
    if (view === "world") {
      const near = stage.update(seconds, step, controls.read());
      if (near && near !== spot) {
        showSpot(near);
        if (markSeen(save, here!, near.title)) {
          storeSave(save);
          showSeen();
          if (!calm.matches) {
            $("seen").animate({ scale: [1, 1.25, 1] }, { duration: 450 });
          }
        }
      } else if (!near && spot) showCard(null);
      else if (greeting && small.matches && stage.strayed > GREETING) {
        // On a small screen the card covers the view
        showCard(null);
      }
      spot = near;
      renderer.shadowMap.autoUpdate = true;
      renderer.render(stage.scene, stage.camera);
    } else {
      board.update(step);
      const at = selected ? board.labelSpot(selected) : null;
      if (at) placeLabel(at.x, at.y);
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = board.changed;
      board.changed = false;
      renderer.render(board.scene, board.camera);
    }
    // Draws fewer pixels on a device that can't keep up. Single slow frames,
    // such as the first one of a world, don't count.
    const busy = travelling || board.isBuilding || real > 0.25;
    slow = busy ? 0 : Math.max(0, slow + (real > 0.024 ? 1 : -0.5));
    if (slow > 45 && sharpness > 1) {
      sharpness = Math.max(1, sharpness - 0.5);
      slow = 0;
      resize();
    }
  }

  // For looking around in development. Vite leaves it out of the build.
  if (import.meta.env.DEV) Object.assign(window, { atlas: { stage, enter } });

  if (save.picks.length > 0) openBoard();
  else openSetup();
  requestAnimationFrame(frame);
}

/** Every finished world as text, for a browser without WebGL. */
function showPlain() {
  document.body.dataset.view = "plain";
  $("plain").hidden = false;
  const add = (parent: HTMLElement, tag: string, text: string) => {
    const made = document.createElement(tag);
    made.textContent = text;
    parent.append(made);
  };
  const saved = loadSave().picks.map(({ id }) => id);
  const ids = [...new Set([...saved, ...Object.keys(BUILT)])];
  for (const id of ids) {
    const region = regionById(id)!;
    const world = worldOf(region);
    const section = document.createElement("section");
    add(section, "h2", region.name);
    add(section, "p", isBuilt(id) ? world.note : "Not built yet.");
    for (const { title, text } of world.spots) {
      add(section, "h3", title);
      add(section, "p", text);
    }
    $("plain-list").append(section);
  }
}
