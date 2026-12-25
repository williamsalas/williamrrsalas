import type { AchievementId } from "./achievements.ts";
import { SHINY_COLORS } from "./shiny.ts";
import type { Variant } from "./species.ts";

/**
 * All of the pixel art, drawn in code so there are no images to download.
 * Every sprite faces left.
 */
export class Sprite {
  readonly width: number;
  readonly height: number;
  private pixels: (string | null)[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = new Array(width * height).fill(null);
  }

  get(x: number, y: number): string | null {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.pixels[y * this.width + x];
  }

  set(x: number, y: number, color: string | null) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.pixels[y * this.width + x] = color;
  }

  /** Paints a list of [x, y] pixels. */
  dots(color: string, points: [number, number][]) {
    for (const [x, y] of points) this.set(x, y, color);
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
    }
  }

  /** Fills a polygon. The color can depend on the position. */
  poly(
    points: [number, number][],
    color: string | ((x: number, y: number) => string),
  ) {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i];
          const [xj, yj] = points[j];
          if (
            yi > y + 0.01 !== yj > y + 0.01 &&
            x < ((xj - xi) * (y + 0.01 - yi)) / (yj - yi) + xi
          ) {
            inside = !inside;
          }
        }
        if (inside) {
          this.set(x, y, typeof color === "string" ? color : color(x, y));
        }
      }
    }
  }

  /** Adds a dark edge around everything painted so far. */
  outline(color: string) {
    const edge: [number, number][] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y)) continue;
        if (
          this.get(x - 1, y) ||
          this.get(x + 1, y) ||
          this.get(x, y - 1) ||
          this.get(x, y + 1)
        ) {
          edge.push([x, y]);
        }
      }
    }
    this.dots(color, edge);
  }

  toCanvas(tint?: string): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext("2d")!;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const color = this.get(x, y);
        if (!color) continue;
        ctx.fillStyle = tint ?? color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return canvas;
  }
}

/** Reads a sprite from rows of letters. Letters not in the palette are empty. */
export function fromRows(
  rows: string[],
  palette: Record<string, string>,
): Sprite {
  const width = Math.max(...rows.map((row) => row.length));
  const sprite = new Sprite(width, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => sprite.set(x, y, palette[letter] ?? null));
  });
  return sprite;
}

function interpolate(values: number[], t: number): number {
  const at = t * (values.length - 1);
  const i = Math.min(values.length - 2, Math.floor(at));
  const f = (1 - Math.cos((at - i) * Math.PI)) / 2;
  return values[i] * (1 - f) + values[i + 1] * f;
}

interface Body {
  from: number;
  to: number;
  /** The row that the heights are measured from. */
  center: number;
  /** Heights above and below the center, evenly spaced from nose to tail. */
  up: number[];
  down: number[];
  /** Colors from the back to the belly. */
  bands: string[];
}

function paintBody(sprite: Sprite, body: Body) {
  const { from, to, center, up, down, bands } = body;
  for (let x = from; x <= to; x++) {
    const t = (x - from) / (to - from);
    const top = Math.round(center - interpolate(up, t));
    const bottom = Math.round(center + interpolate(down, t));
    for (let y = top; y <= bottom; y++) {
      const v = (y - top + 0.5) / (bottom - top + 1);
      // Dither where two bands meet
      const nudge = (x + y) % 2 === 0 ? 0.05 : -0.05;
      const band = Math.floor((v + nudge) * bands.length);
      sprite.set(x, y, bands[Math.min(bands.length - 1, Math.max(0, band))]);
    }
  }
}

const INK = "#2a1d1a";

function redSnapper(): Sprite {
  const s = new Sprite(35, 20);
  const red = "#c5301f";
  const dark = "#8f1f1a";
  s.poly(
    [
      [26, 9],
      [33, 3],
      [31, 10],
      [33, 18],
      [26, 12],
    ],
    (x) => (x > 30 ? dark : red),
  );
  // The spines along its back
  s.poly(
    [
      [8, 5],
      [11, 1],
      [18, 2],
      [25, 6],
      [24, 8],
    ],
    (x) => (x % 2 === 0 ? dark : "#e2583c"),
  );
  s.poly(
    [
      [18, 15],
      [23, 14],
      [23, 18],
    ],
    dark,
  );
  paintBody(s, {
    from: 2,
    to: 28,
    center: 11,
    up: [1, 6, 6, 4, 1.4],
    down: [1.6, 4.4, 4.8, 3.4, 1.2],
    bands: [red, "#d9452f", "#e8694d", "#f3a184", "#fbe3d3"],
  });
  s.poly(
    [
      [13, 11],
      [19, 12],
      [15, 16],
    ],
    dark,
  );
  // Gill cover
  s.dots(dark, [
    [11, 8],
    [12, 9],
    [12, 10],
    [12, 11],
    [11, 12],
  ]);
  s.dots("#fff3d6", [
    [6, 8],
    [7, 8],
    [6, 9],
  ]);
  s.dots(INK, [
    [7, 9],
    [3, 13],
    [4, 13],
    [5, 13],
  ]);
  s.outline(INK);
  return s;
}

