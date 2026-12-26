import wordsData from "./words.json";

export type Country = "AT" | "DE" | "CH";

export interface Word {
  id: number;
  word: string;
  region: string;
  country: Country;
  meaning: string;
  example: string;
  exampleTranslation: string;
  difficulty: "leicht" | "mittel" | "schwer";
  note: string;
  overlap?: boolean;
}

export interface GameRegion {
  id: string;
  name: string;
  country: Country;
  lat: number;
  lon: number;
}

/** 37 guessable regions: every Austrian Bundesland, finer German dialect
 *  areas and individual Swiss cantons / canton groups. Coordinates are the
 *  geographic centre of each region — they place the map pins and drive the
 *  proximity feedback. */
export const REGIONS: GameRegion[] = [
  // Deutschland (15)
  { id: "norden", name: "Norden & Hamburg", country: "DE", lat: 53.6, lon: 9.85 },
  { id: "berlin", name: "Berlin", country: "DE", lat: 52.52, lon: 13.4 },
  { id: "brandenburg", name: "Brandenburg", country: "DE", lat: 52.35, lon: 12.85 },
  { id: "westfalen", name: "Westfalen", country: "DE", lat: 51.95, lon: 7.75 },
  { id: "ruhrgebiet", name: "Ruhrgebiet", country: "DE", lat: 51.48, lon: 7.1 },
  { id: "rheinland-koeln", name: "Rheinland & Köln", country: "DE", lat: 50.9, lon: 6.85 },
  { id: "sachsen", name: "Sachsen", country: "DE", lat: 51.0, lon: 13.4 },
  { id: "thueringen", name: "Thüringen", country: "DE", lat: 50.9, lon: 11.05 },
  { id: "hessen", name: "Hessen", country: "DE", lat: 50.6, lon: 9.0 },
  { id: "saarland", name: "Saarland", country: "DE", lat: 49.4, lon: 6.98 },
  { id: "pfalz", name: "Pfalz", country: "DE", lat: 49.42, lon: 7.92 },
  { id: "franken", name: "Franken", country: "DE", lat: 49.65, lon: 10.8 },
  { id: "bayern", name: "Bayern", country: "DE", lat: 48.85, lon: 11.65 },
  { id: "schwaben", name: "Schwaben", country: "DE", lat: 48.55, lon: 9.55 },
  { id: "baden", name: "Baden", country: "DE", lat: 48.55, lon: 8.15 },
  // Schweiz (13)
  { id: "basel", name: "Basel", country: "CH", lat: 47.55, lon: 7.59 },
  { id: "solothurn", name: "Solothurn", country: "CH", lat: 47.28, lon: 7.55 },
  { id: "aargau", name: "Aargau", country: "CH", lat: 47.42, lon: 8.05 },
  { id: "zuerich", name: "Zürich", country: "CH", lat: 47.42, lon: 8.58 },
  { id: "schaffhausen", name: "Schaffhausen", country: "CH", lat: 47.7, lon: 8.63 },
  { id: "thurgau", name: "Thurgau", country: "CH", lat: 47.6, lon: 9.05 },
  { id: "st-gallen", name: "St. Gallen", country: "CH", lat: 47.25, lon: 9.3 },
  { id: "appenzell", name: "Appenzell", country: "CH", lat: 47.35, lon: 9.42 },
  { id: "glarus", name: "Glarus", country: "CH", lat: 47.03, lon: 9.03 },
  { id: "luzern", name: "Luzern & Zentralschweiz", country: "CH", lat: 47.03, lon: 8.28 },
  { id: "bern", name: "Bern", country: "CH", lat: 46.9, lon: 7.55 },
  { id: "wallis", name: "Wallis", country: "CH", lat: 46.25, lon: 7.7 },
  { id: "graubuenden", name: "Graubünden", country: "CH", lat: 46.65, lon: 9.6 },
  // Österreich (9 Bundesländer)
  { id: "vorarlberg", name: "Vorarlberg", country: "AT", lat: 47.25, lon: 9.9 },
  { id: "tirol", name: "Tirol", country: "AT", lat: 47.25, lon: 11.4 },
  { id: "salzburg", name: "Salzburg", country: "AT", lat: 47.62, lon: 13.18 },
  { id: "oberoesterreich", name: "Oberösterreich", country: "AT", lat: 48.18, lon: 14.05 },
  { id: "niederoesterreich", name: "Niederösterreich", country: "AT", lat: 48.28, lon: 15.55 },
  { id: "wien", name: "Wien", country: "AT", lat: 48.2, lon: 16.37 },
  { id: "burgenland", name: "Burgenland", country: "AT", lat: 47.55, lon: 16.55 },
  { id: "steiermark", name: "Steiermark", country: "AT", lat: 47.3, lon: 15.0 },
  { id: "kaernten", name: "Kärnten", country: "AT", lat: 46.85, lon: 14.05 },
];

export const COUNTRY_NAMES: Record<Country, string> = {
  AT: "Österreich",
  DE: "Deutschland",
  CH: "Schweiz",
};

export const WORDS = wordsData as Word[];

