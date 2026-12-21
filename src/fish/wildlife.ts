import type { Season } from "./seasons.ts";
import { fromRows } from "./sprites.ts";
import type { Sprite } from "./sprites.ts";

const DEER_COLORS = {
  a: "#e0c79a",
  b: "#8a4a24",
  B: "#552d17",
  l: "#aa6430",
  w: "#f6e7c8",
  k: "#1f1512",
};
const DEER = fromRows(
  [
    "a..a.a...........",
    ".aa.a............",
    "...ab............",
    "..bbbb...........",
    "kbbkbb...........",
    ".wwbbb...........",
    "....bbb..........",
    "....bbblllllll...",
    "....bblllllllllw.",
    "....bbbbbbbbbblw.",
    "....Bbbbbbbbbbb..",
    ".....Bbwwwwwbbb..",
    ".....b.B....b.B..",
    ".....b.B....b.B..",
    ".....b.B....b.B..",
    ".....k.k....k.k..",
  ],
  DEER_COLORS,
);
const DEER_GRAZING = fromRows(
  [
    ".................",
    ".................",
    ".................",
    ".................",
    ".................",
    ".................",
    ".................",
    ".....bblllllll...",
    "....bblllllllllw.",
    "...bbbbbbbbbbblw.",
    "..bbbbbbbbbbbbb..",
    "a.bb.Bbwwwwwbbb..",
    ".abb.b.B....b.B..",
    "abkb.b.B....b.B..",
    ".bbw.b.B....b.B..",
    ".kw..k.k....k.k..",
  ],
  DEER_COLORS,
);

const FOX_COLORS = {
  o: "#d9652a",
  O: "#a8431c",
  w: "#fff6ea",
  k: "#1f1512",
};
const FOX_SITTING = fromRows(
  [
    "..k.k.......",
    "..ooo.......",
    ".okooo......",
    "kwwooo......",
    "..wwoo......",
    "..wwooo.....",
    "..wwoooo....",
    "...woooOo...",
    "...ooooOoow.",
    "...k.kOOooww",
  ],
  FOX_COLORS,
);
const FOX_WALKING = [
  [
    "..k.k............",
    "..ooo............",
    ".okooo.......ooo.",
    "kwwooooooooooooww",
    "..wwoooooooooooww",
    "....ooooooooO.ww.",
    "....oowwwwooO....",
    "....k..k..k.k....",
    "...k....k.k..k...",
  ],
  [
    "..k.k............",
    "..ooo............",
    ".okooo...........",
    "kwwoooooooooooo..",
    "..wwoooooooooooow",
    "....ooooooooOooww",
    "....oowwwwooO.ww.",
    ".....kk....kk....",
    ".....kk....kk....",
  ],
].map((rows) => fromRows(rows, FOX_COLORS));
const FOX_LEAPING = fromRows(
  [
    ".......oooo...ww.",
    ".....oooooooooww.",
    "..kkoooooooooow..",
    "..oooowwwOO......",
    ".okoo..k..kk.....",
    "kwwo..k.....k....",
    ".ww..............",
  ],
  FOX_COLORS,
);
/** Only the back half shows. The rest is in the snow. */
const FOX_DIVING = fromRows(
  [
    "......ww.",
    ".....oww.",
    ".....oo..",
    "...oooo..",
    "..ooooOk.",
    "..oooo.k.",
    ".ooooo...",
  ],
  FOX_COLORS,
);

const GOOSE_COLORS = { g: "#5a4a40", b: "#7a6654", w: "#f6ead2", k: "#231a18" };
/** Wings up, level, down and level again. */
const GOOSE = [
  [
    "....gg.....",
    ".....gg....",
    "k....ggg...",
    "kwkkkbbbbbk",
    "......wbb..",
    "...........",
    "...........",
  ],
  [
    "...........",
    "...........",
    "k...gggg...",
    "kwkkkgggbbk",
    "......wbb..",
    "...........",
    "...........",
  ],
  [
    "...........",
    "...........",
    "k..........",
    "kwkkkbbbbbk",
    ".....gggb..",
    ".....gg....",
    "....gg.....",
  ],
].map((rows) => fromRows(rows, GOOSE_COLORS));