/** Scrambled blocks in the shape of a backward L, with some fish left in it. */
function missingNoFish(): Sprite {
  const s = new Sprite(32, 27);
  const colors = ["#f3eef7", "#cbb8dc", "#8f7aa8", "#4b3f5e", "#f3eef7"];
  function scramble(x: number, y: number) {
    const block = (Math.floor(x / 3) * 7 + Math.floor(y / 2) * 13) % 11;
    const bit = (x * 5 + y * 3 + block) % 4;
    return colors[(block + (bit === 0 ? 1 : 0)) % colors.length];
  }
  for (let y = 1; y < 26; y++) {
    for (let x = 1; x < 24; x++) {
      if (y >= 14 || x >= 12) s.set(x, y, scramble(x, y));
    }
  }
  // Rows of tiles that ended up in the wrong place
  s.rect(14, 4, 6, 2, "#e8895f");
  s.rect(17, 10, 7, 1, "#4b3f5e");
  s.rect(9, 20, 8, 2, "#e8895f");
  s.rect(3, 23, 5, 1, "#f3eef7");
  s.poly(
    [
      [23, 17],
      [31, 11],
      [28, 18],
      [31, 25],
      [23, 21],
    ],
    scramble,
  );
  s.rect(4, 16, 4, 4, "#ffffff");
  s.rect(5, 17, 2, 2, INK);
  s.outline(INK);
  return s;
}

function bluegill(): Sprite {
  const s = new Sprite(24, 18);
  s.poly(
    [
      [17, 8],
      [22, 4],
      [21, 9],
      [22, 14],
      [17, 10],
    ],
    "#4c6b73",
  );
  s.poly(
    [
      [6, 4],
      [8, 1],
      [15, 2],
      [17, 6],
    ],
    "#3d5660",
  );
  s.poly(
    [
      [10, 14],
      [16, 12],
      [15, 17],
    ],
    "#c9722f",
  );
  paintBody(s, {
    from: 1,
    to: 18,
    center: 9,
    up: [0, 4.5, 6, 4.5, 1],
    down: [1, 4.2, 5.4, 3.8, 1],
    bands: ["#3d5660", "#537f86", "#6b9a94", "#d98f3e", "#efb14f"],
  });
  for (const x of [8, 11, 14]) {
    for (let y = 5; y < 11; y++) if (y % 2) s.set(x, y, "#3f636b");
  }
  s.dots("#1c2830", [
    [6, 8],
    [6, 9],
    [7, 8],
    [7, 9],
  ]);
  s.dots("#fff3d6", [[4, 7]]);
  s.dots(INK, [
    [4, 8],
    [1, 10],
    [2, 10],
  ]);
  s.outline(INK);
  return s;
}

function raiderSwordfish(): Sprite {
  const s = new Sprite(42, 23);
  const black = "#14161d";
  const navy = "#1d4f86";
  const blue = "#2f7cc0";
  // Tail
  s.poly(
    [
      [32, 13],
      [40, 5],
      [37, 14],
      [40, 22],
      [32, 15],
    ],
    (x) => (x > 36 ? navy : blue),
  );
  s.poly(
    [
      [19, 17],
      [25, 17],
      [27, 22],
    ],
    navy,
  );
  paintBody(s, {
    from: 12,
    to: 34,
    center: 13,
    up: [2, 4.4, 4, 2.6, 1],
    down: [2, 4, 4.4, 2.8, 1],
    bands: [blue, "#4a97d3", "#86c1ec", "#d3ebf9"],
  });
  // The cape is tied at the neck and flies out behind it
  s.poly(
    [
      [19, 8],
      [24, 5],
      [29, 4],
      [33, 1],
      [32, 5],
      [34, 7],
      [29, 9],
      [21, 12],
    ],
    (x, y) => ((x + y * 3) % 11 < 2 ? black : navy),
  );
  s.rect(19, 9, 2, 7, navy);
  s.rect(19, 13, 2, 2, "#86c1ec");
  // A sword for a bill, with a guard where it meets the face
  s.rect(1, 13, 10, 1, "#eef7fc");
  s.rect(3, 14, 8, 1, "#8fbfe4");
  s.rect(10, 11, 2, 6, blue);
  s.rect(10, 11, 1, 6, "#86c1ec");
  // Mask
  s.rect(12, 10, 7, 3, black);
  s.dots("#ffffff", [
    [14, 11],
    [15, 11],
  ]);
  s.dots(blue, [[14, 11]]);
  // Hat
  s.rect(9, 8, 15, 1, black);
  s.rect(8, 7, 2, 1, black);
  s.rect(23, 7, 2, 1, black);
  s.rect(13, 3, 7, 5, black);
  s.rect(13, 6, 7, 1, blue);
  s.rect(14, 3, 4, 1, "#3b4150");
  s.dots(INK, [
    [13, 16],
    [14, 16],
  ]);
  s.outline(INK);
  return s;
}

