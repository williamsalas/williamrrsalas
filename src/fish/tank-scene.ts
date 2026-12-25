import { BUBBLE_SECONDS } from "./fights.ts";
import {
  FLUSHED,
  drawBubble,
  drawCoin,
  drawDetails,
  drawGlints,
  drawGlitched,
  drawSwimmer,
  fishImages,
  imagesAtLoad,
  sparkle,
} from "./hooked.ts";
import { painter } from "./paint.ts";
import type { Paint } from "./paint.ts";
import { clamp } from "./pixels.ts";
import type { Point } from "./pixels.ts";
import { drawShafts, reef } from "./reef.ts";
import { artSize } from "./scene.ts";
import { BURN_SECONDS, loopAngle } from "./tank.ts";
import type { Distance, Room, Spot, Tank, TankFish } from "./tank.ts";
import { treasure } from "./treasure.ts";

const HAZE = "#36aef8";
/** How much of the water's color a fish takes on, from far to near. */
const HAZE_AMOUNT: Record<Distance, number> = { 0: 0.3, 1: 0.12, 2: 0 };
const RIPPLE_SECONDS = 0.8;

const hazed = new Map<HTMLCanvasElement, Map<Distance, HTMLCanvasElement>>();

/** The picture as it looks through that much water. */
function through(image: HTMLCanvasElement, distance: Distance) {
  const amount = HAZE_AMOUNT[distance];
  if (amount === 0) return image;
  let copies = hazed.get(image);
  if (!copies) hazed.set(image, (copies = new Map()));
  let copy = copies.get(distance);
  if (!copy) {
    copy = document.createElement("canvas");
    copy.width = image.width;
    copy.height = image.height;
    const ctx = copy.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = amount;
    ctx.fillStyle = HAZE;
    ctx.fillRect(0, 0, copy.width, copy.height);
    copies.set(distance, copy);
  }
  return copy;
}

interface Drifter extends Spot {
  kind: "bubble" | "coin";
  /** Art pixels per second, upwards for bubbles and downwards for coins. */
  speed: number;
  size: number;
  life: number;
  seed: number;
}

/** Draws the aquarium. */
export class TankScene {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private still: boolean;
  private back: HTMLCanvasElement | null = null;
  private front: HTMLCanvasElement | null = null;
  private sway: { back: HTMLCanvasElement; front: HTMLCanvasElement }[] = [];
  private ledges: number[][] = [];
  private hasTreasure = false;
  /** Only painted while it is on the screen. */
  private loot: {
    back: HTMLCanvasElement;
    front: HTMLCanvasElement;
    glints: Point[];
  } | null = null;
  private drifters: Drifter[] = [];
  private ripples: (Spot & { age: number })[] = [];
  private time = 0;

