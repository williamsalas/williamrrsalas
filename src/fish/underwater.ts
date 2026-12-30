import { ZONE } from "./game.ts";
import {
  clamp,
  fromRows,
  heightAt,
  mix,
  noise,
  Pixels,
  seededRandom,
  tone,
} from "./pixels.ts";
import type { Color, Point } from "./pixels.ts";

/** The colors below the waterline in a season. */
export interface Depths {
  /** From the surface down. */
  water: Color[];
  sunbeam: Color;
  /** What grows on the bed, from dark to light. */
  moss: Color[];
  /** The layers of the bed, from the top down. */
  ground: Color[];
  /** From dark to light. */
  stone: Color[];
  /** From dark to light. */
  weeds: Color[];
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** From -0.5 to 0.5, in the checked pattern used where two colors meet. */
export function dither(x: number, y: number): number {
  return BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
}

function stone(
  p: Pixels,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  colors: Color[],
) {
  for (let y = -Math.ceil(ry); y <= ry; y++) {
    for (let x = -Math.ceil(rx); x <= rx; x++) {
      const [nx, ny] = [x / (rx + 0.3), y / (ry + 0.3)];
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      const chip = noise((cx + x) / 2, (cy + y) / 2, 31) * 0.3;
      const light = 0.42 + nx * 0.25 - ny * 0.42 + chip - (d > 0.75 ? 0.12 : 0);
      p.set(cx + x, cy + y, tone(colors, clamp(light, 0, 0.99)));
    }
  }
}

const BURIED = {
  shell: fromRows(
    [
      "...lllll...",
      "..lmdmdml..",
      ".lmmllldml.",
      ".ldlmmdlml.",
      "lmmlmllmdl.",
      "ldmlmddlml.",
      "lmdlmmmlml.",
      ".lmdlllmdll",
      ".llmdmdmmml",
      "...llllllll",
    ],
    { l: 0xd9c49a, m: 0xa98f68, d: 0x6e5a42 },
  ),
  bones: fromRows(
    [
      "..........l.l.l......",
      ".llll....l.l.l.l...l.",
      "llkllll..l.l.l.l..ll.",
      "lllllllllllllllllll..",
      ".mmllll..m.m.m.m..mm.",
      "..mmm....m.m.m.m...m.",
      "..........m.m.m......",
    ],
    { l: 0xe0cfa8, m: 0xa3906c, k: 0x29231d },
  ),
  bone: fromRows(["ll......ll", "llllllllll", ".mmmmmmmm.", "mm......mm"], {
    l: 0xe0cfa8,
    m: 0xa3906c,
  }),
  chest: fromRows(
    [
      "...hhhhhhhhhh...",
      "..hbbbyybbbbbh..",
      ".hbbbbyybbbbbbh.",
      ".dddddyydddddd..",
      ".oggogyyggogog..",
      ".yyyyyyyyyyyyy..",
      ".bbbbykkybbbbb..",
      ".bbbbyyyybbbbb..",
      ".ddddddddddddd..",
      ".bbbbbyybbbbbb..",
      ".dddddyydddddd..",
    ],
    {
      h: 0xa9743f,
      b: 0x7d5030,
      d: 0x4a2d1e,
      y: 0xc9a040,
      g: 0xffe07a,
      o: 0xe8a835,
      k: 0x29180f,
    },
  ),
  boot: fromRows(
    [
      ".hbbbb...",
      ".hbbbd...",
      ".hbbbd...",
      ".hbbbd...",
      ".hbbbbbb.",
      "hbbbbbbbb",
      "ddddddddd",
      "kk..kkkkk",
    ],
    { h: 0x8a6a48, b: 0x5d4631, d: 0x3d2e22, k: 0x241b16 },
  ),
};

/** An old rowboat that never made it home. */
const WRECK = fromRows(
  [
    "...............................hh",
    "hh..........................hhhbd",
    "bbhhh...k.....k.........hhhhbbbd.",
    ".bbbbhhhkhhhhhkhhhhhhhhhbbbbddd..",
    ".dddbbbbbbbbbbbbbbbbbbbbbkkdbb...",
    "..bbdddddbbbbbbbbbbbbbddkkkbd....",
    "..dbbbbbbddddddddddddbbbkkbd.....",
    "...dddbbbbbbbbkkbbbbbbbbdd.......",
    ".....ddddbbbbbkkkbbbddddd........",
    "........ddddddddddddd............",
  ],
  { h: 0x9a8458, b: 0x6a5538, d: 0x453826, k: 0x1f2a26 },
);

/**
 * How deep the lake bed is. It rises in ledges next to the fishing zone, which
 * are `apart` further from the middle on wide screens.
 */
function bedDepth(offset: number, deepest: number, apart: number): number {
  const side = Math.max(0, Math.abs(offset) - apart) + (offset > 0 ? 6 : 0);
  const ledges: Point[] = [
    [0, deepest],
    [80, deepest - 1],
    [99, deepest * 0.66],
    [136, deepest * 0.61],
    [150, deepest * 0.33],
    [196, deepest * 0.29],
    [216, 15],
    [420, 10],
  ];
  const rough =
    (noise(offset / 13, 0, 63) - 0.5) * 7 +
    (noise(offset / 4, 0, 64) - 0.5) * 3;
  return Math.max(8, heightAt(ledges, side) + rough);
}

/** How many positions the weeds have while they sway. */
const SWAY_FRAMES = 6;

/**
 * Paints everything below the waterline, with the weeds apart because they
 * sway. The bed stays below the fishing zone.
 */
export function underwater(
  width: number,
  depth: number,
  zone: { width: number; depth: number },
  look: Depths,
): { still: Pixels; weeds: Pixels[] } {
  const p = new Pixels(width, depth);
  const center = Math.round(width / 2);
  // How far the shores moved to make room for a wider zone
  const apart = (zone.width - ZONE.width) / 2;
  const steps = look.water.length;
  const shade = (x: number, y: number) => {
    const wave = (noise((x - center) / 24, y / 10, 71) - 0.5) * 11;
    const at = ((y + wave) / depth) * steps - 0.35 + dither(x, y) * 0.4;
    return look.water[clamp(Math.round(at), 0, steps - 1)];
  };
  // Hills far away in the murk
  const ridge = (x: number, layer: number) =>
    depth * (0.86 - layer * 0.17) -
    noise((x - center) / 31, layer, 72) * 26 -
    Math.max(0, Math.abs(x - center) - 70 - apart) * 0.22;
  for (let y = 0; y < depth; y++) {
    for (let x = 0; x < width; x++) {
      let color = shade(x, y);
      if (y > ridge(x, 1)) color = mix(color, look.water[steps - 2], 0.38);
      if (y > ridge(x, 0)) color = mix(color, look.water[steps - 1], 0.5);
      p.set(x, y, color);
    }
  }

  // Sunlight, falling away from the sun
  for (let y = 0; y < Math.min(depth, 104); y++) {
    for (let x = 0; x < width; x++) {
      const at = x - center + y * 0.42;
      const beam = noise(at / 15, 0, 73) + noise(at / 5, 0, 74) * 0.35;
      if (beam < 0.72) continue;
      const strength = (beam > 0.9 ? 0.2 : 0.11) * (1 - y / 104);
      p.blend(x, y, look.sunbeam, strength);
    }
  }

  const deepest = Math.max(zone.depth + 3, depth - 30);
  const bed = Array.from({ length: width }, (_, x) =>
    Math.round(bedDepth(x - center, deepest, apart)),
  );

  // Weeds, in clumps
  const random = seededRandom(81);
  const plants: { offset: number; kind: number; tall: number; lean: number }[] =
    [];
  for (let offset = -470; offset < 470; offset += 4 + random() * 7) {
    const kind = random();
    const tall = 9 + random() ** 1.5 * 26;
    const lean = random() * 2 - 1;
    if (noise(offset / 22, 0, 82) < 0.42) continue;
    plants.push({ offset, kind, tall, lean });
  }

  // The bed and what lies on it, which covers the foot of the weeds
  const solid = new Pixels(width, depth);
  // The bed in layers, with the light catching its edge
  bed.forEach((top, x) => {
    const at = x - center;
    for (let y = top; y < depth; y++) {
      const deep = y - top;
      const fold = (noise(at / 19, y / 7, 83) - 0.5) * 9;
      const layer = clamp(Math.floor((deep + fold) / 12), 0, 4);
      let color = look.ground[layer];
      const grain = noise(at / 3.2, y / 1.5, 84);
      if (grain > 0.77) color = mix(color, look.ground[0], 0.35);
      else if (grain < 0.2) color = mix(color, look.ground[4], 0.55);
      if (deep < 4) color = tone(look.moss, 0.95 - deep * 0.25 - grain * 0.3);
      solid.set(x, y, color);
    }
  });
  const onBed = (offset: number, thing: Pixels, sink: number) => {
    const x = Math.round(center + offset);
    const ground = bed[clamp(x + (thing.width >> 1), 0, width - 1)];
    solid.stamp(thing, x, ground - thing.height + sink);
  };
  for (let offset = -470; offset < 470; offset += 5 + random() * 15) {
    const x = Math.round(center + offset);
    const top = bed[clamp(x, 0, width - 1)];
    const size = 1.2 + random() ** 2 * 4;
    const down = random() ** 1.6 * 70;
    const colors = look.stone.map((color) =>
      mix(color, look.ground[3], clamp(0.25 + down / 110)),
    );
    if (x > -8 && x < width + 8) {
      stone(solid, x, top + down, size * 1.3, size * 0.9, colors);
    }
  }
  onBed(-134 - apart, WRECK, 3);
  onBed(108 + apart, BURIED.chest, 2);
  onBed(154 + apart, BURIED.boot, 1);
  if (depth > zone.depth + 20) {
    onBed(-62, BURIED.boot, 1);
    onBed(18, BURIED.bone, 1);
  }
  for (const [offset, down, thing] of [
    [-186, 62, BURIED.shell],
    [168, 52, BURIED.bones],
    [-238, 38, BURIED.bone],
    [232, 84, BURIED.shell],
  ] as const) {
    const x = Math.round(center + offset + Math.sign(offset) * apart);
    if (down > bed[clamp(x, 0, width - 1)] + 7) {
      solid.stamp(thing, x, down);
    }
  }
  p.stamp(solid, 0, 0);

  const weeds = Array.from({ length: SWAY_FRAMES }, (_, frame) => {
    const layer = new Pixels(width, depth);
    const phase = (frame / SWAY_FRAMES) * Math.PI * 2;
    for (const { offset, kind, tall, lean } of plants) {
      const x = Math.round(center + offset);
      const ground = bed[clamp(x, 0, width - 1)];
      const leaf = (dx: number, y: number, light: number) => {
        const at = Math.round(x + dx);
        if (!solid.has(at, y)) layer.set(at, y, look.weeds[clamp(light, 0, 3)]);
      };
      for (let i = 0; i < tall; i++) {
        const y = ground - i;
        if (y < 4) break;
        // The further from its foot, the more it moves
        const loose = Math.min(1, i / 7) * 1.4;
        const sway =
          Math.sin(i * 0.32 + offset + phase) * loose + lean * i * 0.14;
        const light = Math.min(3, Math.floor((i / tall) * 3.6));
        leaf(sway, y, light);
        if (kind < 0.45 && i > 2 && i % 3 === 0) {
          const side = i % 2 ? 1 : -1;
          leaf(sway + side, y, light);
          leaf(sway + side * 2, y - 1, light + 1);
        } else if (kind > 0.75) {
          leaf(sway + 1, y, light - 1);
        }
      }
    }
    return layer;
  });
  return { still: p, weeds };
}