/** Map a word's exact origin region onto one of the 37 guessable regions. */
export function regionIdForWord(word: Word): string {
  const r = word.region;
  if (word.country === "AT") {
    if (r.startsWith("Wien")) return "wien";
    if (r.startsWith("Niederösterreich")) return "niederoesterreich";
    if (r.startsWith("Burgenland")) return "burgenland";
    if (r.startsWith("Oberösterreich")) return "oberoesterreich";
    if (r.startsWith("Salzburg")) return "salzburg";
    if (r.startsWith("Tirol")) return "tirol";
    if (r.startsWith("Vorarlberg")) return "vorarlberg";
    if (r.startsWith("Steiermark")) return "steiermark";
    return "kaernten";
  }
  if (word.country === "DE") {
    if (r.startsWith("Bayern")) return "bayern";
    if (r.startsWith("Franken")) return "franken";
    if (r.startsWith("Schwaben")) return "schwaben";
    if (r.startsWith("Baden")) return "baden";
    if (r.startsWith("Sachsen")) return "sachsen";
    if (r.startsWith("Thüringen")) return "thueringen";
    if (r.startsWith("Berlin")) return "berlin";
    if (r.startsWith("Brandenburg")) return "brandenburg";
    if (r.startsWith("Norden") || r.startsWith("Hamburg")) return "norden";
    if (r.includes("Köln") || r.includes("Rheinland")) return "rheinland-koeln";
    if (r.startsWith("Ruhrgebiet")) return "ruhrgebiet";
    if (r.includes("Westfalen")) return "westfalen";
    if (r.startsWith("Hessen")) return "hessen";
    if (r.startsWith("Saarland")) return "saarland";
    return "pfalz";
  }
  // CH
  if (r.startsWith("Zürich")) return "zuerich";
  if (r.startsWith("Bern")) return "bern";
  if (r.startsWith("Basel")) return "basel";
  if (r.startsWith("Wallis")) return "wallis";
  if (r.startsWith("Graubünden")) return "graubuenden";
  if (r.startsWith("Appenzell")) return "appenzell";
  if (r.startsWith("St. Gallen")) return "st-gallen";
  if (r.startsWith("Thurgau")) return "thurgau";
  if (r.startsWith("Schaffhausen")) return "schaffhausen";
  if (r.startsWith("Aargau")) return "aargau";
  if (r.startsWith("Glarus")) return "glarus";
  if (r.startsWith("Solothurn")) return "solothurn";
  return "luzern";
}

export function regionById(id: string): GameRegion {
  const region = REGIONS.find((r) => r.id === id);
  if (!region) throw new Error(`Unknown region: ${id}`);
  return region;
}

/** Slug of a word, e.g. "hawara", "pfiat-di". Kept for the planned
 * audio files (sources in audio-src/, not shipped yet). */
export function wordSlug(word: Word): string {
  return word.word
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}


/* ---------- Daily word (deterministic, Europe/Vienna) ---------- */

const EPOCH = Date.UTC(2026, 11, 25); // Dialektle #1 = 25.12.2026

export function viennaToday(): { key: string; dayNumber: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Vienna",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const y = get("year");
  const m = get("month");
  const d = get("day");
  const dayNumber = Math.floor((Date.UTC(y, m - 1, d) - EPOCH) / 86_400_000) + 1;
  return { key: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, dayNumber };
}

/** Seeded shuffle so the daily order is fixed but not the list order. */
function shuffledWords(words: Word[], seedStart: number): Word[] {
  const arr = [...words];
  let seed = seedStart;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* The first 100 days are frozen: they keep the exact order the game
   launched with on 25.12.2026, so already played and near days never
   change retroactively when the database grows. Words added later
   (id > 100) are shuffled separately and appended after day 100;
   the full cycle then repeats. Future additions must keep this
   scheme — never reshuffle the whole list. */
const DAILY_ORDER = [
  ...shuffledWords(WORDS.filter((w) => w.id <= 100), 20261225),
  ...shuffledWords(WORDS.filter((w) => w.id > 100), 20261226),
];

export function dailyWord(dayNumber: number): Word {
  const idx = (((dayNumber - 1) % DAILY_ORDER.length) + DAILY_ORDER.length) % DAILY_ORDER.length;
  return DAILY_ORDER[idx];
}

/* ---------- Feedback: proximity + direction arrow ---------- */

function distanceKm(a: GameRegion, b: GameRegion): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)));
}

/** Coarse proximity hint — deliberately no kilometre figure. */
export function proximityLabel(a: GameRegion, b: GameRegion): string {
  const km = distanceKm(a, b);
  if (km <= 75) return "sehr nah";
  if (km <= 180) return "nah";
  if (km <= 350) return "weiter weg";
  return "weit weg";
}

const DIRECTIONS = [
  { arrow: "↑", label: "Norden" },
  { arrow: "↗", label: "Nordosten" },
  { arrow: "→", label: "Osten" },
  { arrow: "↘", label: "Südosten" },
  { arrow: "↓", label: "Süden" },
  { arrow: "↙", label: "Südwesten" },
  { arrow: "←", label: "Westen" },
  { arrow: "↖", label: "Nordwesten" },
] as const;

/** Direction from the guessed region `a` to the target region `b`,
 *  in eight compass directions. Shown on every wrong guess. */
export function directionHint(
  a: GameRegion,
  b: GameRegion,
): { arrow: string; label: string } {
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return DIRECTIONS[Math.round(bearing / 45) % 8];
}