function tutorTuna(): Sprite {
  const s = new Sprite(35, 20);
  const back = "#33435f";
  const yellow = "#f0b93a";
  s.poly(
    [
      [26, 9],
      [33, 1],
      [31, 10],
      [33, 19],
      [26, 11],
    ],
    (x) => (x > 30 ? back : "#566a8a"),
  );
  s.poly(
    [
      [14, 5],
      [19, 0],
      [20, 5],
    ],
    back,
  );
  s.poly(
    [
      [16, 14],
      [21, 14],
      [22, 19],
    ],
    yellow,
  );
  paintBody(s, {
    from: 2,
    to: 28,
    center: 10,
    up: [1, 5.4, 6, 4, 1],
    down: [1, 4.6, 5.4, 3.4, 1],
    bands: [back, "#4b5f80", "#9fb2c0", "#d9e2e4", "#f3f1e6"],
  });
  // The small fins that run down to a tuna's tail
  s.dots(yellow, [
    [22, 5],
    [24, 6],
    [26, 7],
    [23, 15],
    [25, 14],
    [27, 13],
  ]);
  // A pencil, tucked behind the fin
  s.rect(13, 11, 9, 1, "#ffd45c");
  s.rect(13, 12, 9, 1, "#e0a02e");
  s.rect(11, 11, 2, 2, "#f0d6a8");
  s.dots(INK, [
    [10, 12],
    [11, 12],
    [11, 13],
  ]);
  s.rect(22, 11, 1, 2, "#b9c2c6");
  s.rect(23, 11, 3, 2, "#e8737f");
  s.poly(
    [
      [16, 10],
      [19, 10],
      [21, 15],
      [18, 15],
    ],
    back,
  );
  // Round brass glasses
  const brass = "#e9b44c";
  s.rect(5, 4, 5, 7, brass);
  s.rect(4, 5, 7, 5, brass);
  s.rect(5, 5, 5, 5, "#ffffff");
  s.rect(6, 7, 2, 2, INK);
  s.rect(11, 7, 4, 1, brass);
  s.rect(3, 7, 1, 1, brass);
  s.dots(INK, [
    [3, 12],
    [4, 12],
    [5, 13],
  ]);
  s.outline(INK);
  return s;
}

function dolphinFish(): Sprite {
  const s = new Sprite(42, 22);
  const back = "#5b7f91";
  s.poly(
    [
      [33, 9],
      [40, 2],
      [39, 10],
      [41, 18],
      [33, 12],
    ],
    (x) => (x > 37 ? "#3e6375" : back),
  );
  s.poly(
    [
      [17, 5],
      [24, 0],
      [25, 5],
    ],
    "#3e6375",
  );
  s.poly(
    [
      [14, 14],
      [20, 14],
      [21, 20],
    ],
    "#3e6375",
  );
  paintBody(s, {
    from: 6,
    to: 34,
    center: 10,
    up: [1, 6, 6, 4.6, 1],
    down: [2, 4.4, 5, 3.4, 1.4],
    bands: [back, "#6f95a3", "#8fb2b8", "#e9e0cc", "#f7f0dd"],
  });
  s.rect(1, 10, 7, 2, "#8fb2b8");
  s.rect(2, 12, 6, 1, "#f7f0dd");
  // Scales, so nobody mistakes it for a dolphin
  for (let x = 20; x < 32; x += 3) {
    s.dots("#4a7082", [
      [x, 8],
      [x + 1, 9],
      [x, 10],
      [x + 1, 6],
    ]);
  }
  s.dots(INK, [
    [2, 12],
    [3, 12],
    [4, 12],
    [5, 12],
    [6, 12],
    [7, 12],
    [8, 13],
    [11, 9],
    [11, 10],
  ]);
  s.dots("#fff3d6", [[10, 9]]);
  s.outline(INK);
  return s;
}

function goldfinSacks(): Sprite {
  const s = new Sprite(42, 26);
  const gold = "#e6b032";
  s.poly(
    [
      [29, 10],
      [40, 3],
      [36, 11],
      [40, 20],
      [29, 13],
    ],
    (x, y) => ((x + y) % 4 === 0 ? "#f7dd7a" : "#d9962a"),
  );
  s.poly(
    [
      [12, 6],
      [16, 1],
      [26, 3],
      [27, 8],
    ],
    (x) => (x % 3 === 0 ? "#f7dd7a" : "#d9962a"),
  );
  paintBody(s, {
    from: 2,
    to: 31,
    center: 11,
    up: [1, 5, 6.4, 5, 1],
    down: [2, 5, 6, 4, 1],
    bands: ["#c98a22", gold, "#f0c64c", "#f7dd7a", "#fdf0b8"],
  });
  for (let x = 13; x < 27; x += 3) {
    s.dots("#c98a22", [
      [x, 8],
      [x + 1, 11],
    ]);
  }
  s.dots("#fff8e0", [
    [6, 8],
    [7, 8],
    [6, 9],
  ]);
  s.dots(INK, [
    [7, 9],
    [2, 12],
    [3, 13],
    [4, 13],
  ]);
  // The sack
  s.poly(
    [
      [14, 15],
      [21, 15],
      [24, 19],
      [24, 23],
      [22, 25],
      [13, 25],
      [11, 23],
      [11, 19],
    ],
    (x) => (x > 20 ? "#7d5a36" : "#a07a4a"),
  );
  s.rect(14, 15, 7, 1, "#5b3f25");
  s.dots("#f7dd7a", [
    [17, 17],
    [16, 18],
    [17, 18],
    [18, 18],
    [16, 19],
    [17, 20],
    [18, 21],
    [16, 22],
    [17, 22],
    [18, 22],
    [17, 23],
  ]);
  s.outline(INK);
  return s;
}

