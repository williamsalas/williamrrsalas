/**
 * Every region that AncestryDNA can report since its 2026 update, by the names
 * in table 2.1 of the white paper:
 * https://www.ancestrycdn.com/support/images/Ethnicity2026_white_paper.pdf
 *
 * The group, the position and the landscape are ours. The position is a rough
 * center that only decides where a tile goes on the board, and the landscape
 * is for regions that nobody has built a world for yet.
 */
export type Landscape =
  | "green"
  | "forest"
  | "boreal"
  | "mediterranean"
  | "mountain"
  | "steppe"
  | "desert"
  | "savanna"
  | "jungle"
  | "island"
  | "highland"
  | "coast";

export interface Region {
  id: string;
  name: string;
  group: string;
  lat: number;
  lon: number;
  landscape: Landscape;
}

type Row = [name: string, lat: number, lon: number, landscape: Landscape];

const GROUPS: Record<string, Row[]> = {
  Europe: [
    ["Connacht, Ireland", 53.8, -9.0, "coast"],
    ["Donegal, Ireland", 54.9, -8.0, "coast"],
    ["Leinster, Ireland", 53.0, -6.8, "green"],
    ["Munster, Ireland", 52.3, -9.0, "green"],
    ["Ulster, Ireland", 54.6, -6.7, "green"],
    ["Isle of Man", 54.2, -4.5, "coast"],
    ["North East Scotland", 57.3, -2.6, "green"],
    ["Hebrides & Western Highlands, Scotland", 57.5, -6.3, "coast"],
    ["Scottish Lowlands & Central Belt", 55.8, -3.8, "green"],
    ["Southern Wales", 51.8, -3.7, "green"],
    ["Northern Wales & North West England", 53.2, -3.3, "green"],
    ["Brittany", 48.2, -3.0, "coast"],
    ["Devon & Somerset", 50.9, -3.5, "green"],
    ["East Midlands & Yorkshire", 53.4, -1.0, "green"],
    ["Northern England", 54.6, -2.0, "green"],
    ["Southeastern England", 51.3, 0.3, "green"],
    ["West Midlands", 52.5, -2.1, "green"],
    ["Cornwall", 50.4, -4.9, "coast"],
    ["Germans in Russia", 51.0, 46.0, "steppe"],
    ["Northwestern Germany", 53.0, 9.0, "green"],
    ["Northeastern Germany", 53.3, 13.0, "forest"],
    ["Bavaria & Western Austria", 47.8, 11.5, "mountain"],
    ["The Netherlands", 52.3, 5.3, "green"],
    ["France", 47.0, 2.5, "green"],
    ["Belgium", 50.7, 4.5, "green"],
    ["Switzerland", 46.8, 8.2, "mountain"],
    ["Denmark", 56.0, 9.5, "coast"],
    ["Sweden", 60.5, 15.5, "boreal"],
    ["Norway", 61.5, 8.5, "coast"],
    ["Iceland", 64.9, -18.6, "coast"],
    ["Finland", 62.9, 26.5, "boreal"],
    ["Estonia & Latvia", 57.8, 25.5, "boreal"],
    ["Lithuania", 55.3, 23.9, "forest"],
    ["Northern Poland", 53.8, 18.5, "forest"],
    ["Central & Eastern Poland", 52.2, 21.2, "forest"],
    ["Southern Poland", 50.1, 19.0, "forest"],
    ["Lesser Poland", 49.8, 20.5, "mountain"],
    ["Western Carpathian Basin", 47.3, 17.5, "forest"],
    ["Carpathian Basin & Uplands", 47.8, 21.0, "forest"],
    ["Eastern Slovakia", 48.9, 21.5, "mountain"],
    ["East-Central European Lowlands", 52.0, 27.0, "forest"],
    ["Western Ukraine", 49.3, 25.0, "forest"],
    ["Eastern Czechia", 49.5, 17.0, "forest"],
    ["Western Czechia", 49.8, 14.0, "forest"],
    ["Russia", 56.5, 40.0, "boreal"],
    ["Slovenia", 46.1, 14.8, "mountain"],
    ["Northwestern Croatia & Istria", 45.6, 15.0, "forest"],
    ["Central Croatia", 45.6, 16.5, "forest"],
    ["Western Balkans & Sava Plains", 44.8, 17.8, "forest"],
    ["Central Balkans", 43.6, 20.8, "mountain"],
    ["Romania", 45.8, 25.0, "mountain"],
    ["Bulgaria", 42.7, 25.3, "mountain"],
    ["Eastern European Roma", 46.5, 23.0, "steppe"],
  ],
  Mediterranean: [
    ["Canary Islands", 28.3, -16.0, "coast"],
    ["Azores", 38.0, -27.0, "coast"],
    ["Madeira", 32.7, -17.0, "coast"],
    ["Portugal", 39.6, -8.2, "mediterranean"],
    ["Spain", 39.5, -3.5, "mediterranean"],
    ["Northern Spain", 42.9, -6.0, "green"],
    ["Basque", 43.1, -2.2, "green"],
    ["Malta", 35.9, 14.4, "mediterranean"],
    ["Sardinia", 40.1, 9.1, "mediterranean"],
    ["Central Italy", 42.8, 12.3, "mediterranean"],
    ["Northeastern Italy", 45.8, 12.2, "mountain"],
    ["Northwestern Italy", 45.0, 8.3, "mountain"],
    ["Southern Italy", 40.4, 16.0, "mediterranean"],
    ["Sicily", 37.6, 14.1, "mediterranean"],
    ["Crete", 35.2, 24.9, "mediterranean"],
    ["Ionian Islands", 38.5, 20.5, "mediterranean"],
    ["Northern & Central Greece", 39.9, 22.2, "mediterranean"],
    ["Southern Greece", 37.4, 22.5, "mediterranean"],
    ["Pontian Greeks", 40.9, 38.8, "mountain"],
    ["Aegean Islands", 37.5, 25.6, "mediterranean"],
    ["Dalmatia", 43.5, 16.6, "mediterranean"],
    ["Southwestern Balkans", 41.5, 21.3, "mountain"],
    ["Albania", 41.1, 20.0, "mediterranean"],
    ["Cyprus", 35.1, 33.3, "mediterranean"],
  ],
  Jewish: [
    [
      "Sephardic Jews in the Eastern Mediterranean",
      39.5,
      25.5,
      "mediterranean",
    ],
    ["Sephardic Jews in Northern Africa", 34.5, -4.5, "mediterranean"],
    ["Ashkenazi Jews in Eastern Europe & Russia", 53.0, 28.0, "forest"],
    ["Ashkenazi Jews in Central & Southeastern Europe", 48.5, 19.0, "forest"],
    ["Eastern Mizrahi", 33.5, 50.0, "highland"],
    ["Western Mizrahi", 34.5, 43.5, "desert"],
  ],
  Africa: [
    ["Atlantic Sahara", 24.5, -13.5, "desert"],
    ["Northern Morocco & Mediterranean Coast", 35.0, -5.0, "mediterranean"],
    ["Central & Eastern Maghreb", 35.8, 5.5, "mediterranean"],
    ["Northern Saharan Oases", 31.0, 5.0, "desert"],
    ["Upper Egypt", 25.5, 32.6, "desert"],
    ["Middle Egypt", 28.0, 30.8, "desert"],
    ["Egypt", 30.2, 31.2, "desert"],
    ["Sudan", 15.8, 32.0, "desert"],
    ["Burundi & Rwanda", -2.7, 29.9, "highland"],
    ["Uganda—Central Sudanic Peoples", 3.0, 31.0, "savanna"],
    ["Western Nilotic Peoples", 5.5, 31.8, "savanna"],
    ["Kenya—Eastern Nilotic Peoples", 1.0, 36.5, "savanna"],
    ["Kenya & Uganda—Eastern Bantu Peoples", -0.3, 34.5, "savanna"],
    ["Ethiopia", 9.5, 39.0, "highland"],
    ["Eritrea", 15.3, 38.9, "highland"],
    ["Somalia—Equatorial Coast", 1.5, 43.5, "savanna"],
    ["Horn of Africa", 8.0, 46.0, "desert"],
    ["Uganda Batwa", -1.1, 29.7, "jungle"],
    ["Senegal", 14.7, -15.5, "savanna"],
    ["Southern Senegal & Guinea-Bissau", 12.4, -15.3, "savanna"],
    ["Hausa & Fulani Peoples", 12.2, 8.3, "savanna"],
    ["Liberia", 6.5, -9.4, "jungle"],
    ["Sierra Leone", 8.5, -11.8, "jungle"],
    ["Ivory Coast & Southwestern Mali", 8.5, -6.0, "savanna"],
    ["Mali—Mandé Peoples", 13.0, -7.5, "savanna"],
    ["Mali—Dogon Peoples", 14.4, -3.4, "highland"],
    ["Ghana & Western Togo", 7.0, -0.9, "jungle"],
    ["Benin", 7.3, 2.1, "savanna"],
    ["Southern Benin—Yoruba Peoples", 6.9, 2.6, "jungle"],
    ["Benin—Western Gbe Peoples", 6.7, 1.7, "jungle"],
    ["Benin—Eastern Gbe Peoples", 6.6, 2.4, "jungle"],
    ["Nigeria—Middle Belt", 8.3, 7.3, "savanna"],
    ["Nigeria—Jos Plateau", 9.8, 8.9, "highland"],
    ["Southern Kaduna & Central Nigeria Plateau", 9.6, 8.2, "savanna"],
    ["Central Nigeria—Gbagyi People", 9.3, 7.0, "savanna"],
    ["Central Nigeria—Migili People", 8.5, 8.6, "savanna"],
    ["Central Nigeria—Tiv People", 7.3, 8.9, "savanna"],
    ["Yorubaland", 7.6, 4.3, "jungle"],
    ["Igboland", 6.1, 7.3, "jungle"],
    ["Southwestern Cameroon", 4.5, 9.4, "jungle"],
    ["Cameroon—Nso & Highland Peoples", 6.2, 10.7, "highland"],
    ["Cameroon—Ring Kingdom Peoples", 6.3, 10.3, "highland"],
    ["Cameroon—Widikum Peoples", 5.9, 9.8, "jungle"],
    ["Cameroon—Bamenda Highlands Peoples", 6.0, 10.2, "highland"],
    ["Cameroon—Bamileke Plateau", 5.4, 10.4, "highland"],
    ["Cameroon—Bangwa & Bamileke Peoples", 5.3, 10.1, "highland"],
    ["Western Bantu & Forest Peoples", -0.5, 13.0, "jungle"],
    ["DRC—Luba Peoples", -7.0, 24.5, "savanna"],
    ["Southern Bantu Peoples", -27.0, 28.5, "savanna"],
    ["Zimbabwe", -19.0, 29.9, "savanna"],
  ],
  "West Asia": [
    ["Jordan Valley & West Bank", 31.9, 35.4, "mediterranean"],
    ["Middle Euphrates", 35.0, 40.3, "desert"],
    ["Lebanon & Northern Syria", 35.3, 36.5, "mediterranean"],
    ["Northern Levant", 35.9, 36.2, "mediterranean"],
    ["Lebanon & Southern Syria", 33.2, 36.1, "mediterranean"],
    ["Lebanon", 33.9, 35.8, "mountain"],
    ["Southern Levant", 31.4, 35.0, "desert"],
    ["Arabian Peninsula", 23.0, 45.5, "desert"],
    ["Northern Iraq & Iran—Assyrian Peoples", 37.0, 43.8, "mountain"],
    ["Northern Iraq", 36.0, 44.3, "mountain"],
    ["Southern Iraq", 31.3, 46.2, "desert"],
    ["Central Iran", 32.8, 52.5, "desert"],
    ["Armenians in Iran", 33.5, 50.8, "highland"],
    ["Iranian Azerbaijan", 37.7, 46.7, "highland"],
    ["Southern Iran", 28.5, 54.5, "desert"],
    ["Iran", 34.5, 51.5, "highland"],
    ["Armenia", 40.2, 44.9, "highland"],
    ["Eastern Anatolia Armenians", 39.0, 42.0, "highland"],
    ["Cilicia Armenians", 37.2, 35.8, "mediterranean"],
    ["Central Turkey", 39.0, 34.0, "steppe"],
    ["Eastern Turkey", 39.4, 40.8, "highland"],
    ["Southeastern Turkey", 37.8, 40.5, "steppe"],
    ["Western Turkey", 38.8, 28.8, "mediterranean"],
    ["Northern Turkey", 41.0, 35.0, "mountain"],
    ["South Caucasus", 40.5, 47.5, "mountain"],
    ["Georgia", 42.1, 43.6, "mountain"],
  ],
  "South Asia": [
    ["Uttar Pradesh & Bihar", 26.2, 82.5, "green"],
    ["Northern Punjab", 32.5, 74.0, "green"],
    ["Northeastern Punjab", 31.8, 75.8, "green"],
    ["Central Punjab", 31.2, 74.8, "green"],
    ["Khyber Pakhtunkhwa & Gilgit-Baltistan", 35.5, 73.3, "mountain"],
    ["Northern India & Pakistan", 30.3, 75.8, "green"],
    ["Western Kashmir", 33.9, 73.8, "mountain"],
    ["Pashtunkhwa", 33.0, 70.3, "highland"],
    ["Western Punjab", 31.0, 72.2, "green"],
    ["Punjab & Sindh", 28.8, 70.5, "desert"],
    ["Sindh", 25.8, 68.5, "desert"],
    ["Bengal", 23.5, 89.5, "jungle"],
    ["Northeastern Bangladesh & Assam", 25.3, 91.9, "jungle"],
    ["Nepal & the Himalayan Foothills", 28.2, 83.8, "mountain"],
    ["Bhutan", 27.4, 90.4, "mountain"],
    ["Central & Eastern Nepal", 27.5, 86.0, "mountain"],
    ["West Bengal & Northern India", 24.5, 87.5, "green"],
    ["Andhra Pradesh", 15.9, 80.0, "savanna"],
    ["Kerala", 10.5, 76.3, "jungle"],
    ["Central Kerala", 9.9, 76.5, "jungle"],
    ["Tamil Nadu", 11.1, 78.6, "savanna"],
    ["Tamil Nadu—Iyengar", 10.8, 79.1, "savanna"],
    ["Telangana & Andhra Pradesh", 17.5, 79.4, "savanna"],
    ["Kerala—Varghese", 9.6, 76.7, "jungle"],
    ["Sri Lanka", 7.6, 80.7, "jungle"],
    ["Indian Ocean—Tamil", 8.8, 79.9, "island"],
    ["Andhra Pradesh & Southern Karnataka", 13.5, 77.5, "savanna"],
    ["Gujarat", 22.7, 71.8, "savanna"],
    ["Parsis", 20.6, 72.9, "savanna"],
    ["South Gujarat", 21.1, 73.1, "savanna"],
    ["Gulf of Khambhat", 21.8, 72.3, "coast"],
    ["Goa", 15.4, 74.0, "island"],
    ["Gujarat—Darji", 22.3, 70.8, "savanna"],
    ["Maharashtra", 19.2, 75.5, "savanna"],
    ["Mumbai", 19.1, 72.9, "island"],
    ["Coastal Karnataka", 13.8, 74.7, "jungle"],
    ["Eastern Punjab", 30.9, 75.9, "green"],
    ["Kashmir & Punjab Foothills", 32.8, 75.0, "mountain"],
    ["Northwestern India", 29.0, 75.5, "steppe"],
    ["Rajasthan & Gujarat, India", 25.5, 72.8, "desert"],
    ["Jammu & Kashmir", 33.8, 75.3, "mountain"],
  ],
  "East Asia": [
    ["Central China", 31.5, 112.5, "mountain"],
    ["Pearl River & Lingnan Coast", 22.6, 113.0, "jungle"],
    ["Guangdong, China", 23.8, 114.5, "jungle"],
    ["Eastern & Northeastern China", 40.0, 120.5, "forest"],
    ["Northern China", 37.0, 113.5, "steppe"],
    ["Southwestern China", 26.5, 104.5, "mountain"],
    ["Taiwan & Southeastern China", 24.8, 119.5, "jungle"],
    ["Indigenous Siberia", 65.0, 110.0, "boreal"],
    ["Northwestern Mongolia", 49.5, 92.0, "steppe"],
    ["Northern Mongolia & Southern Siberia—Buryat", 51.8, 107.5, "boreal"],
    ["Western Mongolia", 47.5, 92.5, "steppe"],
    ["Central Mongolia", 47.5, 104.0, "steppe"],
    ["Northwestern Mongolia & Siberia—Turkic Peoples", 51.0, 93.0, "steppe"],
    ["Kyrgyzstan", 41.5, 74.8, "mountain"],
    ["Central Asia", 41.5, 64.5, "steppe"],
    ["Hazara", 34.3, 67.0, "highland"],
    ["Japan", 36.3, 138.5, "mountain"],
    ["Southern Japanese Islands", 26.5, 128.0, "island"],
    ["Chūgoku Chihō, Japan", 34.9, 132.8, "forest"],
    ["Korea", 36.8, 127.8, "mountain"],
  ],
  "Southeast Asia": [
    ["Maritime Southeast Asia", -2.5, 113.0, "island"],
    ["Central & Southern Vietnam", 12.8, 108.3, "jungle"],
    ["Northern Vietnam", 21.3, 105.5, "jungle"],
    ["Northern Luzon", 17.5, 121.2, "mountain"],
    ["Southern Luzon", 14.0, 121.5, "jungle"],
    ["Central Luzon", 15.5, 120.8, "jungle"],
    ["Bicol", 13.4, 123.5, "jungle"],
    ["Western Visayas", 11.0, 122.6, "island"],
    ["Central Visayas", 9.9, 123.8, "island"],
    ["Visayas & Mindanao", 8.5, 124.6, "island"],
    ["Eastern Visayas", 11.5, 125.0, "island"],
    ["Tai Peoples", 17.0, 102.0, "jungle"],
    ["Cambodia", 12.6, 105.0, "jungle"],
    ["Myanmar", 21.0, 96.0, "jungle"],
    ["Mainland Southeast Asia—Hmong People", 20.5, 103.5, "mountain"],
    ["Mainland Southeast Asia—Iu Mien People", 20.0, 101.0, "mountain"],
  ],
  Oceania: [
    ["Guam", 13.4, 144.8, "island"],
    ["Fiji", -17.8, 178.0, "island"],
    ["Papua", -6.3, 144.0, "jungle"],
    ["Vanuatu", -16.5, 168.0, "island"],
    ["Eastern Melanesia", -14.0, 165.0, "island"],
    ["Western Melanesia", -6.0, 152.0, "jungle"],
    [
      "Aboriginal and/or Torres Strait Islander Peoples",
      -22.0,
      135.0,
      "desert",
    ],
    ["Tonga", -21.2, -175.2, "island"],
    ["Samoa", -13.7, -172.3, "island"],
    ["Hawai‘i", 20.5, -157.0, "island"],
    ["Tahiti", -17.6, -149.4, "island"],
    ["New Zealand Māori", -39.5, 176.0, "green"],
  ],
  Americas: [
    ["Acadia", 45.8, -65.0, "coast"],
    ["Quebec", 47.0, -71.5, "boreal"],
    ["Alaska-Yukon (Canada & USA)", 64.5, -148.0, "boreal"],
    ["Northern Prairies & Great Lakes (Canada & USA)", 49.5, -94.0, "boreal"],
    ["Atlantic Northeast (Canada & USA)", 44.5, -69.5, "forest"],
    ["Great Plains (USA)", 42.5, -101.0, "steppe"],
    ["North Pacific Coast (Canada & USA)", 51.0, -127.0, "coast"],
    ["Gulf Coast & Mississippi Basin (USA)", 33.0, -89.5, "green"],
    ["Colorado Plateau (USA)", 36.5, -110.5, "desert"],
    ["Southern Rockies & Upper Rio Grande (USA)", 37.2, -106.2, "highland"],
    ["Northern Rio Grande Basin (USA)", 35.5, -106.3, "highland"],
    ["Sonoran Desert & Gulf Coast (Mexico & USA)", 31.0, -112.3, "desert"],
    ["Baja California Peninsula (Mexico)", 27.5, -113.3, "desert"],
    ["Gulf of California (Mexico)", 25.8, -108.8, "desert"],
    ["Chihuahuan Desert & Sierras (Mexico)", 28.5, -106.0, "desert"],
    ["Western Sierra Madre Highlands (Mexico)", 24.5, -105.0, "highland"],
    ["Eastern Sierra Madre & Gulf Coast (Mexico)", 23.5, -98.8, "highland"],
    ["Noreste & Rio Grande (Mexico & USA)", 26.3, -99.5, "desert"],
    ["Huasteca & Gulf Lowlands (Mexico)", 21.3, -98.2, "jungle"],
    ["Centro-Occidente—Norte (Mexico)", 22.3, -102.8, "highland"],
    ["Centro-Occidente—Sur (Mexico)", 19.4, -102.5, "highland"],
    ["Jalisco Highlands (Mexico)", 20.9, -102.7, "highland"],
    ["El Bajío (Mexico)", 20.8, -101.0, "highland"],
    ["Centro-Oriente Highlands (Mexico)", 19.3, -98.5, "highland"],
    ["Southern Sierra & Tehuantepec (Mexico)", 16.9, -96.5, "highland"],
    ["Yucatán & Petén Basin (Mexico)", 19.8, -89.5, "jungle"],
    ["Mayan Highlands (Guatemala)", 15.0, -91.3, "highland"],
    ["Coastal Belize", 17.2, -88.3, "island"],
    [
      "Lenca Heartland & Pacific Slopes (Honduras & El Salvador)",
      14.1,
      -88.2,
      "highland",
    ],
    ["Honduran Highlands & Caribbean Coast", 15.0, -86.5, "jungle"],
    ["Cuzcatlán (El Salvador)", 13.7, -89.1, "jungle"],
    ["Nicaragua", 12.6, -85.5, "jungle"],
    ["Talamanca Highlands & Nicoya Coastlands", 9.8, -84.3, "jungle"],
    ["Isthmus of Panama", 8.6, -80.3, "jungle"],
    ["Cubanacán (Cuba)", 22.0, -79.3, "island"],
    ["Quisqueya (Dominican Republic)", 18.9, -70.4, "island"],
    ["Borikén (Puerto Rico)", 18.2, -66.4, "island"],
    ["North Andean Coast (Colombia)", 10.3, -74.5, "jungle"],
    ["High Andean Heartland (Colombia)", 5.3, -73.5, "mountain"],
    ["The Pacific Chocó (Colombia)", 5.5, -77.0, "jungle"],
    [
      "Coastal Cordillera & Sistema Coriano (Venezuela)",
      10.3,
      -68.5,
      "mountain",
    ],
    ["Orinoco Delta (Venezuela)", 9.0, -61.5, "jungle"],
    ["Maracaibo Basin (Venezuela)", 9.8, -71.6, "jungle"],
    ["Equatorial Andes & Pacific Coast (Ecuador)", -1.3, -79.0, "mountain"],
    ["Northern Andean Slopes (Peru)", -7.5, -78.3, "mountain"],
    ["Central Andean Altiplano (Peru)", -14.0, -72.0, "highland"],
    ["Altiplano & Gran Chaco (Bolivia)", -18.0, -65.5, "highland"],
    ["Gran Chaco (Paraguay)", -23.0, -59.0, "savanna"],
    ["Southern Andean Coast (Chile)", -36.5, -72.0, "mountain"],
    ["Pampas & Patagonia (Argentina)", -39.0, -66.0, "steppe"],
    ["Río de la Plata Basin (Argentina & Uruguay)", -33.8, -58.5, "steppe"],
    ["Atlantic Pampas & Highlands (Brazil & Uruguay)", -30.0, -53.5, "steppe"],
    ["Mata Atlântica (Brazil)", -21.0, -43.0, "jungle"],
    ["Sertão & Amazon Basin (Brazil)", -7.0, -48.0, "savanna"],
  ],
};

/** "Chūgoku Chihō, Japan" becomes "chugoku-chiho-japan". */
export function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f‘’']/g, "")
    .toLowerCase();
}

export function slug(name: string): string {
  return plain(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const REGIONS: Region[] = Object.entries(GROUPS).flatMap(
  ([group, rows]) =>
    rows.map(([name, lat, lon, landscape]) => ({
      id: slug(name),
      name,
      group,
      lat,
      lon,
      landscape,
    })),
);

const BY_ID = new Map(REGIONS.map((region) => [region.id, region]));

export function regionById(id: string): Region | undefined {
  return BY_ID.get(id);
}

/** Regions whose name or group has every word, in any order. */
export function searchRegions(query: string): Region[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return REGIONS.filter((region) => {
    const text = plain(`${region.name} ${region.group}`);
    return words.every((word) => text.includes(word));
  });
}
