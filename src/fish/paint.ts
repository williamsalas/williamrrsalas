/** Paints a rectangle at whole pixels. */
export type Paint = (
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
) => void;

export function painter(ctx: CanvasRenderingContext2D): Paint {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
}

export function line(
  paint: Paint,
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: string,
  thickness = 1,
) {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    paint(
      from.x + (to.x - from.x) * t,
      from.y + (to.y - from.y) * t,
      thickness,
      thickness,
      color,
    );
  }
}

/** A line that hangs down by `sag` in the middle, or arcs up if negative. */
export function hangingLine(
  paint: Paint,
  from: { x: number; y: number },
  to: { x: number; y: number },
  sag: number,
  color: string,
) {
  const parts = 12;
  let previous = from;
  for (let i = 1; i <= parts; i++) {
    const t = i / parts;
    const next = {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t + 4 * t * (1 - t) * sag,
    };
    line(paint, previous, next, color);
    previous = next;
  }
}
