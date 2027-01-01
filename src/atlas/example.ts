import { slug } from "./regions.ts";
import type { Pick } from "./save.ts";

/** William's own results, for the "William's board" button. */
const RESULTS: [name: string, percent: number][] = [
  ["Southern Sierra & Tehuantepec (Mexico)", 16],
  ["Sweden", 13],
  ["Spain", 13],
  ["Denmark", 6],
  ["Noreste & Rio Grande (Mexico & USA)", 5],
  ["Switzerland", 4],
  ["Canary Islands", 4],
  ["Northern England", 4],
  ["Scottish Lowlands & Central Belt", 4],
  ["Sephardic Jews in Northern Africa", 3],
  ["Belgium", 3],
  ["Bavaria & Western Austria", 3],
  ["Northern Spain", 3],
  ["Portugal", 3],
  ["Southern Senegal & Guinea-Bissau", 2],
  ["Sephardic Jews in the Eastern Mediterranean", 2],
  ["Western Czechia", 2],
  ["Devon & Somerset", 2],
  ["Southeastern England", 2],
  ["West Midlands", 2],
  ["Leinster, Ireland", 2],
  ["France", 1],
  ["The Netherlands", 1],
];

export const EXAMPLE: Pick[] = RESULTS.map(([name, percent]) => ({
  id: slug(name),
  percent,
}));
