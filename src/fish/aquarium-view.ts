import { updateAchievements } from "./achievements.ts";
import { hasEveryGolden, showsTreasure } from "./aquarium.ts";
import { renderChooser } from "./dialogs.ts";
import { clamp } from "./pixels.ts";
import type { Save } from "./save.ts";
import { toArt } from "./scene.ts";
import { fanfare, reactionSound, ripple, splash } from "./sounds.ts";
import type { Speaker } from "./speaker.ts";
import { TREASURE_ICONS } from "./sprites.ts";
import { TankScene } from "./tank-scene.ts";
import { Tank } from "./tank.ts";
import type { Room, Spot } from "./tank.ts";

/** For the browser's own bars. */
export const SEA_COLOR = "#b9f1ff";

/** The buttons get out of the way after this long without a touch. */
const IDLE_MS = 4000;
/** How long the message about the achievement stays without the list. */
const NEWS_MS = 7000;
/** The tap that brings the buttons back must not also press one. */
const WAKE_TAP_MS = 400;

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-6, 0],
  ArrowRight: [6, 0],
  ArrowUp: [0, -6],
  ArrowDown: [0, 6],
};

/** The aquarium on the screen: the fish, the buttons and the list to choose from. */
export class AquariumView {
  private dialog: HTMLDialogElement;
  private canvas: HTMLCanvasElement;
  private chooser: HTMLElement;
  private hint: HTMLElement;
  private treasureButton: HTMLElement;
  private speaker: Speaker;
  private store: () => void;
  private tank: Tank;
  private scene: TankScene;
  private save: Save | null = null;
  /** Only set once someone uses the keyboard. */
  private aim: Spot | null = null;
  private lastActive = 0;
  private wokeByTouch = 0;
  /** Something to tell the visitor, or nothing. */
  private news = "";
  private newsTimer = 0;