function rocketFish(): Sprite {
  const s = new Sprite(46, 20);
  const red = "#b8372e";
  s.poly(
    [
      [34, 6],
      [40, 4],
      [38, 7],
      [45, 9],
      [38, 12],
      [40, 15],
      [34, 13],
    ],
    "#e8892b",
  );
  s.poly(
    [
      [34, 7],
      [40, 9],
      [34, 12],
    ],
    "#f9dd7c",
  );
  s.poly(
    [
      [23, 5],
      [31, 0],
      [34, 0],
      [32, 7],
    ],
    red,
  );
  s.poly(
    [
      [23, 13],
      [32, 12],
      [34, 19],
      [31, 19],
    ],
    "#8f2a26",
  );
  paintBody(s, {
    from: 1,
    to: 33,
    center: 9,
    up: [0, 4.6, 5, 4.8, 3.4],
    down: [1, 4.6, 5.2, 4.8, 3.4],
    bands: ["#fbf3e0", "#f1e4c9", "#e3d0ac", "#c4ab84"],
  });
  for (let x = 1; x < 8; x++) {
    for (let y = 0; y < 20; y++) if (s.get(x, y)) s.set(x, y, red);
  }
  s.rect(31, 6, 3, 7, "#6b5a52");
  s.rect(21, 5, 1, 9, "#c4ab84");
  // The porthole is its eye
  s.poly(
    [
      [12, 5],
      [16, 5],
      [18, 7],
      [18, 11],
      [16, 12],
      [12, 12],
      [10, 10],
      [10, 7],
    ],
    "#6b5a52",
  );
  s.rect(12, 6, 4, 5, "#a9d3d0");
  s.rect(13, 7, 2, 3, INK);
  s.set(13, 7, "#fbf3e0");
  s.dots(INK, [
    [3, 11],
    [4, 12],
    [5, 12],
    [6, 12],
  ]);
  s.outline(INK);
  return s;
}

function rabidSquirrelFish(): Sprite {
  const s = new Sprite(56, 38);
  const fur = "#a8482a";
  const shade = "#83351f";
  const light = "#cf6f3a";
  // A squirrel's tail: up along the back, then curling out at the top
  s.poly(
    [
      [37, 24],
      [38, 17],
      [41, 13],
      [39, 11],
      [41, 8],
      [39, 6],
      [42, 4],
      [42, 1],
      [46, 2],
      [48, 0],
      [51, 2],
      [54, 3],
      [53, 6],
      [55, 9],
      [52, 11],
      [49, 10],
      [48, 13],
      [51, 16],
      [48, 18],
      [48, 22],
      [44, 23],
      [42, 26],
    ],
    (x, y) => {
      // Lighter hair along the middle of the tail
      const middle = y < 9 ? 47 : 45 - (y - 9) * 0.3;
      const from = Math.abs(x - middle) + ((x * 3 + y * 5) % 4) * 0.6;
      return from < 2 ? "#e8b98a" : from < 4 ? light : fur;
    },
  );
  // Ears with tufts
  s.poly(
    [
      [11, 12],
      [10, 3],
      [17, 10],
    ],
    fur,
  );
  s.poly(
    [
      [17, 11],
      [19, 3],
      [23, 11],
    ],
    shade,
  );
  s.dots("#e9a27a", [
    [12, 8],
    [12, 9],
    [13, 10],
  ]);
  // Fins
  s.poly(
    [
      [24, 12],
      [28, 6],
      [31, 9],
      [34, 15],
    ],
    "#d9962a",
  );
  s.poly(
    [
      [19, 27],
      [26, 28],
      [27, 36],
      [22, 33],
    ],
    "#d9962a",
  );
  s.poly(
    [
      [31, 27],
      [36, 25],
      [38, 32],
    ],
    "#d9962a",
  );
  paintBody(s, {
    from: 3,
    to: 42,
    center: 19,
    up: [2, 8.6, 9, 7, 2],
    down: [4, 9, 9.4, 7.4, 3],
    bands: [shade, fur, light, "#e8b98a", "#f7e3c0"],
  });
  // Scales
  for (let x = 23; x < 39; x += 4) {
    s.dots(shade, [
      [x, 16],
      [x + 1, 17],
      [x + 2, 16],
      [x + 2, 20],
      [x + 3, 21],
      [x + 4, 20],
    ]);
  }
  // Wild eyes, one bigger than the other
  s.rect(12, 14, 5, 5, "#fff8e0");
  s.rect(7, 14, 3, 4, "#fff8e0");
  s.rect(14, 16, 2, 2, "#c22a1e");
  s.set(8, 15, "#c22a1e");
  s.rect(11, 13, 6, 1, INK);
  s.rect(7, 13, 3, 1, INK);
  s.dots(INK, [
    [2, 18],
    [3, 18],
    [3, 19],
    [2, 19],
  ]);
  // Teeth and foam
  s.rect(5, 23, 9, 2, INK);
  s.rect(6, 23, 2, 3, "#fff8e0");
  s.rect(9, 23, 2, 3, "#fff8e0");
  s.outline(INK);
  s.rect(3, 25, 3, 2, "#ffffff");
  s.rect(4, 27, 2, 2, "#e6f0ee");
  s.rect(11, 25, 4, 2, "#ffffff");
  s.rect(12, 27, 2, 3, "#e6f0ee");
  s.dots("#ffffff", [
    [8, 27],
    [5, 31],
    [12, 32],
  ]);
  return s;
}

