import { ramp } from "./pixels.ts";
import type { Depths } from "./underwater.ts";

export const SEASONS = ["spring", "summer", "fall", "winter"] as const;
export type Season = (typeof SEASONS)[number];

const SEASON_KEY = "gone-fishing-season";

export function nextSeason(season: Season): Season {
  return SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length];
}

/** Whole months, for the northern hemisphere: spring starts in March. */
export function seasonOn(date: Date): Season {
  return SEASONS[Math.floor(((date.getMonth() + 10) % 12) / 3)];
}

/**
 * The season the visitor picked, or today's until they pick one. Kept apart
 * from the catches, so resetting progress keeps the season.
 */
export function loadSeason(today = new Date()): Season {
  try {
    const stored = localStorage.getItem(SEASON_KEY);
    return SEASONS.find((season) => season === stored) ?? seasonOn(today);
  } catch {
    return seasonOn(today);
  }
}

export function storeSeason(season: Season) {
  try {
    localStorage.setItem(SEASON_KEY, season);
  } catch {
    // The next visit starts in today's season again
  }
}

/** What drifts through the air: leaves, petals, seeds or snow. */
interface Weather {
  /** How many at once on a screen 200 art pixels wide. */
  amount: number;
  colors: string[];
  /** Speeds in art pixels per second. Wind blows to the left. */
  fall: number;
  wind: number;
  /** Leaves and petals tumble. Snow and seeds stay round. */
  tumbles: boolean;
}

/** Everything about the scenery that changes. Lists go from top to bottom. */
export interface Look {
  sky: string[];
  cloud: string;
  haze: string;
  mountain: {
    lit: string;
    shade: string;
    litCrack: string;
    shadeCrack: string;
    litSnow: string;
    shadeSnow: string;
    /** Where the snow starts, from 0 at the foot to 1 at the peak. */
    snowLine: number;
  };
  hills: [back: string, front: string];
  /**
   * One entry per kind of tree, from the darkest leaves to the lightest. Each
   * is equally common. An empty list leaves the branches bare.
   */
  leaves: string[][];
  bark: [light: string, dark: string];
  pine: [dark: string, light: string];
  /** The bank between the trees and the lake. */
  grass: [light: string, middle: string, dark: string];
  /** The wet strip where the bank meets the lake. */
  mud: string;
  reeds: [dark: string, middle: string, light: string];
  /** Colors of the flowers in the grass. */
  flowers: string[];
  /** Snow on trees, reeds and the roof, and ice along the shore. */
  snow: string | null;
  lake: string;
  glint: string;
  surface: [light: string, dark: string];
  depths: Depths;
  /** The ones along the shore. */
  stones: [edge: string, middle: string, top: string];
  weather: Weather;
}

