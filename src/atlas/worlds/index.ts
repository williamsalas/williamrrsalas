import type { Region } from "../regions.ts";
import type { World } from "../world.ts";
import { CANARY_ISLANDS } from "./canary-islands.ts";
import { generateWorld } from "./generate.ts";
import { SOUTHERN_SIERRA } from "./southern-sierra.ts";
import { SWEDEN } from "./sweden.ts";

/** The finished worlds, by the id of their region. */
export const BUILT: Record<string, World> = {
  "southern-sierra-tehuantepec-mexico": SOUTHERN_SIERRA,
  sweden: SWEDEN,
  "canary-islands": CANARY_ISLANDS,
};

export function isBuilt(id: string): boolean {
  return Object.hasOwn(BUILT, id);
}

export function worldOf(region: Region): World {
  return isBuilt(region.id) ? BUILT[region.id] : generateWorld(region);
}