const DUCK_COLORS = {
  b: "#9a6a3c",
  B: "#6b4526",
  l: "#c99a5e",
  u: "#4f86c0",
  o: "#e8922e",
  k: "#1f1512",
  y: "#ffdf5e",
  Y: "#dba52f",
};
const DUCK = fromRows(
  [
    "..BB.......",
    ".bkBB......",
    "oobbB.....B",
    "..lb....BB.",
    ".llbbbbbbB.",
    ".lbbBuubB..",
    "..bbbbbb...",
  ],
  DUCK_COLORS,
);
const DUCKLING = fromRows([".yy..", "okyy.", ".yyyy", ".YYY."], DUCK_COLORS);

const DRAGONFLY_COLORS = {
  w: "#eafcff",
  W: "#a9dcea",
  b: "#1f8fc4",
  B: "#174f7a",
};
/** Seen from above. The wings are too fast to see more than two positions. */
const DRAGONFLY = [
  ["...B...", "wwwbwww", ".WWbWW.", "...b...", "...B...", "...b..."],
  ["w..B..w", ".wwbww.", "..WbW..", ".W.b.W.", "...B...", "...b..."],
].map((rows) => fromRows(rows, DRAGONFLY_COLORS));

const images = new Map<Sprite, HTMLCanvasElement>();

/** Draws an animal by the middle of its feet. They all face left. */
function put(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  feet: number,
  right = false,
) {
  let image = images.get(sprite);
  if (!image) images.set(sprite, (image = sprite.toCanvas()));
  ctx.save();
  ctx.translate(Math.round(x), Math.round(feet) - sprite.height);
  if (right) ctx.scale(-1, 1);
  ctx.drawImage(image, -Math.floor(sprite.width / 2), 0);
  ctx.restore();
}

interface Spot {
  x: number;
  y: number;
}

interface Place {
  width: number;
  center: number;
  /** The row where the far shore meets the lake. */
  horizon: number;
}

/** A duck and her ducklings cross the lake, and come back. */
function ducks(ctx: CanvasRenderingContext2D, place: Place, time: number) {
  const { width, center, horizon } = place;
  const lap = width + 130;
  const start = width / 2 + 65 + 66;
  const swum = (start + time * 8) % (lap * 2);
  const right = swum > lap;
  const behind = right ? -1 : 1;
  const lead = right ? center - lap / 2 + swum - lap : center + lap / 2 - swum;
  const y = horizon + 13;
  const wake = (x: number, size: number) => {
    ctx.fillStyle = "#fdeef0";
    ctx.globalAlpha = 0.55;
    ctx.fillRect(Math.round(x), y, size, 1);
    ctx.globalAlpha = 1;
  };
  put(ctx, DUCK, lead, y + Math.round(Math.sin(time * 2) * 0.6), right);
  wake(lead + (right ? -9 : 3), 7);
  for (let i = 1; i <= 4; i++) {
    // The last one keeps falling behind, and then hurries to catch up
    const late = i === 4 ? 3 + Math.sin(time * 0.7) * 3 : 0;
    const x = lead + behind * (6 + i * 7 + late);
    const bob = Math.round(Math.sin(time * 4 + i * 1.9) * 0.6);
    put(ctx, DUCKLING, x, y + bob, right);
    wake(x + (right ? -4 : 1), 3);
  }
}

/** Seven geese in a V, now and then. */
function geese(ctx: CanvasRenderingContext2D, place: Place, time: number) {
  const { width, horizon } = place;
  const lead = width + 24 - ((time - 3) % 36) * 24;
  if (time < 3) return;
  const height = Math.max(34, horizon * 0.42);
  for (let i = -3; i <= 3; i++) {
    const back = Math.abs(i);
    const flap = [0, 1, 2, 1][Math.floor(time * 7 + back * 1.4) % 4];
    const y = height + i * 5 + Math.sin(time * 1.6 + back) * 1.2;
    put(ctx, GOOSE[flap], lead + back * 11, y);
  }
}

/** Grazes, and looks up when something splashes. */
function deer(
  ctx: CanvasRenderingContext2D,
  { center, horizon }: Place,
  time: number,
  alarmed: boolean,
) {
  const grazing = time % 13 > 4 && !alarmed;
  put(ctx, grazing ? DEER_GRAZING : DEER, center - 72, horizon - 3);
}

