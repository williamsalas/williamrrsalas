import { Sprite } from "./sprites.ts";

/** Only the letters that the two lines need. */
const BIG: Record<string, string[]> = {
  W: [
    "XX......XX",
    "XX......XX",
    "XX......XX",
    "XX......XX",
    "XX..XX..XX",
    "XX..XX..XX",
    "XX.XXXX.XX",
    "XXXX..XXXX",
    "XXX....XXX",
    "XX......XX",
  ],
  I: [
    "XXXX",
    "XXXX",
    ".XX.",
    ".XX.",
    ".XX.",
    ".XX.",
    ".XX.",
    ".XX.",
    "XXXX",
    "XXXX",
  ],
  L: [
    "XX.....",
    "XX.....",
    "XX.....",
    "XX.....",
    "XX.....",
    "XX.....",
    "XX.....",
    "XX.....",
    "XXXXXXX",
    "XXXXXXX",
  ],
  A: [
    "..XXXX..",
    ".XXXXXX.",
    "XXX..XXX",
    "XX....XX",
    "XX....XX",
    "XXXXXXXX",
    "XXXXXXXX",
    "XX....XX",
    "XX....XX",
    "XX....XX",
  ],
  M: [
    "XX......XX",
    "XXX....XXX",
    "XXXX..XXXX",
    "XXXXXXXXXX",
    "XX.XXXX.XX",
    "XX..XX..XX",
    "XX......XX",
    "XX......XX",
    "XX......XX",
    "XX......XX",
  ],
  S: [
    ".XXXXXX.",
    "XXXXXXXX",
    "XX....XX",
    "XX......",
    "XXXXXXX.",
    ".XXXXXXX",
    "......XX",
    "XX....XX",
    "XXXXXXXX",
    ".XXXXXX.",
  ],
};

const SMALL: Record<string, string[]> = {
  S: [".XXX", "X...", ".XX.", "...X", "XXX."],
  O: [".XX.", "X..X", "X..X", "X..X", ".XX."],
  F: ["XXXX", "X...", "XXX.", "X...", "X..."],
  T: ["XXXXX", "..X..", "..X..", "..X..", "..X.."],
  W: ["X...X", "X...X", "X.X.X", "X.X.X", ".X.X."],
  A: [".XX.", "X..X", "XXXX", "X..X", "X..X"],
  R: ["XXX.", "X..X", "XXX.", "X.X.", "X..X"],
  E: ["XXXX", "X...", "XXX.", "X...", "XXXX"],
  D: ["XXX.", "X..X", "X..X", "X..X", "XXX."],
  V: ["X...X", "X...X", "X...X", ".X.X.", "..X.."],
  L: ["X...", "X...", "X...", "X...", "XXXX"],
  P: ["XXX.", "X..X", "XXX.", "X...", "X..."],
};

const INK = "#2f1f17";

function measure(text: string, font: Record<string, string[]>, space: number) {
  let width = 0;
  for (const letter of text) width += (font[letter]?.[0].length ?? space) + 1;
  return width - 1;
}

/** The name and job over the lake, like a game's title screen. */
export function titleSprite(): Sprite {
  const name = "WILLIAM SALAS";
  const job = "SOFTWARE DEVELOPER";
  const nameWidth = measure(name, BIG, 5);
  const jobWidth = measure(job, SMALL, 3);
  const sprite = new Sprite(nameWidth + 2, 23);

  function write(
    text: string,
    font: Record<string, string[]>,
    space: number,
    left: number,
    top: number,
    color: (y: number) => string,
  ) {
    for (const letter of text) {
      const rows = font[letter];
      rows?.forEach((row, y) => {
        [...row].forEach((pixel, x) => {
          if (pixel === "X") sprite.set(left + x, top + y, color(y));
        });
      });
      left += (rows?.[0].length ?? space) + 1;
    }
  }

  // Lit from above, like everything else
  write(name, BIG, 5, 1, 1, (y) =>
    y < 1 ? "#ffffff" : y < 6 ? "#fbeec9" : "#f0c64c",
  );
  sprite.outline(INK);
  // Too small to read against the trees without a plate behind it
  const left = 1 + Math.round((nameWidth - jobWidth) / 2);
  sprite.rect(left - 3, 14, jobWidth + 6, 9, INK);
  write(job, SMALL, 3, left, 16, () => "#fbeec9");
  return sprite;
}