  /** `store` runs after the visitor changed what is in here. */
  constructor(
    dialog: HTMLDialogElement,
    speaker: Speaker,
    still: boolean,
    store: () => void,
  ) {
    const find = <T extends HTMLElement>(selector: string) =>
      dialog.querySelector<T>(selector)!;
    this.dialog = dialog;
    this.canvas = find("canvas");
    this.chooser = find("#chooser");
    this.hint = find("#aquarium-hint");
    this.treasureButton = find("#treasure");
    this.speaker = speaker;
    this.store = store;
    this.tank = new Tank(still);
    this.scene = new TankScene(this.canvas, still);

    find("#leave-aquarium").addEventListener("click", () => dialog.close());
    find("#choose-fish").addEventListener("click", () => this.openChooser());
    this.treasureButton.addEventListener("click", (e) => {
      if (!this.save) return;
      this.save.treasure = !this.save.treasure;
      store();
      this.showTreasure();
      // After a click, space should tap the water. Keyboard users stay here.
      if (e.detail > 0) this.focus();
    });
    // Escape closes one thing at a time
    dialog.addEventListener("cancel", (e) => {
      if (this.chooser.hidden) return;
      e.preventDefault();
      this.closeChooser();
    });
    dialog.addEventListener("pointermove", () => this.wake());
    dialog.addEventListener("keydown", () => this.wake());
    dialog.addEventListener(
      "pointerdown",
      (e) => {
        const idle = dialog.classList.contains("idle");
        if (idle && e.pointerType !== "mouse") {
          this.wokeByTouch = performance.now();
        }
        this.wake();
      },
      { capture: true },
    );
    find("#aquarium-controls").addEventListener(
      "click",
      (e) => {
        const late = performance.now() - this.wokeByTouch > WAKE_TAP_MS;
        if (late || e.detail === 0) return;
        e.stopPropagation();
      },
      { capture: true },
    );
    this.canvas.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      this.aim = null;
      this.tap(toArt(this.canvas, e.clientX, e.clientY));
    });
    this.canvas.addEventListener("keydown", (e) => this.press(e));
    new ResizeObserver(() => {
      if (dialog.open) this.fit();
    }).observe(this.canvas);
  }

  open(save: Save) {
    this.save = save;
    this.aim = null;
    this.chooser.hidden = true;
    this.dialog.showModal();
    this.showTreasure();
    this.fit();
    this.tank.fill(save.aquarium);
    this.wake();
    this.showHint();
    if (save.aquarium.length === 0) this.openChooser();
    else this.focus();
  }

  focus() {
    this.canvas.focus({ preventScroll: true });
  }

  /** Moves and draws everything once. */
  frame(dt: number) {
    const { dialog, scene, speaker, tank } = this;
    tank.tick(dt);
    for (const { type, fish } of tank.takeEvents()) {
      switch (type) {
        case "reacted":
          speaker.play(reactionSound(fish.id, fish.reaction!));
          if (fish.id === "goldfin-sacks") scene.dropCoin(fish);
          break;
        case "bolted":
          scene.bolted(fish);
          break;
        case "joined":
          speaker.play(splash(0.3));
          scene.bubbles({ x: fish.x, y: 12 }, 7, fish.width / 3);
          break;
      }
    }
    scene.draw(tank, dt, this.aim);
    const busy = !this.chooser.hidden || this.save?.aquarium.length === 0;
    const idle = !busy && performance.now() - this.lastActive > IDLE_MS;
    dialog.classList.toggle("idle", idle);
  }

  private wake() {
    this.lastActive = performance.now();
    this.dialog.classList.remove("idle");
  }

  /** Also shows the button for it, but only once it is unlocked. */
  private showTreasure() {
    const { save, scene, treasureButton: button } = this;
    if (!save) return;
    scene.setTreasure(showsTreasure(save));
    const icon = TREASURE_ICONS[save.treasure ? "on" : "off"].toCanvas();
    icon.setAttribute("aria-hidden", "true");
    button.replaceChildren(icon);
    button.hidden = !hasEveryGolden(save);
    button.setAttribute("aria-pressed", String(save.treasure));
    button.title = save.treasure ? "Hide the treasure" : "Show the treasure";
  }

  /** After the screen or the free part of it changed size. */
  private fit() {
    this.scene.resize();
    this.tank.setRoom(this.freeRoom());
  }

  /** The water that the list of fish doesn't cover. */
  private freeRoom(): Room {
    const { room } = this.scene;
    if (this.chooser.hidden) return room;
    const box = this.chooser.getBoundingClientRect();
    const corner = toArt(this.canvas, box.left, box.top);
    // It is at the bottom of a phone, and on the right of a wider screen
    return box.width > this.canvas.clientWidth * 0.7
      ? { ...room, bottom: Math.min(room.bottom, corner.y - 4) }
      : { ...room, right: corner.x - 4 };
  }

  private openChooser() {
    const { chooser, save } = this;
    if (!save) return;
    const changed = () => {
      if (updateAchievements(save).length > 0) this.celebrate();
      this.store();
      this.tank.update(save.aquarium);
      this.showTreasure();
      this.showHint();
    };
    renderChooser(chooser, save, changed, () => this.closeChooser());
    chooser.hidden = false;
    this.dialog.classList.add("choosing");
    this.tank.setRoom(this.freeRoom());
    chooser.focus({ preventScroll: true });
    this.showHint();
  }

  private closeChooser() {
    this.chooser.hidden = true;
    this.dialog.classList.remove("choosing");
    this.tank.setRoom(this.freeRoom());
    this.wake();
    this.showHint();
    this.focus();
    window.clearTimeout(this.newsTimer);
    this.newsTimer = window.setTimeout(() => {
      this.news = "";
      this.showHint();
    }, NEWS_MS);
  }

  private showHint() {
    const empty = this.save?.aquarium.length === 0 && this.chooser.hidden;
    this.hint.textContent = empty ? "Your aquarium is empty" : this.news;
  }

  /** The only achievement to earn in here is the golden one. */
  private celebrate() {
    this.speaker.play(fanfare);
    this.news = "Golden aquarium! Tap the chest up top for your treasure";
  }

  private tap(spot: Spot) {
    if (this.tank.tap(spot)) return;
    this.scene.ripple(spot);
    this.speaker.play(ripple);
  }

  private press(e: KeyboardEvent) {
    const { width, height } = this.canvas;
    const move = ARROWS[e.key];
    if (!move && e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    this.aim ??= { x: Math.round(width / 2), y: Math.round(height / 2) };
    if (move) {
      this.aim.x = clamp(this.aim.x + move[0], 6, width - 6);
      this.aim.y = clamp(this.aim.y + move[1], 6, height - 6);
    } else if (!e.repeat) this.tap({ ...this.aim });
  }
}