export const FISH_SPRITES: Record<string, Sprite> = {
  "red-snapper": redSnapper(),
  bluegill: bluegill(),
  "raider-swordfish": raiderSwordfish(),
  "tutor-tuna": tutorTuna(),
  "dolphin-fish": dolphinFish(),
  "goldfin-sacks": goldfinSacks(),
  "rocket-fish": rocketFish(),
  "rabid-squirrel-fish": rabidSquirrelFish(),
  "missingno-fish": missingNoFish(),
};

/** From 0 to 1, as bright as it looks. */
function brightness(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
}

/**
 * A copy in other colors, from dark to light. Uses all of them, however dark
 * or light the fish is. The outline stays.
 */
function recolor(sprite: Sprite, colors: string[]): Sprite {
  const copy = new Sprite(sprite.width, sprite.height);
  const painted: [x: number, y: number, light: number][] = [];
  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const color = sprite.get(x, y);
      if (color === INK) copy.set(x, y, INK);
      else if (color) painted.push([x, y, brightness(color)]);
    }
  }
  const lights = painted.map(([, , light]) => light);
  const darkest = Math.min(...lights);
  const range = Math.max(...lights) - darkest || 1;
  for (const [x, y, light] of painted) {
    const share = (light - darkest) / range;
    copy.set(x, y, colors[Math.round(share * (colors.length - 1))]);
  }
  return copy;
}

/** A copy where only the given colors change, as old: new. */
function repaint(sprite: Sprite, colors: Record<string, string>): Sprite {
  const copy = new Sprite(sprite.width, sprite.height);
  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const color = sprite.get(x, y);
      if (color) copy.set(x, y, colors[color] ?? color);
    }
  }
  return copy;
}

const GOLD = ["#a85f14", "#dd8f14", "#f8b81c", "#ffd52e", "#ffee74", "#fffdea"];

export const VARIANT_SPRITES: Record<Variant, Record<string, Sprite>> = {
  golden: Object.fromEntries(
    Object.entries(FISH_SPRITES).map(([id, sprite]) => [
      id,
      recolor(sprite, GOLD),
    ]),
  ),
  shiny: Object.fromEntries(
    Object.entries(FISH_SPRITES).map(([id, sprite]) => [
      id,
      repaint(sprite, SHINY_COLORS[id]),
    ]),
  ),
};

/** Stuck on a compendium entry once that variant has been caught. */
export const STICKERS: Record<Variant, Sprite> = {
  golden: fromRows(
    [
      ".......w.......",
      "......wyw......",
      "......wyw......",
      ".....wyyyw.....",
      "wwwwwwyyywwwwww",
      "wyyyyylyyyyyyow",
      ".wyyylllyyyoow.",
      "..wyyylyyyyow..",
      "...wyyyyyyow...",
      "...wyyyyyyow...",
      "..wyyyyyyyyow..",
      "..wyyyywyyyow..",
      ".wyyyww.wwyoow.",
      ".wyww.....wwow.",
      ".ww.........ww.",
    ],
    { w: "#ffffff", y: "#f7c42e", l: "#fffbe0", o: "#c9851c" },
  ),
  shiny: fromRows(
    [
      "............w..",
      "...........wpw.",
      "......w...wpqpw",
      ".....wbw...wpw.",
      ".....wbw....w..",
      ".....wbw.......",
      "....wbcbw......",
      ".wwwbclcbwww...",
      "wbbbclllcbbbw..",
      ".wwwbclcbwww...",
      "....wbcbw......",
      ".....wbw.......",
      ".....wbw.......",
      ".....wbw.......",
      "......w........",
    ],
    {
      w: "#ffffff",
      b: "#2fb8e6",
      c: "#7fdcf5",
      l: "#e8fbff",
      p: "#ff6fb5",
      q: "#ffe6f2",
    },
  ),
};

const COLLIE = {
  s: "#b06a2c",
  S: "#7a431d",
  D: "#432616",
  l: "#d6964b",
  w: "#fdf4e1",
  W: "#d9c6a6",
  /** An edge around the white fur, so it stands out against snow. */
  o: "#a8743f",
  k: "#1f1512",
  p: "#e8788a",
};

