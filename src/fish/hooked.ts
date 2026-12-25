import { BUBBLE_SECONDS, DASH_SECONDS, beatShare } from "./fights.ts";
import type { Fight } from "./fights.ts";
import { painter } from "./paint.ts";
import type { Paint } from "./paint.ts";
import type { Variant } from "./species.ts";
import { FISH_SPRITES, Sprite, VARIANT_SPRITES } from "./sprites.ts";

const SHADOW = "#141a17";
/** The species stays a secret, but not that there is something special. */
const VARIANT_SHADOWS: Record<Variant, string> = {
  golden: "#a8740e",
  // Pink, because blue gets lost in the lake
  shiny: "#b0478f",
};
/** For the glitter on and around a fish. Each list is used in turn. */
export const GLITTER: Record<Variant, { glints: string[]; stars: string[] }> = {
  golden: { glints: ["#fff6d8"], stars: ["#fff6d8", "#ffd23f"] },
  shiny: { glints: ["#dffaff", "#ffd9ec"], stars: ["#dffaff", "#ff8fc6"] },
};
/** From the edge of the flame to its core. */
const FLAME = ["#e8892b", "#f7c948", "#fff3c4"];
/** The shiny rocket's own flame is blue, so it burns blue too. */
const SHINY_FLAME = ["#2f8dff", "#7cc9ff", "#e8fbff"];

function pictures(sprite: Sprite, shadow: string) {
  return {
    shadow: sprite.toCanvas(shadow),
    color: sprite.toCanvas(),
    width: sprite.width,
    height: sprite.height,
  };
}
type Pictures = ReturnType<typeof pictures>;

/** A copy where every pixel can move or disappear. */
function redraw(
  from: Sprite,
  shadow: string,
  place: (x: number, y: number) => [x: number, y: number] | null,
): Pictures {
  const to = new Sprite(from.width, from.height);
  for (let y = 0; y < from.height; y++) {
    for (let x = 0; x < from.width; x++) {
      const color = from.get(x, y);
      const spot = color && place(x, y);
      if (spot) to.set(...spot, color);
    }
  }
  return pictures(to, shadow);
}

export const FLUSHED = FISH_SPRITES["red-snapper"].toCanvas("#d8281c");
/** The flame starts at this column. */
const ROCKET_FLAME = 34;
/** The sack hangs below the belly, and gets flatter with every coin it loses. */
const SACK = { left: 10, right: 24, top: 17 };

/** Every fish in one set of colors, and how some of them change in a fight. */
function pictureSet(sprites: Record<string, Sprite>, shadow: string) {
  const whole: Record<string, Pictures> = Object.fromEntries(
    Object.entries(sprites).map(([id, sprite]) => [
      id,
      pictures(sprite, shadow),
    ]),
  );
  const rocketOut = redraw(sprites["rocket-fish"], shadow, (x, y) =>
    x < ROCKET_FLAME ? [x, y] : null,
  );
  const sacks = [0.12, 0.4, 0.7].map((full) =>
    redraw(sprites["goldfin-sacks"], shadow, (x, y) =>
      y > SACK.top && x >= SACK.left && x <= SACK.right
        ? [x, SACK.top + Math.round((y - SACK.top) * full)]
        : [x, y],
    ),
  );
  return { whole, rocketOut, sacks };
}

const PLAIN = pictureSet(FISH_SPRITES, SHADOW);
const VARIANT_PICTURES: Record<Variant, typeof PLAIN> = {
  golden: pictureSet(VARIANT_SPRITES.golden, VARIANT_SHADOWS.golden),
  shiny: pictureSet(VARIANT_SPRITES.shiny, VARIANT_SHADOWS.shiny),
};

export function fishImages(id: string, variant?: Variant): Pictures {
  return (variant ? VARIANT_PICTURES[variant] : PLAIN).whole[id];
}

/** A fish that faces left. The back part moves up and down by `beat`. */
export function drawSwimmer(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  nose: number,
  beat: number,
) {
  const { width, height } = image;
  const front = Math.round(width * 0.6);
  const back = width - front;
  const top = -Math.round(height / 2);
  ctx.drawImage(image, 0, 0, front, height, nose, top, front, height);
  ctx.drawImage(
    image,
    front,
    0,
    back,
    height,
    nose + front,
    top + beat,
    back,
    height,
  );
}

/** `load` is what is left in the sack or the fuel tank, from 1 down to 0. */
export function imagesAtLoad(
  id: string,
  variant: Variant | undefined,
  load: number,
): Pictures {
  const { whole, rocketOut, sacks } = variant
    ? VARIANT_PICTURES[variant]
    : PLAIN;
  if (id === "rocket-fish" && load === 0) return rocketOut;
  if (id === "goldfin-sacks" && load < 0.95) {
    return sacks[Math.min(2, Math.floor(load * 3))];
  }
  return whole[id];
}

