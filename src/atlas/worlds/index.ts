import type { Region } from "../regions.ts";
import type { World } from "../world.ts";
import { CANARY_ISLANDS } from "./canary-islands.ts";
import { generateWorld } from "./generate.ts";
import { SPAIN } from "./spain.ts";
import { DENMARK } from "./denmark.ts";
import { NORESTE } from "./noreste.ts";
import { SWITZERLAND } from "./switzerland.ts";
import { NORTHERN_ENGLAND } from "./northern-england.ts";
import { SCOTTISH_LOWLANDS } from "./scottish-lowlands.ts";
import { SEPHARDIC_NORTHERN_AFRICA } from "./sephardic-northern-africa.ts";
import { BELGIUM } from "./belgium.ts";
import { BAVARIA } from "./bavaria.ts";
import { NORTHERN_SPAIN } from "./northern-spain.ts";
import { PORTUGAL } from "./portugal.ts";
import { SOUTHERN_SENEGAL } from "./southern-senegal.ts";
import { SEPHARDIC_EASTERN_MEDITERRANEAN } from "./sephardic-eastern-mediterranean.ts";
import { WESTERN_CZECHIA } from "./western-czechia.ts";
import { DEVON_SOMERSET } from "./devon-somerset.ts";
import { SOUTHEASTERN_ENGLAND } from "./southeastern-england.ts";
import { WEST_MIDLANDS } from "./west-midlands.ts";
import { LEINSTER } from "./leinster.ts";
import { FRANCE } from "./france.ts";
import { NETHERLANDS } from "./netherlands.ts";
import { SOUTHERN_SIERRA } from "./southern-sierra.ts";
import { SWEDEN } from "./sweden.ts";

/** The finished worlds, by the id of their region. */
export const BUILT: Record<string, World> = {
  "southern-sierra-tehuantepec-mexico": SOUTHERN_SIERRA,
  sweden: SWEDEN,
  "canary-islands": CANARY_ISLANDS,
  spain: SPAIN,
  denmark: DENMARK,
  "noreste-rio-grande-mexico-usa": NORESTE,
  switzerland: SWITZERLAND,
  "northern-england": NORTHERN_ENGLAND,
  "scottish-lowlands-central-belt": SCOTTISH_LOWLANDS,
  "sephardic-jews-in-northern-africa": SEPHARDIC_NORTHERN_AFRICA,
  belgium: BELGIUM,
  "bavaria-western-austria": BAVARIA,
  "northern-spain": NORTHERN_SPAIN,
  portugal: PORTUGAL,
  "southern-senegal-guinea-bissau": SOUTHERN_SENEGAL,
  "sephardic-jews-in-the-eastern-mediterranean":
    SEPHARDIC_EASTERN_MEDITERRANEAN,
  "western-czechia": WESTERN_CZECHIA,
  "devon-somerset": DEVON_SOMERSET,
  "southeastern-england": SOUTHEASTERN_ENGLAND,
  "west-midlands": WEST_MIDLANDS,
  "leinster-ireland": LEINSTER,
  france: FRANCE,
  "the-netherlands": NETHERLANDS,
};

export function isBuilt(id: string): boolean {
  return Object.hasOwn(BUILT, id);
}

export function worldOf(region: Region): World {
  return isBuilt(region.id) ? BUILT[region.id] : generateWorld(region);
}