const COLLIE_EARS = [
  ".........SD.SD...",
  "........SsDSssD..",
  "........DDssDDs..",
  ".....owwssssssS..",
];
const COLLIE_EYES = [".....lwskkssssSS.", "...llwwsksssssSSo"];
const COLLIE_CHEEKS = [
  ".lllswwsssllsSSwo",
  "kslsswwwllllsSwwo",
  "kwwwwwwwwllssWwwo",
  ".wwwwwwwwwwWwwwww",
];
const COLLIE_CHIN = ["..ooooWWwwwwwwwww", ".......oWwwwwwwww"];

/** Folded ear tips, a long muzzle and a big white ruff make it a collie. */
export const COLLIE_HEAD = fromRows(
  [...COLLIE_EARS, ...COLLIE_EYES, ...COLLIE_CHEEKS, ...COLLIE_CHIN],
  COLLIE,
);

export const COLLIE_HEAD_BLINKING = fromRows(
  [
    ...COLLIE_EARS,
    ".....lwsssssssSS.",
    "...llwwDDDssssSSo",
    ...COLLIE_CHEEKS,
    ...COLLIE_CHIN,
  ],
  COLLIE,
);

export const COLLIE_HEAD_PANTING = fromRows(
  [
    ...COLLIE_EARS,
    ...COLLIE_EYES,
    ...COLLIE_CHEEKS,
    "..oppoWWwwwwwwwww",
    "...pp..oWwwwwwwww",
    "...pp............",
  ],
  COLLIE,
);

export const COLLIE_BODY = fromRows(
  [
    "......owwwwwwwwwo........",
    ".....owwwwwwwwwwwsS......",
    "....owwwwwwwwwwwwsSSD....",
    "....owwwwwwwwwwwWssSDD...",
    "...owwwwwwwwwwwwWssSSDD..",
    "...owwwwwwwwwwwWsssSSSDD.",
    "...owwwwwwWwwwwWsslssSSD.",
    "....owwwwwwWwwWsssllssSSD",
    "....owwwWwwwwwWssssllssSS",
    ".....owwwwwwwWsssssslsssS",
    "......owwwWwWssssssssssss",
    "......wwwwwWssssssssssssS",
    "......wwwwwwWsssssssssSS.",
    "......wwwwwwwwwwsssssSS..",
  ],
  COLLIE,
);

export const COLLIE_TAIL = fromRows(
  [
    ".......ww",
    "......www",
    ".....sww.",
    "...sssw..",
    "ssssss...",
    "sssss....",
    "SSS......",
  ],
  COLLIE,
);

export const COLLIE_TAIL_LOW = fromRows(
  [
    ".........",
    ".........",
    "ss.......",
    "sssss....",
    "ssssssww.",
    "SSssswwww",
    "..SSSwww.",
  ],
  COLLIE,
);

const FISHER_COLORS = {
  H: "#5e4326",
  h: "#8a673c",
  b: "#3a2718",
  d: "#3a241a",
  f: "#d29a6c",
  k: "#1f1512",
  r: "#a8432c",
  R: "#6e2a20",
  t: "#4a4a3c",
  T: "#37372d",
};

const FISHER_HEAD = [
  ".....HHHHHH.....",
  "....HhhhhhhH....",
  "....HhhhhhhH....",
  "....bbbbbbbb....",
  "..HhhhhhhhhhhH..",
  "....dfffffff....",
  "....ddffffkf....",
  "....ddffffff....",
  "....ddfffff.....",
];
const FISHER_LEGS = [
  "..tttttttttttt..",
  "..tttttttttttt..",
  "..TTTTTTTTTTTT..",
];

const FISHER_ROWS = [
  ...FISHER_HEAD,
  ".....dffff......",
  "....RrrrrrR.....",
  "...RrRrrRrrR....",
  "..rrrRrrRrrrr...",
  "..rRRRRRRRRRr...",
  "..rrrRrrRrrrrr..",
  "..rrrRrrRRrrrrr.",
  "..rRRRRRRrRRRrff",
  "..rrrRrrRrrrrrff",
  "..RrrRrrRrr.....",
  ...FISHER_LEGS,
];

/** Faces right, towards the rod, unlike the other sprites. */
export const FISHERMAN = fromRows(FISHER_ROWS, FISHER_COLORS);

export const FISHERMAN_BLINKING = fromRows(
  FISHER_ROWS.map((row, y) => (y === 6 ? row.replace("k", "f") : row)),
  FISHER_COLORS,
);

/** With the rod arm up, for a cast. */
export const FISHERMAN_CASTING = fromRows(
  [
    ...FISHER_HEAD,
    ".....dffff....ff",
    "....RrrrrrR..rff",
    "...RrRrrRrrRrrr.",
    "..rrrRrrRrrrrr..",
    "..rRRRRRRRRRR...",
    "..rrrRrrRrrr....",
    "..rrrRrrRrrr....",
    "..rRRRRRRRRr....",
    "..rrrRrrRrrr....",
    "..RrrRrrRrr.....",
    ...FISHER_LEGS,
  ],
  FISHER_COLORS,
);