/** Which way the fish points, as if it faced left. */
interface Stance {
  /** Whether it faces right instead. */
  flipped: boolean;
  /** Clockwise. A quarter turn hangs it from the hook by its mouth. */
  angle: number;
}

function stance({ fight, side, direction }: HookedFish): Stance {
  const { beat, time } = fight;
  switch (beat) {
    case "ask":
    case "answer":
    case "check":
    case "guard":
    case "flash":
      // Towards the boat
      return { flipped: side === -1, angle: 0 };
    case "dive": {
      const turned = beatShare(fight) > 0.65;
      return {
        flipped: (side === 1) === turned,
        angle: turned ? Math.PI / 5 : -Math.PI / 8,
      };
    }
    case "leap": {
      const climb = Math.cos(beatShare(fight) * Math.PI);
      return { flipped: side === 1, angle: climb * (Math.PI / 3) };
    }
    case "burn":
      return { flipped: Math.cos(time * 4.4) > 0, angle: 0 };
    case "dart":
      return { flipped: Math.floor(time / DASH_SECONDS) % 2 === 0, angle: 0 };
    case "chase":
      return { flipped: side === -1, angle: -Math.PI / 2 };
    default:
      return { flipped: direction === 1, angle: Math.PI / 2 };
  }
}

/** How fast the tail beats and how far, so a fake calm can be told apart. */
function tailBeat(fight: Fight, now: number): number {
  switch (fight.beat) {
    case "calm":
    case "heavy":
    case "answer":
    case "ask":
      return Math.round(Math.sin(now / 110) * 1.4);
    case "check":
    case "sputter":
      return Math.round(Math.sin(now / 200));
    case "fake":
      return Math.round(Math.sin(now / 24));
    case "flash":
      return 0;
    default:
      return Math.round(Math.sin(now / 38) * 1.6);
  }
}

/** A sparkle that reaches `size` pixels in four directions. */
export function sparkle(
  paint: Paint,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  paint(x - size, y, size * 2 + 1, 1, color);
  paint(x, y - size, 1, size * 2 + 1, color);
}

/** Places on a fish that glint in turn, as shares of its size. */
const GLINTS = [
  [-0.32, -0.2],
  [0.12, 0.3],
  [0.38, -0.35],
  [-0.05, -0.45],
];

/**
 * Makes a golden or shiny fish glitter, with its middle at 0, 0. Not for a
 * fish on the line, where a flash can mean "tap now".
 */
export function drawGlints(
  paint: Paint,
  { width, height }: Pictures,
  time: number,
  variant: Variant,
) {
  const { glints } = GLITTER[variant];
  GLINTS.forEach(([x, y], i) => {
    const twinkle = Math.sin(time * 3.5 + 1 - i * 1.7);
    if (twinkle < 0.2) return;
    const size = twinkle > 0.75 ? 2 : 1;
    sparkle(paint, x * width, y * height, size, glints[i % glints.length]);
  });
}

/** Whether a tap now would be a mistake that the fish lets everyone see. */
export function isWild({ step, beat }: Fight): boolean {
  return step.tap === "strain" && beat !== "fake";
}

interface HookedFish {
  id: string;
  variant?: Variant;
  fight: Fight;
  /** The mouth of the fish, on the canvas. */
  x: number;
  y: number;
  /** The side of the boat that it was hooked on. */
  side: 1 | -1;
  /** Which way it was swimming. */
  direction: 1 | -1;
  /** Where the lake begins. */
  water: number;
  /** Whether it shows its colors under water. */
  known: boolean;
  /** Whether the visitor asked for less motion. */
  still: boolean;
}

/** Draws the fish on the line, and everything that belongs to its fight. */
export function drawHooked(ctx: CanvasRenderingContext2D, hooked: HookedFish) {
  const { id, fight, x, y, water, known, still } = hooked;
  const { beat, time } = fight;
  // Without motion the fish still swims, but nothing shakes or flickers
  const now = still ? 0 : performance.now();
  const wild = isWild(fight);
  const images = imagesAtLoad(id, hooked.variant, fight.step.load ?? 1);
  const { flipped, angle } = stance(hooked);
  const quiet = beat === "guard" || beat === "check";
  const shake = wild && !quiet ? Math.round(Math.sin(now / 30)) : 0;

  /** Runs with the fish's mouth at 0, 0 and its body to the right. */
  function onFish(draw: () => void) {
    ctx.save();
    ctx.translate(Math.round(x + shake), Math.round(y));
    if (flipped) ctx.scale(-1, 1);
    ctx.rotate(angle);
    draw();
    ctx.restore();
  }
  function body(image: HTMLCanvasElement) {
    if (id === "missingno-fish") {
      drawGlitched(ctx, image, Math.floor(now / (wild ? 60 : 160)));
    } else drawSwimmer(ctx, image, 0, tailBeat(fight, now));
  }
  /** Everything above the lake, or below it. */
  function clipped(above: boolean, draw: () => void) {
    const { width, height } = ctx.canvas;
    ctx.save();
    ctx.beginPath();
    if (above) ctx.rect(0, 0, width, water);
    else ctx.rect(0, water, width, height - water);
    ctx.clip();
    draw();
    ctx.restore();
  }

  ctx.globalAlpha = 0.9;
  clipped(false, () => {
    onFish(() => body(known ? images.color : images.shadow));
  });
  ctx.globalAlpha = 1;
  // Out of the water there is nothing left to hide
  if (y < water + 4) clipped(true, () => onFish(() => body(images.color)));

  if (id === "red-snapper" && (beat === "flush" || beat === "pull")) {
    const blink = beat === "pull" && Math.floor(now / 90) % 2 ? 0.7 : 0.95;
    ctx.globalAlpha = beat === "flush" ? Math.min(0.95, time * 1.9) : blink;
    onFish(() => body(FLUSHED));
    ctx.globalAlpha = 1;
  }
  onFish(() => drawDetails(painter(ctx), fight, images, still, hooked.variant));
  if (beat === "chase") drawCoin(painter(ctx), x, y + 9 + time * 5);
  if (beat === "ask" || beat === "answer") {
    drawBubbles(painter(ctx), fight, x, y - 18);
  }
}

