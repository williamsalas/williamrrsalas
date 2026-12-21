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

/** The hull, higher at the bow. The board at the end closes the stern. */
export function drawHull(
  paint: Paint,
  center: number,
  deck: number,
  keel: number,
) {
  const left = center - 46;
  const right = center + 40;
  for (let x = left; x <= right; x++) {
    const t = (x - left) / (right - left);
    const top = deck + Math.round(3 - 6 * (1 - t) ** 3);
    const curve = t < 0.16 ? (1 - t / 0.16) ** 2 * 10 : 0;
    const bottom = Math.round(keel - curve);
    paint(x, top, 1, bottom - top, "#7a4a28");
    paint(x, top, 1, 1, "#d9a05a");
    paint(x, top + 1, 1, 1, "#a86c38");
    paint(x, top + 5, 1, 1, "#5c361e");
    paint(x, top + 9, 1, 1, "#5c361e");
    paint(x, bottom - 2, 1, 2, "#40261a");
  }
  paint(right - 1, deck + 2, 3, 13, "#5c361e");
  paint(right - 1, deck + 2, 3, 1, "#d9a05a");
  paint(right + 1, deck + 3, 1, 12, "#40261a");
}

/** With an empty column on each side, or Safari shows a bit of the next frame. */
const WIDTH = 91;
const HEIGHT = 37;
const DECK = 20;

/** The crew saying hi, as two frames next to each other. */
export function wavingCrew(): HTMLCanvasElement {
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
    drawHull(painter(ctx), center, DECK, HEIGHT);
  });
  return canvas;
}
