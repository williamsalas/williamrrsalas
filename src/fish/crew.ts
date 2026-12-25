import { painter } from "./paint.ts";
import type { Paint } from "./paint.ts";
import {
  COLLIE_BODY,
  COLLIE_HEAD,
  COLLIE_HEAD_PANTING,
  COLLIE_TAIL,
  COLLIE_TAIL_LOW,
  FISHERMAN_CASTING,
  FISHERMAN_WAVING,
} from "./sprites.ts";

/** From the board on top to the wet part at the bottom. */
interface BoatColors {
  rim: string;
  shade: string;
  side: string;
  seam: string;
  keel: string;
}

const WOODEN_BOAT: BoatColors = {
  rim: "#d9a05a",
  shade: "#a86c38",
  side: "#7a4a28",
  seam: "#5c361e",
  keel: "#40261a",
};

/** The reward for every shiny species. William picked the colors. */
const SHINY_BOAT: BoatColors = {
  rim: "#ffd98a",
  shade: "#ff9f4a",
  side: "#e2457a",
  seam: "#a82a68",
  keel: "#5a1a55",
};

/** The hull, higher at the bow. The board at the end closes the stern. */
export function drawHull(
  paint: Paint,
  center: number,
  deck: number,
  keel: number,
  shiny: boolean,
) {
  const colors = shiny ? SHINY_BOAT : WOODEN_BOAT;
  const left = center - 46;
  const right = center + 40;
  for (let x = left; x <= right; x++) {
    const t = (x - left) / (right - left);
    const top = deck + Math.round(3 - 6 * (1 - t) ** 3);
    const curve = t < 0.16 ? (1 - t / 0.16) ** 2 * 10 : 0;
    const bottom = Math.round(keel - curve);
    paint(x, top, 1, bottom - top, colors.side);
    paint(x, top, 1, 1, colors.rim);
    paint(x, top + 1, 1, 1, colors.shade);
    paint(x, top + 5, 1, 1, colors.seam);
    paint(x, top + 9, 1, 1, colors.seam);
    paint(x, bottom - 2, 1, 2, colors.keel);
  }
  paint(right - 1, deck + 2, 3, 13, colors.seam);
  paint(right - 1, deck + 2, 3, 1, colors.rim);
  paint(right + 1, deck + 3, 1, 12, colors.keel);
}

/** With an empty column on each side, or Safari shows a bit of the next frame. */
const WIDTH = 91;
const HEIGHT = 37;
const DECK = 20;

/** The crew saying hi, as two frames next to each other. */
export function wavingCrew(shinyBoat: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  [
    [COLLIE_TAIL_LOW, COLLIE_HEAD, FISHERMAN_CASTING],
    [COLLIE_TAIL, COLLIE_HEAD_PANTING, FISHERMAN_WAVING],
  ].forEach(([tail, head, man], frame) => {
    const center = 47 + frame * WIDTH;
    ctx.drawImage(tail.toCanvas(), center - 20, DECK - 6);
    ctx.drawImage(COLLIE_BODY.toCanvas(), center - 42, DECK - 8);
    ctx.drawImage(head.toCanvas(), center - 45, DECK - 17);
    ctx.drawImage(man.toCanvas(), center - 8, DECK - 19);
    drawHull(painter(ctx), center, DECK, HEIGHT, shinyBoat);
  });
  return canvas;
}
