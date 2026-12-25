"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COUNTRY_NAMES,
  REGIONS,
  WORDS,
  audioPath,
  dailyWord,
  directionArrow,
  proximityLabel,
  regionById,
  regionIdForWord,
  viennaToday,
  type Country,
  type Word,
} from "@/lib/game";

const MAX_GUESSES = 5;
const COUNTRY_ORDER: Country[] = ["AT", "DE", "CH"];
const COUNTRY_COLOR: Record<Country, string> = {
  AT: "var(--at)",
  DE: "var(--de)",
  CH: "var(--ch)",
};

interface Stats {
  played: number;
  won: number;
  streak: number;
  bestStreak: number;
  lastDay: number;
}

interface DailyState {
  day: number;
  guesses: string[];
  finished: boolean;
  won: boolean;
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}


/* ---- One quiet DACH map: country surfaces + small region pins ----
   No region/Bundesland areas are drawn and there is no separate
   Switzerland inset. Neighbouring countries are omitted; the map ground
   itself is one continuous paper surface, so no white gaps appear. */
const MAP_W = 500;
const MAP_H = 560;

type Pt = [number, number];
type LatLon = [number, number];

/** Fit DACH into the frame with a latitude correction, so the countries
 *  keep their real proportions and fill the single map surface. */
function projectMain(lat: number, lon: number): Pt {
  const lonMin = 5.55;
  const lonMax = 17.45;
  const latMin = 45.65;
  const latMax = 55.2;
  const lonScale = Math.cos((50.4 * Math.PI) / 180);
  const scale = Math.min(
    MAP_W / ((lonMax - lonMin) * lonScale),
    MAP_H / (latMax - latMin),
  );
  const drawnW = (lonMax - lonMin) * lonScale * scale;
  const drawnH = (latMax - latMin) * scale;
  return [
    (MAP_W - drawnW) / 2 + (lon - lonMin) * lonScale * scale,
    (MAP_H - drawnH) / 2 + (latMax - lat) * scale,
  ];
}

/* Simplified outlines with shared borders: neighbouring DACH countries
   use the exact same border points, so no seams open up between them. */
const DE_AT_BORDER: LatLon[] = [
  [47.55, 9.68], [47.42, 10.15], [47.57, 10.7], [47.42, 11.27],
  [47.58, 12.17], [47.72, 12.88], [47.48, 13.05], [47.68, 13.35],
  [48.57, 13.45],
];
const DE_CZ_BORDER: LatLon[] = [
  [48.57, 13.45], [49.05, 13.25], [49.35, 12.85], [49.75, 12.45],
  [50.05, 12.15], [50.35, 12.55], [50.75, 13.45], [50.85, 14.05],
  [50.9, 14.85],
];
const AT_CZ_BORDER: LatLon[] = [
  [48.57, 13.45], [48.78, 14.05], [48.85, 14.65], [48.85, 15.25],
  [48.75, 15.85], [48.77, 16.0], [48.72, 16.38], [48.7, 16.87],
  [48.35, 16.95], [48.15, 17.05],
];
const CH_DE_BORDER: LatLon[] = [
  [47.59, 7.59], [47.68, 8.65], [47.65, 9.15], [47.55, 9.68],
];
const CH_AT_BORDER: LatLon[] = [
  [47.55, 9.68], [47.25, 9.85], [47.05, 10.25], [46.65, 10.45],
];
const DE_WEST_BORDER: LatLon[] = [
  [47.59, 7.59], [48.05, 7.85], [48.95, 8.25], [49.25, 7.85],
  [49.25, 6.95], [49.55, 6.45], [49.85, 6.15], [50.15, 6.05],
  [50.75, 6.05], [51.85, 6.05], [52.25, 6.65], [52.65, 7.05],
  [53.65, 6.75],
];
const AT_SOUTH_BORDER: LatLon[] = [
  [46.65, 10.45], [46.83, 10.51], [47.0, 11.5], [46.75, 12.45],
  [46.62, 13.85], [46.62, 14.65], [46.75, 15.95], [46.85, 16.45],
  [47.35, 16.85], [47.65, 16.75], [47.95, 16.85], [48.15, 17.05],
];
const CH_SOUTH_BORDER: LatLon[] = [
  [46.42, 6.15], [46.25, 6.85], [45.95, 7.35], [45.98, 7.95],
  [46.05, 8.55], [46.25, 8.95], [46.35, 9.45], [46.45, 10.05],
  [46.65, 10.45],
];