/** Together with the cast, this makes a wave. */
export const FISHERMAN_WAVING = fromRows(
  [
    ...FISHER_HEAD.slice(0, 6),
    "....ddffffkf..ff",
    "....ddffffff..ff",
    "....ddfffff...rr",
    ".....dffff...rrr",
    "....RrrrrrR.rrr.",
    "...RrRrrRrrRrr..",
    "..rrrRrrRrrrr...",
    "..rRRRRRRRRR....",
    "..rrrRrrRrrr....",
    "..rrrRrrRrrr....",
    "..rRRRRRRRRr....",
    "..rrrRrrRrrr....",
    "..RrrRrrRrr.....",
    ...FISHER_LEGS,
  ],
  FISHER_COLORS,
);

/** With both arms up, to show off a catch. */
export const FISHERMAN_CHEERING = fromRows(
  [
    "ff...HHHHHH...ff",
    "ff..HhhhhhhH..ff",
    "rr..HhhhhhhH..rr",
    "rr..bbbbbbbb..rr",
    "RRHhhhhhhhhhhHRR",
    "rr..dfffffff..rr",
    "rr..ddffffkf..rr",
    "RR..ddffffff..RR",
    "rrr.ddfffff..rrr",
    ".rrr.dffff..rrr.",
    ".RRrRrrrrrRrrRR.",
    "..rrrRrrRrrrrr..",
    "...rrRrrRrrrr...",
    "..rRRRRRRRRRr...",
    "..rrrRrrRrrr....",
    "..rrrRrrRrrr....",
    "..rRRRRRRRRr....",
    "..rrrRrrRrrr....",
    "..RrrRrrRrr.....",
    ...FISHER_LEGS,
  ],
  FISHER_COLORS,
);

/** Worn by the collie in winter. The tip hangs over the back of the head. */
export const SANTA_HAT = fromRows(
  [
    ".....RRR.....",
    "...RrrrrRR...",
    "..RrrrrrrrRR.",
    "..rrrrrrRrrR.",
    ".rrrrrrrRRrww",
    ".rrrrrrrR.www",
    "wwwwwwwwwWWw.",
    "WwwwwwwwwW...",
  ],
  { r: "#d23b32", R: "#96231f", w: "#ffffff", W: "#cfdbe4" },
);

/** What the collie says. */
export const WOOF = fromRows(
  [
    ".kkkkkkkkkkkkkkkkkkkkkkkk.",
    "kwwwwwwwwwwwwwwwwwwwwwwwwk",
    "kwkwwwkwwkkwwwkkwwkkkwkwwk",
    "kwkwwwkwkwwkwkwwkwkwwwkwwk",
    "kwkwkwkwkwwkwkwwkwkkwwkwwk",
    "kwkkwkkwkwwkwkwwkwkwwwwwwk",
    "kwkwwwkwwkkwwwkkwwkwwwkwwk",
    "kwwwwwwwwwwwwwwwwwwwwwwwwk",
    ".kkkkkkkkkkkkkkkkkkwwkkkk.",
    "..................kwk.....",
    "...................k......",
  ],
  { k: INK, w: "#f2e6c4" },
);

const ICON_COLORS = {
  k: INK,
  p: "#c9527f",
  P: "#f7a8c0",
  y: "#e8a835",
  o: "#c9632a",
  b: "#4f86a8",
};

/** A worm on a hook, for the button that throws the bait. */
export const BAIT_ICON = fromRows(
  [
    "...kk......",
    "..k..k.....",
    "...kk..kkk.",
    "...k..kPPPk",
    "...k..kPkPk",
    "...k..kpppk",
    "...k..kppk.",
    "kk.kkkpppk.",
    "kPkPPppppk.",
    ".kppppppk..",
    "..kkkkkk...",
  ],
  ICON_COLORS,
);

const SOUND_COLORS = { k: INK, r: "#9c3a24" };

/** For the button that turns the sound on and off. */
export const SOUND_ICONS = {
  on: fromRows(
    [
      "...k...k.",
      "..kk....k",
      "kkkk.k..k",
      "kkkk..k.k",
      "kkkk..k.k",
      "kkkk..k.k",
      "kkkk.k..k",
      "..kk....k",
      "...k...k.",
    ],
    SOUND_COLORS,
  ),
  off: fromRows(
    [
      "...k.....",
      "..kk.....",
      "kkkkr...r",
      "kkkk.r.r.",
      "kkkk..r..",
      "kkkk.r.r.",
      "kkkkr...r",
      "..kk.....",
      "...k.....",
    ],
    SOUND_COLORS,
  ),
};

const TREASURE_COLORS = {
  k: INK,
  w: "#a9632c",
  d: "#5b3a24",
  y: "#f3b826",
  Y: "#fff0a8",
};

/** For the button that shows the treasure in the aquarium. */
export const TREASURE_ICONS = {
  on: fromRows(
    [
      ".kkkkkkk.",
      "kwwwwwwwk",
      "kdddYdddk",
      "kdyyyYydk",
      "kyYyyyyyk",
      "kkkkykkkk",
      "kwwkykwwk",
      "kwwwwwwwk",
      "kkkkkkkkk",
    ],
    TREASURE_COLORS,
  ),
  off: fromRows(
    [
      ".........",
      ".kkkkkkk.",
      "kwwwwwwwk",
      "kwwwwwwwk",
      "kkkkykkkk",
      "kwwkykwwk",
      "kwwwwwwwk",
      "kwwwwwwwk",
      "kkkkkkkkk",
    ],
    TREASURE_COLORS,
  ),
};

