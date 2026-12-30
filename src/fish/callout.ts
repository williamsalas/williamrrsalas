import type { Phase, Point } from "./game.ts";

/**
 * The one word at the bobber that says what to do, while the hint on the meter
 * says why.
 */
export interface Callout {
  text: string;
  /** Has the same colors as the meter. */
  mood: "calm" | "tap" | "wait";
}

const TAP: Callout = { text: "TAP!", mood: "tap" };
const WAIT: Callout = { text: "WAIT", mood: "wait" };

/** `learning` is for the first few catches, which explain the basics too. */
export function calloutFor(phase: Phase, learning: boolean): Callout | null {
  switch (phase.name) {
    case "waiting":
    case "approaching":
      return learning ? { text: "...", mood: "calm" } : null;
    case "bite":
      return TAP;
    case "reeling": {
      const { beat, step, taps } = phase.fight;
      // A word would give these tricks away
      if (beat === "fake" || beat === "flush") return null;
      // The tuna counts, so "tap" alone would ask for too many
      if (beat === "answer") {
        return { text: `x${(step.taps ?? 0) - taps}`, mood: "tap" };
      }
      if (step.tap === "nothing") return null;
      return step.tap === "strain" ? WAIT : TAP;
    }
    default:
      return null;
  }
}

/** Just above the bobber, or as far below the surface. */
const FROM_WATER = 9;

/**
 * Where the tip of the callout belongs. It goes along with the line, and stays
 * clear of a fish that is out of the water. Below the surface it points up.
 */
export function calloutSpot(phase: Phase, hook: Point): Point {
  const beat = phase.name === "reeling" ? phase.fight.beat : null;
  // The leaping dolphin leaves the water free, but not the air
  if (beat === "leap") return { x: hook.x, depth: FROM_WATER };
  // Behind the squirrel, which climbs towards the boat
  const behind = beat === "climb" ? 26 : 0;
  return {
    x: hook.x + (hook.x < 0 ? -behind : behind),
    depth: -FROM_WATER,
  };
}

/** How quickly it catches up with the line. */
const FOLLOW = 12;
/** Room between the callout and the edge of the screen. */
const MARGIN = 8;

/** Shows the callout on the page. */
export class CalloutView {
  private element: HTMLElement;
  private shown = "";
  private width = 0;
  private x = 0;
  private y = 0;

  constructor(element: HTMLElement) {
    this.element = element;
  }

  /**
   * `x` and `y` are where its tip belongs. They and `pageWidth` are in the
   * callout's own pixels, which are larger where the page zooms it.
   */
  show(
    callout: Callout | null,
    { x, y }: { x: number; y: number },
    below: boolean,
    pageWidth: number,
    dt: number,
  ) {
    const { element } = this;
    const next = callout ? callout.mood + callout.text : "";
    const appears = this.shown === "";
    if (next !== this.shown) {
      this.shown = next;
      element.textContent = callout?.text ?? "";
      element.className = callout?.mood ?? "";
      this.width = element.offsetWidth;
      // Pops again for every new word
      for (const animation of element.getAnimations?.() ?? []) {
        animation.cancel();
        animation.play();
      }
    }
    if (!callout) return;
    element.classList.toggle("below", below);
    const step = appears ? 1 : Math.min(1, dt * FOLLOW);
    this.x += (x - this.x) * step;
    this.y += (y - this.y) * step;
    const reach = this.width / 2 + MARGIN;
    const left = Math.min(pageWidth - reach, Math.max(reach, this.x));
    element.style.translate = `calc(${Math.round(left)}px - 50%) calc(${Math.round(this.y)}px - ${below ? 0 : 100}%)`;
  }
}