/** Listens for mice under the snow, dives in after one, and trots off. */
function fox(ctx: CanvasRenderingContext2D, place: Place, time: number) {
  const { width, center, horizon } = place;
  const ground = horizon - 3;
  const home = center - 58;
  const hole = home - 20;
  const outside = center - width / 2 - 14;
  const step = FOX_WALKING[Math.floor(time * 7) % 2];
  let t = time % 26;
  if (t < 6) return put(ctx, FOX_SITTING, home, ground);
  t -= 6;
  if (t < 0.7) {
    const leap = t / 0.7;
    const y = ground - Math.sin(leap * Math.PI) * 13;
    const sprite = leap < 0.75 ? FOX_LEAPING : FOX_DIVING;
    return put(ctx, sprite, home + (hole - home) * leap, y);
  }
  t -= 0.7;
  if (t < 2.3) {
    const wriggle = Math.floor(t * 8) % 2;
    put(ctx, FOX_DIVING, hole + wriggle, ground + 1);
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 7; i++) {
      const age = (t * 1.7 + i / 7) % 1;
      const x = hole - 3 + (i - 3) * 3 * age;
      const y = ground - Math.sin(age * Math.PI) * (4 + (i % 3) * 2);
      ctx.fillRect(Math.round(x), Math.round(y), 1 + (i % 2), 1);
    }
    return;
  }
  t -= 2.3;
  if (t < 1.5) return put(ctx, FOX_SITTING, hole, ground);
  t -= 1.5;
  if (t < 6) {
    return put(ctx, step, hole + (outside - hole) * (t / 6), ground);
  }
  t -= 8;
  if (t < 0) return;
  put(ctx, step, outside + (home - outside) * (t / 7.5), ground, true);
}

/** The animals around the lake. They change with the season. */
export class Wildlife {
  private flies: (Spot & { goal: Spot; rest: number; perched: boolean })[] = [];

  draw(
    ctx: CanvasRenderingContext2D,
    place: Place,
    season: Season,
    time: number,
    alarmed: boolean,
  ) {
    if (season === "spring") ducks(ctx, place, time);
    if (season === "fall") {
      geese(ctx, place, time);
      deer(ctx, place, time, alarmed);
    }
    if (season === "winter") fox(ctx, place, time);
  }

  /**
   * Dragonflies dart, and then hover. The first one likes to sit on the end of
   * a rod that isn't moving.
   */
  drawFlies(
    ctx: CanvasRenderingContext2D,
    { center, horizon }: Place,
    dt: number,
    rodTip: Spot | null,
  ) {
    const homes = [
      { x: center + 20, y: horizon - 2 },
      { x: center - 66, y: horizon + 5 },
      { x: center + 76, y: horizon + 9 },
    ];
    if (this.flies.length === 0) {
      this.flies = homes.map((home, i) => ({
        ...home,
        goal: home,
        rest: 1 + i,
        perched: false,
      }));
    }
    this.flies.forEach((fly, i) => {
      const home = homes[i];
      fly.rest -= dt;
      if (fly.perched && !rodTip) fly.rest = 0;
      if (fly.rest <= 0) {
        fly.perched = i === 0 && !!rodTip && !fly.perched;
        fly.rest = fly.perched ? 5 : 0.7 + Math.random() * 1.6;
        fly.goal = {
          x: home.x + (Math.random() - 0.5) * 56,
          y: home.y + (Math.random() - 0.5) * 22,
        };
      }
      const goal =
        fly.perched && rodTip ? { x: rodTip.x, y: rodTip.y + 3 } : fly.goal;
      const near = Math.min(1, dt * 7);
      fly.x += (goal.x - fly.x) * near;
      fly.y += (goal.y - fly.y) * near;
      const landed =
        fly.perched && Math.hypot(goal.x - fly.x, goal.y - fly.y) < 1;
      const wings = landed ? 0 : Math.floor(performance.now() / 45) % 2;
      put(ctx, DRAGONFLY[wings], fly.x, fly.y, fly.goal.x > home.x);
    });
  }
}
