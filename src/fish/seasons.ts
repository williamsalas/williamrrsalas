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
  water: string[];
  sunbeam: string;
  ground: string[];
  stones: [edge: string, middle: string, top: string];
  weeds: [tip: string, stem: string];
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
    water: ["#6f9a86", "#5c8878", "#4b7468", "#3c6058", "#304d49", "#263c3a"],
    sunbeam: "#fff0cf",
    ground: ["#86804e", "#665f3c", "#4e4a33", "#3d3b2c", "#302f25"],
    stones: ["#332e22", "#6f6a50", "#928a66"],
    weeds: ["#a3bd58", "#55783f"],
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
    water: ["#4f9c93", "#3f877f", "#33716d", "#295c5b", "#214a4b", "#1a393b"],
    sunbeam: "#fff3b0",
    ground: ["#93854e", "#70633c", "#544b33", "#403a2c", "#312d24"],
    stones: ["#332e22", "#6a5f45", "#8a7a55"],
    weeds: ["#8fb84c", "#3f7040"],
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
    water: ["#6f6a45", "#58603f", "#46533c", "#374637", "#2b3930", "#212d28"],
    sunbeam: "#ffd98a",
    ground: ["#75653a", "#5a4d2f", "#463e29", "#383324", "#2d2a1f"],
    stones: ["#332e22", "#6a5f45", "#8a7a55"],
    weeds: ["#a08a3c", "#5f6034"],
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
    water: ["#5f8394", "#4c7083", "#3d5d70", "#304b5c", "#263c4a", "#1d2e39"],
    sunbeam: "#dff2ff",
    ground: ["#8b989c", "#667277", "#4d585d", "#3c464b", "#2e363b"],
    stones: ["#2a3238", "#68757c", "#a3b1b8"],
    weeds: ["#7d9488", "#48625e"],
    weather: {
      amount: 46,
      colors: ["#ffffff", "#e9f2f8"],
      fall: 13,
      wind: 4,
      tumbles: false,
    },
  },
};