  /** With `still` set, nothing flickers, shakes or sways. */
  constructor(canvas: HTMLCanvasElement, still: boolean) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.still = still;
  }

  /** Says whether there was anything to change. */
  resize(): boolean {
    const { canvas } = this;
    const { width, height } = artSize(canvas);
    if (this.back && width === canvas.width && height === canvas.height) {
      return false;
    }
    canvas.width = width;
    canvas.height = height;
    // Setting the size also resets this
    this.ctx.imageSmoothingEnabled = false;
    const { back, front, sway, ledges } = reef(width, height);
    this.back = back.toCanvas();
    this.front = front.toCanvas();
    this.sway = sway.map((layers) => ({
      back: layers.back.toCanvas(),
      front: layers.front.toCanvas(),
    }));
    this.ledges = ledges;
    this.paintTreasure();
    this.drifters = [];
    this.ripples = [];
    return true;
  }

  setTreasure(shown: boolean) {
    if (shown === this.hasTreasure) return;
    this.hasTreasure = shown;
    // Before the first resize there are no rocks to put it on
    if (this.back) this.paintTreasure();
  }

  private paintTreasure() {
    this.loot = null;
    if (!this.hasTreasure) return;
    const { width, height } = this.canvas;
    const { back, front, glints } = treasure(width, height, this.ledges);
    this.loot = { back: back.toCanvas(), front: front.toCanvas(), glints };
  }

  /** Where fish can swim, without the surface and the rock at the bottom. */
  get room(): Room {
    const { width, height } = this.canvas;
    return { left: 0, right: width, top: 8, bottom: height * 0.9 };
  }

  ripple(spot: Spot) {
    this.ripples.push({ ...spot, age: 0 });
    this.bubbles(spot, 4, 5);
  }

  /** The trail of a fish that shoots off. */
  bolted(fish: TankFish) {
    this.bubbles(fish, 6, fish.width / 3);
  }

  bubbles({ x, y }: Spot, count: number, spread: number) {
    if (this.still) return;
    for (let i = 0; i < count; i++) {
      this.drifters.push({
        kind: "bubble",
        x: x + (Math.random() - 0.5) * 2 * spread,
        y: y + (Math.random() - 0.5) * spread,
        speed: 14 + Math.random() * 16,
        size: 1 + Math.floor(Math.random() * 3),
        life: 1 + Math.random() * 1.6,
        seed: Math.random() * 6,
      });
    }
  }

  dropCoin({ x, y }: Spot) {
    const { height } = this.canvas;
    const speed = 26;
    this.drifters.push({
      kind: "coin",
      x,
      y: y + 10,
      speed,
      size: 1,
      // Until it is behind the rock at the bottom
      life: (height - y) / speed,
      seed: 0,
    });
  }

  draw(tank: Tank, dt: number, aim: Spot | null) {
    const { ctx, back, front } = this;
    if (!back || !front) return;
    if (!this.still) this.time += dt;
    const paint = painter(ctx);
    const sway = this.sway[Math.floor(this.time * 2) % this.sway.length];
    const at = (distance: Distance) =>
      tank.fish.filter((fish) => fish.distance === distance);

    ctx.drawImage(back, 0, 0);
    drawShafts(ctx, this.time);
    ctx.drawImage(sway.back, 0, 0);
    if (this.loot) ctx.drawImage(this.loot.back, 0, 0);
    this.drawStreams(paint);
    for (const fish of at(0)) this.drawFish(fish, dt);
    this.drawCoins(paint, dt);
    ctx.drawImage(sway.front, 0, 0);
    ctx.drawImage(front, 0, 0);
    if (this.loot) {
      ctx.drawImage(this.loot.front, 0, 0);
      this.drawTwinkles(paint, this.loot.glints);
    }
    for (const fish of [...at(1), ...at(2)]) this.drawFish(fish, dt);
    this.drawBubbles(paint, dt);
    this.drawRipples(paint, dt);
    this.drawSurface(paint);
    if (aim) this.drawAim(paint, aim);
  }

  private drawFish(fish: TankFish, dt: number) {
    const { ctx, still } = this;
    const { id, variant, distance, reaction } = fish;
    const time = reaction?.time ?? 0;
    const spent =
      !!reaction &&
      (id === "goldfin-sacks" || (id === "rocket-fish" && time > BURN_SECONDS));
    const images = spent
      ? imagesAtLoad(id, variant, id === "rocket-fish" ? 0 : 0.7)
      : fishImages(id, variant);
    const { width, height } = images;
    const image = through(images.color, distance);
    const nose = -Math.round(width / 2);
    const glare = !!reaction && id === "rabid-squirrel-fish";
    const shake = glare && !still ? Math.round(Math.sin(time * 60)) : 0;

    ctx.save();
    ctx.translate(Math.round(fish.x) + shake, Math.round(fish.y));
    if (fish.facing > 0) ctx.scale(-1, 1);
    const turned = Math.abs(fish.facing);
    if (turned < 0.95) {
      // Seen from the front for a moment
      const wide = Math.max(3, Math.round(width * turned));
      ctx.drawImage(
        image,
        -Math.round(wide / 2),
        -Math.round(height / 2),
        wide,
        height,
      );
      ctx.restore();
      return;
    }

    const beat = Math.round(Math.sin(fish.stroke) * 0.9);
    if (!reaction) {
      drawSwimmer(ctx, image, nose, beat);
    } else {
      this.drawReaction(fish, image, nose, beat, dt);
    }
    if (variant)
      drawGlints(painter(ctx), images, this.time + fish.key, variant);
    ctx.restore();
  }

  /** The fish after a tap, with its middle at 0, 0 and facing left. */
  private drawReaction(
    fish: TankFish,
    image: HTMLCanvasElement,
    nose: number,
    beat: number,
    dt: number,
  ) {
    const { ctx, still } = this;
    const { id, distance, width, height } = fish;
    const reaction = fish.reaction!;
    const { time, seconds } = reaction;
    const swim = (picture = image) => drawSwimmer(ctx, picture, nose, beat);
    /** What glows during a fight. It is made for a mouth at 0, 0. */
    const glow = (kind: "flash" | "burn" | "fake") => {
      ctx.translate(nose, 0);
      const now = still ? 0 : time;
      drawDetails(
        painter(ctx),
        { beat: kind, time: now },
        { width },
        still,
        fish.variant,
      );
      ctx.translate(-nose, 0);
    };

    switch (id) {
      case "red-snapper":
        swim();
        // Not all the way, or only a red shape would be left
        ctx.globalAlpha =
          0.65 * clamp(Math.min(time * 2.5, (seconds - time) * 2));
        swim(through(FLUSHED, distance));
        ctx.globalAlpha = 1;
        return;
      case "bluegill": {
        // It takes a deep breath to look bigger
        const air = clamp(Math.min(time / 0.25, (seconds - time) / 0.3));
        const size = 1 + 0.4 * air;
        const [wide, high] = [width * size, height * size].map(Math.round);
        ctx.drawImage(
          image,
          -Math.round(wide / 2),
          -Math.round(high / 2),
          wide,
          high,
        );
        return;
      }
      case "raider-swordfish":
        swim();
        glow("flash");
        return;
      case "tutor-tuna": {
        swim();
        const paint = painter(ctx);
        for (let i = 0; i < reaction.bubbles; i++) {
          const age = time - i * BUBBLE_SECONDS;
          if (age < 0) continue;
          drawBubble(paint, nose + 1 + i * 9, -height / 2 - 6 - age * 9);
        }
        return;
      }
      case "dolphin-fish":
        if (!still) ctx.rotate(loopAngle(reaction));
        swim();
        return;
      case "rocket-fish":
        if (time < BURN_SECONDS) glow("burn");
        swim();
        if (Math.random() < dt * (time < BURN_SECONDS ? 26 : 7)) {
          const tail = fish.x - fish.direction * (width / 2);
          this.bubbles({ x: tail, y: fish.y }, 1, 3);
        }
        return;
      case "rabid-squirrel-fish":
        swim();
        glow("fake");
        return;
      case "missingno-fish": {
        // Gone for a moment, halfway through
        const here = Math.abs(time - seconds / 2) / (seconds / 2);
        ctx.globalAlpha = still ? here : here > 0.12 ? 1 : 0;
        if (still) swim();
        else {
          ctx.translate(nose, 0);
          drawGlitched(ctx, image, Math.floor(time * 16));
          ctx.translate(-nose, 0);
        }
        ctx.globalAlpha = 1;
        return;
      }
      default:
        swim();
    }
  }

  /** Light that catches the gold here and there. */
  private drawTwinkles(paint: Paint, glints: Point[]) {
    glints.forEach(([x, y], i) => {
      const twinkle = Math.sin(this.time * 1.6 + i * 2.4);
      if (twinkle < 0.7) return;
      sparkle(paint, x, y, twinkle > 0.9 ? 2 : 1, "#fff6d8");
    });
  }

  /** Bubbles that come out of the rock now and then. */
  private drawStreams(paint: Paint) {
    const { width, height } = this.canvas;
    this.ctx.globalAlpha = 0.7;
    [0.17, 0.56, 0.86].forEach((share, stream) => {
      const cycle = 9 + stream * 1.7;
      const t = (this.time + 1 + stream * 3.1) % cycle;
      for (let i = 0; i < 5; i++) {
        const up = (t - i * 0.45) * 30;
        const y = height * 0.86 - up;
        if (up < 0 || y < 4) continue;
        const x = width * share + Math.sin(up * 0.14 + i) * 1.6;
        drawAir(paint, x, y, 1 + (i % 3));
      }
    });
    this.ctx.globalAlpha = 1;
  }

  private drawBubbles(paint: Paint, dt: number) {
    for (const one of this.drifters) {
      if (one.kind !== "bubble") continue;
      one.life -= dt;
      one.y -= one.speed * dt;
      const x = one.x + Math.sin(one.y * 0.15 + one.seed) * 1.5;
      if (one.y > 4) drawAir(paint, x, one.y, one.size);
    }
    this.drifters = this.drifters.filter(({ life }) => life > 0);
  }

  private drawCoins(paint: Paint, dt: number) {
    for (const one of this.drifters) {
      if (one.kind !== "coin") continue;
      one.life -= dt;
      one.y += one.speed * dt;
      drawCoin(paint, one.x + Math.sin(one.y * 0.12) * 3, one.y);
    }
  }

  private drawRipples(paint: Paint, dt: number) {
    for (const ripple of this.ripples) {
      ripple.age += dt;
      const share = clamp(ripple.age / RIPPLE_SECONDS);
      this.ctx.globalAlpha = 0.8 * (1 - share);
      for (const wait of this.still ? [0] : [0, 0.35]) {
        const radius = this.still ? 7 : (share - wait) * 20;
        if (radius < 1) continue;
        const dots = Math.ceil(radius * 5);
        for (let i = 0; i < dots; i++) {
          const angle = (i / dots) * Math.PI * 2;
          const x = ripple.x + Math.cos(angle) * radius;
          paint(x, ripple.y + Math.sin(angle) * radius * 0.6, 1, 1, "#f2fdff");
        }
      }
    }
    this.ctx.globalAlpha = 1;
    this.ripples = this.ripples.filter(({ age }) => age < RIPPLE_SECONDS);
  }

  /** The underside of the surface, with light playing on it. */
  private drawSurface(paint: Paint) {
    const { width } = this.canvas;
    for (let x = 0; x < width; x += 4) {
      const wave = Math.sin(x * 0.09 + this.time * 1.3);
      const other = Math.sin(x * 0.17 - this.time * 0.9);
      const deep = Math.round(3 + wave * 1.3 + other);
      paint(x, 0, 4, deep, "#eafcff");
      paint(x, deep, 4, 1, "#c4f3ff");
    }
    this.ctx.globalAlpha = 0.6;
    for (let i = 0; i < width / 11; i++) {
      const phase = Math.sin(this.time * 0.8 + i * 2.4);
      if (phase < 0) continue;
      const x = (i * 47 + 13) % width;
      paint(x, 7 + ((i * 29) % 12), Math.round(2 + phase * 6), 1, "#eafcff");
    }
    this.ctx.globalAlpha = 1;
  }

  /** Where the keyboard points. */
  private drawAim(paint: Paint, { x, y }: Spot) {
    for (const [dx, dy, w, h] of [
      [-6, 0, 4, 1],
      [3, 0, 4, 1],
      [0, -6, 1, 4],
      [0, 3, 1, 4],
    ]) {
      paint(x + dx, y + dy, w, h, "#fff6d8");
    }
  }
}

function drawAir(paint: Paint, x: number, y: number, size: number) {
  if (size < 3) {
    paint(x, y, size, size, "#eafcff");
    return;
  }
  paint(x + 1, y, 2, 1, "#eafcff");
  paint(x + 1, y + 3, 2, 1, "#c4f3ff");
  paint(x, y + 1, 1, 2, "#eafcff");
  paint(x + 3, y + 1, 1, 2, "#c4f3ff");
}
