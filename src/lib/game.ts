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

/** 20 guessable regions across the DACH area. */
export const REGIONS: GameRegion[] = [
  // Deutschland
  { id: "norden", name: "Norden & Hamburg", country: "DE", lat: 53.6, lon: 9.9 },
  { id: "berlin-brandenburg", name: "Berlin & Brandenburg", country: "DE", lat: 52.5, lon: 13.4 },
  { id: "rheinland-ruhr", name: "Rheinland, Ruhr & Westfalen", country: "DE", lat: 51.3, lon: 7.1 },
  { id: "sachsen-thueringen", name: "Sachsen & Thüringen", country: "DE", lat: 50.9, lon: 13.0 },
  { id: "hessen-saar-pfalz", name: "Hessen, Saarland & Pfalz", country: "DE", lat: 49.9, lon: 7.6 },
  { id: "bayern-franken", name: "Bayern & Franken", country: "DE", lat: 49.0, lon: 11.2 },
  { id: "schwaben-baden", name: "Schwaben & Baden", country: "DE", lat: 48.6, lon: 9.0 },
  // Schweiz
  { id: "basel", name: "Basel", country: "CH", lat: 47.56, lon: 7.59 },
  { id: "zuerich", name: "Zürich", country: "CH", lat: 47.37, lon: 8.54 },
  { id: "ostschweiz", name: "Ostschweiz", country: "CH", lat: 47.4, lon: 9.35 },
  { id: "zentralschweiz", name: "Zentralschweiz & Mittelland", country: "CH", lat: 47.1, lon: 8.15 },
  { id: "bern", name: "Bern", country: "CH", lat: 46.95, lon: 7.45 },
  { id: "wallis", name: "Wallis", country: "CH", lat: 46.2, lon: 7.6 },
  { id: "graubuenden", name: "Graubünden", country: "CH", lat: 46.65, lon: 9.6 },
  // Österreich
  { id: "vorarlberg", name: "Vorarlberg", country: "AT", lat: 47.25, lon: 9.9 },
  { id: "tirol", name: "Tirol", country: "AT", lat: 47.25, lon: 11.4 },
  { id: "ooe-salzburg", name: "Oberösterreich & Salzburg", country: "AT", lat: 47.9, lon: 13.6 },
  { id: "sued-oesterreich", name: "Kärnten & Steiermark", country: "AT", lat: 46.9, lon: 14.6 },
  { id: "ost-oesterreich", name: "Niederösterreich & Burgenland", country: "AT", lat: 47.9, lon: 16.2 },
  { id: "wien", name: "Wien", country: "AT", lat: 48.2, lon: 16.37 },
];

export const COUNTRY_NAMES: Record<Country, string> = {
  AT: "Österreich",
  DE: "Deutschland",
  CH: "Schweiz",
};

export const WORDS = wordsData as Word[];

/** Map a word's exact origin region onto one of the 20 guessable regions. */
export function regionIdForWord(word: Word): string {
  const r = word.region;
  if (word.country === "AT") {
    if (r === "Wien") return "wien";
    if (r.startsWith("Niederösterreich") || r.startsWith("Burgenland")) return "ost-oesterreich";
    if (r.startsWith("Oberösterreich") || r.startsWith("Salzburg")) return "ooe-salzburg";
    if (r.startsWith("Tirol")) return "tirol";
    if (r.startsWith("Vorarlberg")) return "vorarlberg";
    return "sued-oesterreich"; // Kärnten, Steiermark
  }
  if (word.country === "DE") {
    if (r.startsWith("Bayern") || r.startsWith("Franken")) return "bayern-franken";
    if (r.startsWith("Schwaben") || r.startsWith("Baden")) return "schwaben-baden";
    if (r.startsWith("Sachsen") || r.startsWith("Thüringen")) return "sachsen-thueringen";
    if (r.startsWith("Berlin") || r.startsWith("Brandenburg")) return "berlin-brandenburg";
    if (r.startsWith("Norden") || r.startsWith("Hamburg")) return "norden";
    if (r.includes("Köln") || r.includes("Rheinland") || r.startsWith("Ruhrgebiet") || r.includes("Westfalen"))
      return "rheinland-ruhr";
    return "hessen-saar-pfalz"; // Hessen, Saarland, Pfalz
  }
  // CH
  if (r.startsWith("Zürich")) return "zuerich";
  if (r.startsWith("Bern")) return "bern";
  if (r.startsWith("Basel")) return "basel";
  if (r.startsWith("Wallis")) return "wallis";
  if (r.startsWith("Graubünden")) return "graubuenden";
  if (
    r.startsWith("Appenzell") ||
    r.startsWith("St. Gallen") ||
    r.startsWith("Thurgau") ||
    r.startsWith("Schaffhausen")
  )
    return "ostschweiz";
  return "zentralschweiz"; // Luzern, Glarus, Solothurn, Aargau
}

export function regionById(id: string): GameRegion {
  const region = REGIONS.find((r) => r.id === id);
  if (!region) throw new Error(`Unknown region: ${id}`);
  return region;
}

/** Slug used for the audio file of a word, e.g. "hawara", "pfiat-di". */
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

export function audioPath(word: Word): string {
  return `/audio/${word.id}-${wordSlug(word)}.mp3`;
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
function shuffledWords(): Word[] {
  const arr = [...WORDS];
  let seed = 20261225;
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

const DAILY_ORDER = shuffledWords();

export function dailyWord(dayNumber: number): Word {
  const idx = (((dayNumber - 1) % DAILY_ORDER.length) + DAILY_ORDER.length) % DAILY_ORDER.length;
  return DAILY_ORDER[idx];
}

/* ---------- Feedback: distance + direction ---------- */

export function distanceKm(a: GameRegion, b: GameRegion): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)));
}

const ARROWS = ["⬆️", "↗️", "➡️", "↘️", "⬇️", "↙️", "⬅️", "↖️"];

/** Arrow pointing from the guessed region towards the correct region. */
export function directionArrow(from: GameRegion, to: GameRegion): string {
  const dLat = to.lat - from.lat;
  const dLon = (to.lon - from.lon) * Math.cos((from.lat * Math.PI) / 180);
  const angle = Math.atan2(dLon, dLat); // 0 = north, clockwise
  const idx = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
  return ARROWS[idx];
}