export const LOOKS: Record<Season, Look> = {
  spring: {
    sky: [
      "#7f9fc8",
      "#98b0d2",
      "#b3c0da",
      "#cfcbdc",
      "#e6d3d8",
      "#f3dcd2",
      "#fae8d0",
    ],
    cloud: "#fff4f0",
    haze: "#f3dfe0",
    mountain: {
      lit: "#a89a9c",
      shade: "#7d7f92",
      litCrack: "#8d8086",
      shadeCrack: "#696c80",
      litSnow: "#fdf6f2",
      shadeSnow: "#c8cbdc",
      snowLine: 0.5,
    },
    hills: ["#a9bf72", "#8fab5f"],
    leaves: [
      ["#4f7a35", "#6f9c42", "#96bd55", "#c3dc7a"],
      ["#a8557a", "#d37fa0", "#eeaac0", "#fbd6df"],
      ["#486f3a", "#648f48", "#88b05a", "#b2cf7c"],
      ["#5b8238", "#7fa646", "#a8c75c", "#d2e487"],
    ],
    bark: ["#a58a74", "#6f5648"],
    pine: ["#3a5a42", "#4f7350"],
    grass: ["#b9d474", "#8db057", "#638743"],
    mud: "#5d4f36",
    reeds: ["#5f8038", "#82a548", "#aec763"],
    flowers: ["#f7b6cb", "#fff3f5", "#f6d764"],
    snow: null,
    lake: "#6d8b8c",
    glint: "#fdeef0",
    surface: ["#fdf3ee", "#93b09a"],
    depths: {
      water: ramp("86b59a 72a18c 5f8d7d 4c776c 3b605a 2d4b49 223a3b"),
      sunbeam: 0xfff0cf,
      moss: ramp("4f7038 6f9645 94b955 bfd978"),
      ground: ramp("756b42 5d5538 48432f 383528 2b2a21"),
      stone: ramp("3a3634 5c5750 857d6e b0a88e d6cfae"),
      weeds: ramp("2f5040 4a7443 75a04c a9cc62"),
    },
    stones: ["#332e22", "#6f6a50", "#928a66"],
    weather: {
      amount: 16,
      colors: ["#f7b6cb", "#fbd6df", "#ee94b4"],
      fall: 8,
      wind: 9,
      tumbles: true,
    },
  },
  summer: {
    sky: [
      "#4f9ac4",
      "#66abcf",
      "#80bcd6",
      "#9dcddc",
      "#bcdce0",
      "#d8e8dd",
      "#ecefd4",
    ],
    cloud: "#ffffff",
    haze: "#d9e8dc",
    mountain: {
      lit: "#a39a8c",
      shade: "#727a80",
      litCrack: "#8a8276",
      shadeCrack: "#616970",
      litSnow: "#fbfaf2",
      shadeSnow: "#c6d2d8",
      snowLine: 0.78,
    },
    hills: ["#86a35a", "#6d8c48"],
    leaves: [
      ["#2f5a2c", "#437a36", "#64a044", "#93c25a"],
      ["#37602a", "#53822f", "#7da83c", "#b0cc58"],
      ["#284f33", "#3a6d3f", "#55904c", "#7fb35f"],
    ],
    bark: ["#d8ccb0", "#9b8c70"],
    pine: ["#2b4a35", "#3c6044"],
    grass: ["#94ba50", "#688f3e", "#466a31"],
    mud: "#574a31",
    reeds: ["#4b6e2c", "#6b9138", "#93b44c"],
    flowers: ["#fbf6e0", "#f2c84b"],
    snow: null,
    lake: "#3f7a80",
    glint: "#fffbe0",
    surface: ["#f2fff2", "#7fc0b0"],
    depths: {
      water: ramp("62b5a6 4fa096 3f8a84 317370 265c5d 1d484b 16373b"),
      sunbeam: 0xfff3b0,
      moss: ramp("39602f 558438 7dac44 abcf5c"),
      ground: ramp("857544 6a5c38 52472f 3f3828 2f2b22"),
      stone: ramp("36342f 5a564a 857d69 b0a788 d6cda8"),
      weeds: ramp("24503f 3a6f42 5f9a48 97c552"),
    },
    stones: ["#332e22", "#6a5f45", "#8a7a55"],
    weather: {
      amount: 7,
      colors: ["#fffef2", "#f6f1d2"],
      fall: 3,
      wind: 7,
      tumbles: false,
    },
  },
  fall: {
    sky: [
      "#4d6470",
      "#657780",
      "#858881",
      "#ab9a82",
      "#cfab7c",
      "#e9bd7a",
      "#f7d28a",
    ],
    cloud: "#fbdca6",
    haze: "#eebf86",
    mountain: {
      lit: "#b08a72",
      shade: "#7f6a68",
      litCrack: "#94735f",
      shadeCrack: "#6b5a5a",
      litSnow: "#fbe6c4",
      shadeSnow: "#c3ab9f",
      snowLine: 0.6,
    },
    hills: ["#a3764f", "#8f6440"],
    leaves: [
      ["#8a4f1d", "#c47a24", "#e8a835", "#f8cf5e"],
      ["#7d3f1c", "#b0601f", "#d98b2b", "#efb545"],
      ["#6f3a1e", "#96502a", "#bd6d2f", "#d98f43"],
    ],
    bark: ["#d9c4a0", "#a68c68"],
    pine: ["#3b4634", "#4d5a3d"],
    grass: ["#c79f52", "#a07a3b", "#76572d"],
    mud: "#49351f",
    reeds: ["#7a5426", "#a87732", "#cf9d48"],
    flowers: [],
    snow: null,
    lake: "#5e6354",
    glint: "#f3d69a",
    surface: ["#fbe9c0", "#a99a62"],
    depths: {
      water: ramp("7f8a5c 677a56 50684f 3c5546 2d443d 223632 1a2a29"),
      sunbeam: 0xffe09a,
      moss: ramp("4b5228 6d7434 949444 bdb35c"),
      ground: ramp("6f5a34 58472c 453826 362d22 29231d"),
      stone: ramp("3a3436 5c5553 857b70 b0a48c d6c9a6"),
      weeds: ramp("2f4030 4b5c34 74803c a5a24a"),
    },
    stones: ["#332e22", "#6a5f45", "#8a7a55"],
    weather: {
      amount: 10,
      colors: ["#e8a835", "#c9632a", "#f8cf5e"],
      fall: 10,
      wind: 9,
      tumbles: true,
    },
  },
  winter: {
    sky: [
      "#54658a",
      "#6c7b9c",
      "#8a93ad",
      "#a9a9bc",
      "#c9bfc8",
      "#e6d3d0",
      "#f3e3da",
    ],
    cloud: "#eef0f4",
    haze: "#dfe0ea",
    mountain: {
      lit: "#9a9cb0",
      shade: "#6f7590",
      litCrack: "#b4b8c8",
      shadeCrack: "#8790a8",
      litSnow: "#f7fafd",
      shadeSnow: "#bcc8dc",
      snowLine: 0.22,
    },
    hills: ["#dfe6ee", "#c5d1df"],
    leaves: [],
    bark: ["#8d7f7c", "#5d5154"],
    pine: ["#33504c", "#456560"],
    grass: ["#f7fafd", "#dce6ef", "#b9c8d9"],
    mud: "#7c8c9e",
    reeds: ["#8a7a62", "#a8987c", "#c4b69a"],
    flowers: [],
    snow: "#f7fafd",
    lake: "#5c7488",
    glint: "#e6f4fb",
    surface: ["#f4fbff", "#8fb0c0"],
    depths: {
      water: ramp("7ba0b0 658b9e 52768b 406176 314d61 253c4e 1b2d3c"),
      sunbeam: 0xdff2ff,
      moss: ramp("63777c 8ba0a5 b5c6cb dfeaee"),
      ground: ramp("7c888c 626e74 4c575d 3b454b 2c353a"),
      stone: ramp("2b323a 4d5860 74828a a0aeb5 ccd8dd"),
      weeds: ramp("31484c 4b6663 6f8b82 9bb3a5"),
    },
    stones: ["#2a3238", "#68757c", "#a3b1b8"],
    weather: {
      amount: 46,
      colors: ["#ffffff", "#e9f2f8"],
      fall: 13,
      wind: 4,
      tumbles: false,
    },
  },
};