const OUTLINES: Record<Country, LatLon[]> = {
  DE: [
    [53.65, 6.75], [53.55, 7.25], [53.65, 8.1], [53.9, 8.7],
    [54.9, 8.65], [54.75, 9.55], [54.4, 10.15], [53.95, 10.85],
    [54.15, 12.1], [54.35, 13.45], [53.95, 14.25], [53.65, 14.55],
    [52.85, 14.55], [52.35, 14.55], [51.15, 15.0],
    ...[...DE_CZ_BORDER].reverse(),
    ...[...DE_AT_BORDER].reverse().slice(1),
    ...[...CH_DE_BORDER].reverse().slice(1),
    ...DE_WEST_BORDER.slice(1, -1),
  ],
  CH: [
    ...CH_DE_BORDER,
    ...CH_AT_BORDER.slice(1),
    ...[...CH_SOUTH_BORDER].reverse().slice(1),
    [46.52, 6.63], [47.0, 6.93], [47.14, 7.25], [47.36, 7.34],
  ],
  AT: [
    ...DE_AT_BORDER,
    ...AT_CZ_BORDER.slice(1),
    ...[...AT_SOUTH_BORDER].reverse().slice(1),
    ...[...CH_AT_BORDER].reverse().slice(1, -1),
  ],
};

function outlinePoints(country: Country): string {
  return OUTLINES[country].map(([lat, lon]) => projectMain(lat, lon).join(",")).join(" ");
}

/* Pins sit on the geographic centre of each region (REGIONS in game.ts).
   A few display nudges remain, where the true centre would overlap a
   neighbour pin or sit on (Salzburg: just outside) the simplified
   outline — those pins move minimally into their own country: Vorarlberg
   and Salzburg into Austria, Baden and Saarland away from the western
   border, Basel/Schaffhausen/Thurgau off the northern Swiss border,
   Appenzell inside St. Gallen. Game coordinates — and with them
   proximity/direction feedback — are unchanged. */
const PIN_POSITIONS: Record<string, LatLon> = {
  baden: [48.55, 8.3],
  saarland: [49.38, 7.08],
  basel: [47.5, 7.7],
  schaffhausen: [47.58, 8.6],
  thurgau: [47.52, 9.05],
  "st-gallen": [47.15, 9.22],
  appenzell: [47.4, 9.48],
  vorarlberg: [47.3, 10.05],
  salzburg: [47.52, 13.38],
};

interface MapProps {
  guesses: string[];
  selected: string | null;
  onSelect: (id: string) => void;
}