function trophy(y: string, l: string, o: string): Sprite {
  return fromRows(
    [
      "..kkkkkkkkk..",
      "kkkylyyyyokkk",
      "kykylyyyyokyk",
      "kykylyyyyokyk",
      "kkkylyyyyokkk",
      "..kylyyyyok..",
      "...kyyyyok...",
      "....kyyok....",
      ".....kyk.....",
      ".....kyk.....",
      "....kyyok....",
      "...kyyyyok...",
      "...kkkkkkk...",
    ],
    { k: INK, y, l, o },
  );
}

/** The pictures of the achievements in the compendium. */
export const TROPHIES: Record<AchievementId, Sprite> = {
  compendium: trophy("#c9743a", "#f0b07a", "#8a4a22"),
  golden: trophy("#f7c42e", "#fffbe0", "#c9851c"),
  shiny: trophy("#7fdcf5", "#e8fbff", "#ff6fb5"),
  "golden-aquarium": TREASURE_ICONS.on,
};

/** The fisherman from the front, for the button that says who he is. */
export const FACE_ICON = fromRows(
  [
    "..hhhhh..",
    "..hhhhh..",
    "..bbbbb..",
    "HHHHHHHHH",
    "..dfffd..",
    "..fkfkf..",
    "..fffff..",
    "...fff...",
    ".rrRrRrr.",
  ],
  FISHER_COLORS,
);

const LINK_COLORS = { k: INK, w: "#fff8e6", b: "#3f7ba6", r: "#9c3a24" };

/** For the links on the hi card. */
export const LINK_ICONS = {
  github: fromRows(
    [
      "....kkkkk....",
      "..kkkkkkkkk..",
      ".kk.kkkkk.kk.",
      ".kk..kkk..kk.",
      "kkk.......kkk",
      "kkk.......kkk",
      "kkk.......kkk",
      "kkk.......kkk",
      "k.kk.....kkkk",
      ".k.kk...kkkk.",
      ".kk.....kkkk.",
      "..kkk...kkk..",
      "....k...k....",
    ],
    LINK_COLORS,
  ),
  linkedin: fromRows(
    [
      ".bbbbbbbbbbb.",
      "bbbbbbbbbbbbb",
      "bbwwbbbbbbbbb",
      "bbwwbbbbbbbbb",
      "bbbbbbbbbbbbb",
      "bbwwbwwwwwbbb",
      "bbwwbwwwwwwbb",
      "bbwwbwwbbwwbb",
      "bbwwbwwbbwwbb",
      "bbwwbwwbbwwbb",
      "bbwwbwwbbwwbb",
      "bbbbbbbbbbbbb",
      ".bbbbbbbbbbb.",
    ],
    LINK_COLORS,
  ),
  // The empty rows make it as tall as the others
  email: fromRows(
    [
      "...............",
      "kkkkkkkkkkkkkkk",
      "kkwwwwwwwwwwwkk",
      "kwkwwwwwwwwwkwk",
      "kwwkwwwwwwwkwwk",
      "kwwwkkrrrkkwwwk",
      "kwwwwkrrrkwwwwk",
      "kwwwwwrrrwwwwwk",
      "kwwwwwwwwwwwwwk",
      "kwwwwwwwwwwwwwk",
      "kwwwwwwwwwwwwwk",
      "kkkkkkkkkkkkkkk",
      "...............",
    ],
    LINK_COLORS,
  ),
};

/** One for each season, for the button that changes it. */
export const SEASON_ICONS = {
  spring: fromRows(
    [
      "...ppp...",
      "..pPPPp..",
      ".pppPppp.",
      "pPPpypPPp",
      "pPPyyyPPp",
      ".ppPyPpp.",
      ".pPPpPPp.",
      ".pPPpPPp.",
      "..pp.pp..",
    ],
    ICON_COLORS,
  ),
  summer: fromRows(
    [
      "y...y...y",
      ".y.....y.",
      "...yyy...",
      "..yyyyy..",
      "y.yyyyy.y",
      "..yyyyy..",
      "...yyy...",
      ".y.....y.",
      "y...y...y",
    ],
    ICON_COLORS,
  ),
  fall: fromRows(
    [
      "......ooo",
      "...oooyo.",
      "..ooyyoo.",
      ".ooyoyoo.",
      ".oyoyooo.",
      ".ooyoooo.",
      ".oyoooo..",
      ".kooo....",
      "k........",
    ],
    ICON_COLORS,
  ),
  winter: fromRows(
    [
      "..b.b.b..",
      "...bbb...",
      "b...b...b",
      ".b..b..b.",
      "bbbbbbbbb",
      ".b..b..b.",
      "b...b...b",
      "...bbb...",
      "..b.b.b..",
    ],
    ICON_COLORS,
  ),
};