/** What glows or burns on the fish itself, with its mouth at 0, 0. */
export function drawDetails(
  paint: Paint,
  { beat, time }: Pick<Fight, "beat" | "time">,
  { width }: { width: number },
  still: boolean,
  variant?: Variant,
) {
  const flicker = still ? 0 : Math.floor(time * 16);
  switch (beat) {
    case "flash": {
      // A glint runs down the blade to its tip
      paint(1, 0, 9, 1, "#ffffff");
      paint(2, 1, 8, 1, "#ffe98a");
      sparkle(paint, 1, 0, flicker % 2 ? 6 : 4, "#ffe98a");
      sparkle(paint, 1, 0, flicker % 2 ? 3 : 2, "#ffffff");
      break;
    }
    case "burn": {
      const long = 5 + (flicker % 3) * 3;
      const [edge, middle, core] = variant === "shiny" ? SHINY_FLAME : FLAME;
      paint(width - 4, -4, long, 6, edge);
      paint(width - 6, -3, long + 6, 4, middle);
      paint(width - 8, -2, long + 3, 2, core);
      break;
    }
    case "fake":
      // Look into its eyes
      if (time % 0.5 < 0.32) {
        paint(7, -5, 2, 2, "#ff4a35");
        paint(13, -4, 3, 3, "#ff4a35");
      }
      break;
  }
}

/** Slices of the fish that can't agree on where it is. */
export function drawGlitched(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  step: number,
) {
  const { width, height } = image;
  const top = -Math.round(height / 2);
  for (let y = 0; y < height; y += 5) {
    const noise = Math.sin(step * 12.9898 + y * 78.233) * 43758.5453;
    const random = noise - Math.floor(noise);
    const off = random > 0.55 ? Math.round((random - 0.55) * 18) - 4 : 0;
    const rows = Math.min(5, height - y);
    ctx.drawImage(image, 0, y, width, rows, off, top + y, width, rows);
  }
}

export function drawCoin(paint: Paint, x: number, y: number) {
  paint(x - 2, y - 1, 5, 4, "#2a1d1a");
  paint(x - 1, y - 2, 3, 6, "#2a1d1a");
  paint(x - 1, y - 1, 3, 4, "#f0c64c");
  paint(x, y, 1, 2, "#a86c1c");
}

const BUBBLE = [".www.", "w...w", "wh..w", "w...w", ".www."];

/** With its middle at x, y. */
export function drawBubble(paint: Paint, x: number, y: number) {
  paint(x - 3, y - 2, 7, 5, "#1d3a3f");
  paint(x - 2, y - 3, 5, 7, "#1d3a3f");
  BUBBLE.forEach((row, dy) => {
    [...row].forEach((letter, dx) => {
      if (letter === ".") return;
      const color = letter === "h" ? "#ffffff" : "#d8f3ef";
      paint(x - 2 + dx, y - 2 + dy, 1, 1, color);
    });
  });
}

/** One for every tap that the tuna still wants. */
export function bubblePlaces({ beat, step, taps, time }: Fight): number[] {
  const { taps: asked = 0 } = step;
  const blown =
    beat === "ask" ? Math.min(asked, Math.ceil(time / BUBBLE_SECONDS)) : asked;
  const popped = beat === "answer" ? taps : 0;
  return Array.from({ length: asked }, (_, i) => (i - (asked - 1) / 2) * 11)
    .slice(0, blown)
    .slice(popped);
}

function drawBubbles(paint: Paint, fight: Fight, x: number, y: number) {
  bubblePlaces(fight).forEach((offset, i) => {
    const bob = Math.round(Math.sin(performance.now() / 260 + i * 1.7) * 0.8);
    drawBubble(paint, x + offset, y + bob);
  });
}