function AtlasMap({ guesses, selected, onSelect }: MapProps) {
  const selectedRegion = selected ? regionById(selected) : null;
  const selectedPos = selectedRegion
    ? projectMain(...(PIN_POSITIONS[selectedRegion.id] ?? [selectedRegion.lat, selectedRegion.lon]))
    : null;
  const labelW = selectedRegion ? selectedRegion.name.length * 6.4 + 18 : 0;
  const labelX = selectedPos
    ? Math.min(Math.max(selectedPos[0], labelW / 2 + 4), MAP_W - labelW / 2 - 4)
    : 0;
  const labelY = selectedPos ? (selectedPos[1] > 42 ? selectedPos[1] - 24 : selectedPos[1] + 30) : 0;

  return (
    <div className="map-wrap">
      <svg
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        width="100%"
        role="img"
        aria-label="Eine Karte von Deutschland, Österreich und der Schweiz mit kleinen Pins für die 37 Regionen"
      >
        <defs>
          <filter id="paper-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" />
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.36  0 0 0 0 0.18  0 0 0 0.04 0" />
          </filter>
        </defs>

        {/* One continuous paper ground — no neighbour countries, no gaps. */}
        <rect x={0} y={0} width={MAP_W} height={MAP_H} className="map-ground" />

        {(["DE", "CH", "AT"] as Country[]).map((country) => (
          <polygon
            key={country}
            points={outlinePoints(country)}
            className="country-shape"
            fill={COUNTRY_COLOR[country]}
            fillOpacity={0.13}
            stroke={COUNTRY_COLOR[country]}
          />
        ))}

        <text x={projectMain(52.15, 9.55)[0]} y={projectMain(52.15, 9.55)[1]} className="map-country">
          Deutschland
        </text>
        <text x={projectMain(47.88, 14.72)[0]} y={projectMain(47.88, 14.72)[1]} className="map-country">
          Österreich
        </text>
        <text x={projectMain(46.32, 8.55)[0]} y={projectMain(46.32, 8.55)[1]} className="map-country map-country-small">
          Schweiz
        </text>

        {REGIONS.map((region) => {
          const [x, y] = projectMain(...(PIN_POSITIONS[region.id] ?? [region.lat, region.lon]));
          const guessed = guesses.includes(region.id);
          const isSelected = selected === region.id;
          return (
            <g
              key={region.id}
              className={`region-pin${guessed ? " guessed" : ""}${isSelected ? " selected" : ""}`}
              onClick={() => onSelect(region.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(region.id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={guessed ? `${region.name} (bereits geraten)` : region.name}
              aria-pressed={isSelected}
            >
              <title>{region.name}</title>
              <circle cx={x} cy={y} r={region.country === "CH" ? 11 : 15} className="pin-hit" />
              {isSelected && <circle cx={x} cy={y} r={10.5} className="pin-ring" />}
              <circle
                cx={x}
                cy={y}
                r={isSelected ? 6 : 4.2}
                className="pin-dot"
                fill={isSelected ? "var(--fir)" : COUNTRY_COLOR[region.country]}
              />
            </g>
          );
        })}

        {selectedRegion && selectedPos && (
          <g className="pin-label" pointerEvents="none">
            <rect x={labelX - labelW / 2} y={labelY - 12} width={labelW} height={24} rx={12} className="pin-label-bg" />
            <text x={labelX} y={labelY + 4} textAnchor="middle" className="pin-label-text">
              {selectedRegion.name}
            </text>
          </g>
        )}

        <rect x={0} y={0} width={MAP_W} height={MAP_H} filter="url(#paper-grain)" pointerEvents="none" />
      </svg>
    </div>
  );
}

export default function Game() {
  const { dayNumber } = useMemo(viennaToday, []);
  const todayWord = useMemo(() => dailyWord(dayNumber), [dayNumber]);

  const [mode, setMode] = useState<"daily" | "practice">("daily");
  const [practiceWord, setPracticeWord] = useState<Word>(() => WORDS[Math.floor(Math.random() * WORDS.length)]);
  const word = mode === "daily" ? todayWord : practiceWord;
  const correctRegionId = regionIdForWord(word);
  const correctRegion = regionById(correctRegionId);

  const [guesses, setGuesses] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [regionsOpen, setRegionsOpen] = useState(false);
  const [stats, setStats] = useState<Stats>({ played: 0, won: 0, streak: 0, bestStreak: 0, lastDay: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [challenge, setChallenge] = useState<{ attempts: number; day: number } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const scrollToResultRef = useRef(false);
  const restoredRef = useRef(false);

  const finished = guesses.includes(correctRegionId) || guesses.length >= MAX_GUESSES;
  const won = guesses.includes(correctRegionId);

  /* Restore daily progress + stats, read challenge link.
     Runs once after hydration, since localStorage is client-only. */
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from localStorage after hydration */
    const storedStats = load<Stats>("dialektle-stats", {
      played: 0, won: 0, streak: 0, bestStreak: 0, lastDay: 0,
    });
    setStats(storedStats);
    const daily = load<DailyState | null>("dialektle-daily", null);
    if (daily && daily.day === dayNumber) setGuesses(daily.guesses.filter((id) => REGIONS.some((r) => r.id === id)));
    restoredRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const c = params.get("challenge");
    const d = params.get("day");
    if (c && d) {
      const attempts = Number(c);
      const day = Number(d);
      if (Number.isInteger(attempts) && attempts >= 1 && attempts <= MAX_GUESSES && day === dayNumber) {
        setChallenge({ attempts, day });
      }
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [dayNumber]);

  /* Persist daily progress. */
  useEffect(() => {
    if (!restoredRef.current || mode !== "daily") return;
    save("dialektle-daily", { day: dayNumber, guesses, finished, won } satisfies DailyState);
  }, [guesses, finished, won, mode, dayNumber]);

  /* After confirming a guess, scroll down to the result rows below the
     map so the player sees the feedback without scrolling manually. */
  useEffect(() => {
    if (!scrollToResultRef.current) return;
    scrollToResultRef.current = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }, 60);
    return () => window.clearTimeout(t);
  }, [guesses]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  const switchMode = (next: "daily" | "practice") => {
    if (next === mode) return;
    stopAudio();
    setSelected(null);
    if (next === "practice") {
      setPracticeWord(WORDS[Math.floor(Math.random() * WORDS.length)]);
      setGuesses([]);
    } else {
      const daily = load<DailyState | null>("dialektle-daily", null);
      setGuesses(daily && daily.day === dayNumber ? daily.guesses.filter((id) => REGIONS.some((r) => r.id === id)) : []);
    }
    setMode(next);
  };

  const nextPractice = () => {
    stopAudio();
    setSelected(null);
    setGuesses([]);
    setPracticeWord((prev) => {
      let next = WORDS[Math.floor(Math.random() * WORDS.length)];
      while (next.id === prev.id) next = WORDS[Math.floor(Math.random() * WORDS.length)];
      return next;
    });
  };

  function stopAudio() {
    audioRef.current?.pause();
    setPlaying(false);
  }

  const toggleAudio = () => {
    if (playing) {
      stopAudio();
      return;
    }
    const audio = new Audio(audioPath(word));
    audioRef.current = audio;
    audio.onended = () => setPlaying(false);
    audio.onerror = () => {
      setPlaying(false);
      showToast("Audio konnte nicht geladen werden.");
    };
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        setPlaying(false);
        showToast("Audio konnte nicht abgespielt werden.");
      });
  };

  const submitGuess = () => {
    if (!selected || finished || guesses.includes(selected)) return;
    const nextGuesses = [...guesses, selected];
    scrollToResultRef.current = true;
    setGuesses(nextGuesses);
    setSelected(null);

    /* Update stats once, when the daily game finishes with this guess. */
    const nowWon = nextGuesses.includes(correctRegionId);
    const nowFinished = nowWon || nextGuesses.length >= MAX_GUESSES;
    if (mode === "daily" && nowFinished) {
      setStats((prev) => {
        if (prev.lastDay === dayNumber) return prev;
        const streak = nowWon ? (prev.lastDay === dayNumber - 1 ? prev.streak + 1 : 1) : 0;
        const next: Stats = {
          played: prev.played + 1,
          won: prev.won + (nowWon ? 1 : 0),
          streak,
          bestStreak: Math.max(prev.bestStreak, streak),
          lastDay: dayNumber,
        };
        save("dialektle-stats", next);
        return next;
      });
    }
  };

  const shareText = () => {
    const rows = guesses.map((id) => {
      if (id === correctRegionId) return "🟩";
      return regionById(id).country === word.country ? "🟨" : "⬜";
    });
    const score = won ? `${guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
    const base =
      mode === "daily"
        ? `Dialektle #${dayNumber} ${score}\n${rows.join("")}\nWo sagt man „${word.word}“?`
        : `Dialektle Üben ${score}\n${rows.join("")}\nWo sagt man „${word.word}“?`;
    return mode === "daily" && won
      ? `${base}\nhttps://dialektle.com/?challenge=${guesses.length}&day=${dayNumber}`
      : `${base}\nhttps://dialektle.com`;
  };

  const share = async () => {
    const text = shareText();
    try {
      if (navigator.share) {
        await navigator.share({ text });
        showToast("Geteilt ✓");
        return;
      }
      throw new Error("no share api");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(text);
        showToast("Ergebnis kopiert ✓");
      } catch {
        showToast("Kopieren nicht möglich.");
      }
    }
  };

  const challengeResult =
    challenge && mode === "daily" && finished
      ? won && guesses.length < challenge.attempts
        ? "🏆 Challenge geschlagen — du warst schneller!"
        : won && guesses.length === challenge.attempts
          ? "🤝 Gleichstand mit der Challenge!"
          : "💪 Challenge diesmal nicht geschlagen."
      : null;

  return (
    <div>
      <div className="mode-tabs" role="tablist" aria-label="Spielmodus">
        <button type="button" role="tab" aria-selected={mode === "daily"} className={mode === "daily" ? "active" : ""} onClick={() => switchMode("daily")}>
          Tageswort
        </button>
        <button type="button" role="tab" aria-selected={mode === "practice"} className={mode === "practice" ? "active" : ""} onClick={() => switchMode("practice")}>
          Üben
        </button>
      </div>

      <section className="card" aria-label="Tageswort">
        <div className="day-label">
          {mode === "daily" ? `Dialektle #${dayNumber} · 5 Versuche` : "Üben · 5 Versuche"}
        </div>
        <div className="word serif">{word.word}</div>
        <div className="gold-rule" />
        <div className="listen-row">
          <button type="button" className={`listen-btn${playing ? " playing" : ""}`} onClick={toggleAudio} aria-label={playing ? "Aussprache stoppen" : "Wort anhören"}>
            {playing ? "⏸ Stopp" : "🔊 Anhören"}
          </button>
        </div>
        <p className="prompt">Wo sagt man dieses Wort? Tippe eine Region auf der Karte an.</p>
        {challenge && mode === "daily" && (
          <div className="challenge-banner">
            ⚔️ Freundes-Challenge: Schaffe es in weniger als {challenge.attempts}{" "}
            {challenge.attempts === 1 ? "Versuch" : "Versuchen"}!
            {challengeResult && <div style={{ marginTop: 6, fontWeight: 700 }}>{challengeResult}</div>}
          </div>
        )}
      </section>

      {!finished && (
        <>
          <section className="card map-card" aria-label="DACH-Karte">
            <div className="map-title">Karte — Region antippen</div>
            <AtlasMap guesses={guesses} selected={selected} onSelect={setSelected} />
          </section>

          <div className="region-dropdown">
            <button
              type="button"
              className="region-dropdown-toggle"
              aria-expanded={regionsOpen}
              aria-controls="region-list"
              onClick={() => setRegionsOpen((open) => !open)}
            >
              <span>Alle Regionen</span>
              <span className={`region-dropdown-chevron${regionsOpen ? " open" : ""}`} aria-hidden="true">▾</span>
            </button>
            {regionsOpen && (
              <div className="region-groups" id="region-list">
                {COUNTRY_ORDER.map((country) => (
                  <div key={country} className="region-group">
                    <h3>
                      <span className="guess-dot" style={{ background: COUNTRY_COLOR[country], display: "inline-block", marginRight: 8 }} />
                      {COUNTRY_NAMES[country]}
                    </h3>
                    <div className="chips">
                      {REGIONS.filter((r) => r.country === country).map((region) => (
                        <button
                          key={region.id}
                          type="button"
                          className={`chip${selected === region.id ? " selected" : ""}${guesses.includes(region.id) ? " guessed" : ""}`}
                          onClick={() => setSelected(region.id)}
                          aria-pressed={selected === region.id}
                        >
                          {region.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="guess-bar">
            <button
              type="button"
              className="guess-btn"
              disabled={!selected || guesses.includes(selected)}
              onClick={submitGuess}
            >
              {selected
                ? guesses.includes(selected)
                  ? `Bereits geraten: ${regionById(selected).name}`
                  : `Tipp abgeben: ${regionById(selected).name}`
                : "Region wählen"}
            </button>
          </div>
        </>
      )}

      <div className="guesses" aria-label="Deine Versuche" ref={resultRef}>
        {Array.from({ length: MAX_GUESSES }, (_, i) => {
          const id = guesses[i];
          if (!id) {
            return (
              <div key={i} className={`guess-row empty${i === guesses.length && !finished ? " active" : ""}`}>
                <span className="guess-name">Versuch {i + 1}</span>
                <span className="guess-feedback">—</span>
              </div>
            );
          }
          const region = regionById(id);
          const correct = id === correctRegionId;
          return (
            <div key={i} className="guess-row">
              <span className="guess-dot" style={{ background: correct ? "var(--good)" : COUNTRY_COLOR[region.country] }} />
              <span className="guess-name">{region.name}</span>
              <span className="guess-feedback">
                {correct
                  ? "🎯 Richtig!"
                  : `${proximityLabel(region, correctRegion)} ${directionArrow(region, correctRegion)}${
                      region.country === word.country ? " · richtiges Land" : ""
                    }`}
              </span>
            </div>
          );
        })}
      </div>

      {finished && (
        <section className="card reveal" aria-label="Auflösung">
          <h2 className="serif">
            {won
              ? guesses.length === 1
                ? "🎯 Auf Anhieb!"
                : guesses.length <= 3
                  ? "✨ Stark!"
                  : "💪 Geschafft!"
              : "🎲 Knapp daneben!"}
          </h2>
          <p className="origin">
            „{word.word}“ sagt man in <b>{word.region}</b> ({COUNTRY_NAMES[word.country]})
          </p>
          <p className="meaning">
            Bedeutung: <b>{word.meaning}</b>
          </p>
          <p className="example">„{word.example}“</p>
          <p className="example-translation">{word.exampleTranslation}</p>
          <p className="note">{word.note}</p>
          <button type="button" className="share-btn" onClick={share}>
            Ergebnis teilen
          </button>
          {mode === "practice" && (
            <button type="button" className="next-btn" onClick={nextPractice}>
              Nächstes Wort
            </button>
          )}
          {mode === "daily" && <p className="note">Morgen gibt es ein neues Wort. Bis dahin: Üben-Modus!</p>}
        </section>
      )}

      <div className="stats" aria-label="Statistik">
        <div className="stat"><b>{stats.played}</b><span>Gespielt</span></div>
        <div className="stat"><b>{stats.played ? Math.round((stats.won / stats.played) * 100) : 0}%</b><span>Gewonnen</span></div>
        <div className="stat"><b>🔥 {stats.streak}</b><span>Serie</span></div>
        <div className="stat"><b>{stats.bestStreak}</b><span>Beste Serie</span></div>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
