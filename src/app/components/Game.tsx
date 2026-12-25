"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COUNTRY_NAMES,
  REGIONS,
  WORDS,
  audioPath,
  dailyWord,
  directionArrow,
  distanceKm,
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


/* ---- Atlas map: quiet region areas instead of pins ----
   Each region is a soft area (Voronoi cell around its centre, clipped to
   the country outline, corners rounded) on a paper ground. Switzerland
   gets a magnified inset, like in a printed atlas, so its many small
   cantons stay calm and tappable. */
const MAP_W = 520;
const MAP_H = 540;

type Pt = [number, number];

function makeProjector(lonMin: number, lonMax: number, latMin: number, latMax: number, w: number, h: number) {
  return (lat: number, lon: number): Pt => [
    ((lon - lonMin) / (lonMax - lonMin)) * w,
    ((latMax - lat) / (latMax - latMin)) * h,
  ];
}

const projectMain = makeProjector(5.45, 17.55, 45.65, 55.15, MAP_W, MAP_H);
const INSET_W = 250;
const INSET_H = 178;
const projectInset = makeProjector(5.75, 10.65, 45.75, 47.95, INSET_W, INSET_H);

/* Simplified outlines with shared borders: neighbouring countries use the
   exact same border points, so no white seams open up between them. */
type LatLon = [number, number];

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
const CZ_NORTH_BORDER: LatLon[] = [
  [50.9, 14.85], [50.75, 15.35], [50.55, 16.15], [50.2, 16.85],
  [49.95, 17.55], [49.55, 18.05],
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

/* Neighbouring land as a quiet paper surface, so Czechia/Poland and the
   other surroundings do not read as empty white space. */
const NEIGHBOURS: { name: string; points: LatLon[]; label?: LatLon }[] = [
  {
    name: "Tschechien",
    label: [49.72, 15.3],
    points: [
      ...DE_CZ_BORDER,
      ...CZ_NORTH_BORDER.slice(1),
      [48.95, 17.85], [48.15, 17.05],
      ...[...AT_CZ_BORDER].reverse().slice(1),
    ],
  },
  {
    name: "Polen",
    label: [52.55, 16.25],
    points: [
      [53.95, 14.25], [53.65, 14.55], [52.85, 14.55], [52.35, 14.55],
      [51.15, 15.0], [50.9, 14.85],
      ...CZ_NORTH_BORDER.slice(1),
      [54.65, 18.05], [54.55, 16.8], [54.35, 15.5],
    ],
  },
  {
    name: "Frankreich",
    label: [48.55, 6.02],
    points: [
      [53.65, 6.75], [53.35, 5.45], [45.65, 5.45], [46.42, 6.15],
      [46.52, 6.63], [47.0, 6.93], [47.14, 7.25], [47.36, 7.34], [47.59, 7.59],
      ...DE_WEST_BORDER.slice(1),
    ],
  },
  {
    name: "Italien",
    label: [45.92, 11.7],
    points: [
      ...CH_SOUTH_BORDER,
      ...AT_SOUTH_BORDER.slice(1),
      [48.7, 17.55], [45.65, 17.55], [45.65, 5.45],
    ],
  },
];

function outlinePoints(country: Country, project: (lat: number, lon: number) => Pt): string {
  return OUTLINES[country].map(([lat, lon]) => project(lat, lon).join(",")).join(" ");
}

function pointsOf(points: LatLon[], project: (lat: number, lon: number) => Pt): string {
  return points.map(([lat, lon]) => project(lat, lon).join(",")).join(" ");
}

/** Voronoi cell of points[i] within the bbox, via half-plane clipping. */
function voronoiCell(points: Pt[], i: number, w: number, h: number): Pt[] {
  let poly: Pt[] = [[-40, -40], [w + 40, -40], [w + 40, h + 40], [-40, h + 40]];
  const [px, py] = points[i];
  for (let j = 0; j < points.length; j++) {
    if (j === i) continue;
    const [qx, qy] = points[j];
    const mx = (px + qx) / 2;
    const my = (py + qy) / 2;
    const dx = qx - px;
    const dy = qy - py;
    const next: Pt[] = [];
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k];
      const b = poly[(k + 1) % poly.length];
      const da = (a[0] - mx) * dx + (a[1] - my) * dy;
      const db = (b[0] - mx) * dx + (b[1] - my) * dy;
      if (da <= 0) next.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db);
        next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    poly = next;
    if (poly.length === 0) break;
  }
  return poly;
}

/** Chaikin corner-cutting: turns the sharp cell into a soft, organic area. */
function soften(poly: Pt[], iterations = 1): Pt[] {
  let pts = poly;
  for (let n = 0; n < iterations; n++) {
    const next: Pt[] = [];
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k];
      const b = pts[(k + 1) % pts.length];
      next.push([a[0] * 0.94 + b[0] * 0.06, a[1] * 0.94 + b[1] * 0.06]);
      next.push([a[0] * 0.06 + b[0] * 0.94, a[1] * 0.06 + b[1] * 0.94]);
    }
    pts = next;
  }
  return pts;
}

function pathOf(pts: Pt[]): string {
  return pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ") + " Z";
}

interface MapProps {
  guesses: string[];
  selected: string | null;
  onSelect: (id: string) => void;
}

/** Region areas of one country, clipped to its outline. */
function CountryAreas({ country, project, w, h, clipId, guesses, selected, onSelect }: {
  country: Country;
  project: (lat: number, lon: number) => Pt;
  w: number;
  h: number;
  clipId: string;
} & MapProps) {
  const regions = REGIONS.filter((r) => r.country === country);
  const points = regions.map((r) => project(r.lat, r.lon));
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <polygon points={outlinePoints(country, project)} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <polygon points={outlinePoints(country, project)} fill="var(--paper-card)" fillOpacity={0.92} />
        {regions.map((region, i) => {
          const cell = voronoiCell(points, i, w, h);
          const guessed = guesses.includes(region.id);
          const isSelected = selected === region.id;
          const tint = 0.09 + ((i * 37) % 5) * 0.022;
          return (
            <g key={region.id}>
              <path
                d={pathOf(soften(cell))}
                className={`region-area${guessed ? " guessed" : ""}${isSelected ? " selected" : ""}`}
                fill={isSelected ? "var(--fir)" : COUNTRY_COLOR[country]}
                fillOpacity={isSelected ? 0.5 : guessed ? 0.05 : tint}
              />
              <path
                d={pathOf(cell)}
                className="region-hit"
                onClick={() => !guessed && onSelect(region.id)}
                role="button"
                aria-label={region.name}
                aria-pressed={isSelected}
              >
                <title>{region.name}</title>
              </path>
              {guessed && (
                <text x={points[i][0]} y={points[i][1] + 4} textAnchor="middle" className="region-cross">×</text>
              )}
            </g>
          );
        })}
      </g>
      <polygon
        points={outlinePoints(country, project)}
        fill="none"
        stroke={COUNTRY_COLOR[country]}
        strokeOpacity={0.55}
        strokeWidth={1.4}
        strokeLinejoin="round"
        pointerEvents="none"
      />
    </>
  );
}

function AtlasMap({ guesses, selected, onSelect }: MapProps) {
  const [chX, chY] = projectMain(46.8, 8.2);
  return (
    <div className="map-wrap">
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} width="100%" role="img" aria-label="Karte von Deutschland und Österreich mit Regionsflächen, Schweiz als vergrößerte Detailansicht">
        <defs>
          <filter id="paper-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" />
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.36  0 0 0 0 0.18  0 0 0 0.05 0" />
          </filter>
        </defs>
        <rect x={0} y={0} width={MAP_W} height={MAP_H} className="map-sea" />
        {NEIGHBOURS.map((neighbour) => (
          <polygon key={neighbour.name} points={pointsOf(neighbour.points, projectMain)} className="neighbour-land" />
        ))}
        <CountryAreas country="DE" project={projectMain} w={MAP_W} h={MAP_H} clipId="clip-de" guesses={guesses} selected={selected} onSelect={onSelect} />
        <CountryAreas country="AT" project={projectMain} w={MAP_W} h={MAP_H} clipId="clip-at" guesses={guesses} selected={selected} onSelect={onSelect} />
        {/* Switzerland as one quiet area on the main map; cantons live in the inset */}
        <polygon points={outlinePoints("CH", projectMain)} fill="var(--ch)" fillOpacity={0.08} stroke="var(--ch)" strokeOpacity={0.55} strokeWidth={1.4} strokeLinejoin="round" />
        {NEIGHBOURS.filter((neighbour) => neighbour.label).map((neighbour) => {
          const [x, y] = projectMain(neighbour.label![0], neighbour.label![1]);
          return (
            <text key={neighbour.name} x={x} y={y} className="neighbour-label">
              {neighbour.name}
            </text>
          );
        })}
        <text x={chX} y={chY} className="map-country map-country-small">Schweiz</text>
        <text x={projectMain(52.35, 10.4)[0]} y={projectMain(52.35, 10.4)[1]} className="map-country">Deutschland</text>
        <text x={projectMain(47.62, 14.35)[0]} y={projectMain(47.62, 14.35)[1]} className="map-country">Österreich</text>
        <rect x={0} y={0} width={MAP_W} height={MAP_H} filter="url(#paper-grain)" pointerEvents="none" />
      </svg>
      <figure className="map-inset" aria-label="Schweiz, vergrößert">
        <svg viewBox={`0 0 ${INSET_W} ${INSET_H}`} width="100%" role="img" aria-label="Schweiz vergrößert mit Kantonen">
          <CountryAreas country="CH" project={projectInset} w={INSET_W} h={INSET_H} clipId="clip-ch" guesses={guesses} selected={selected} onSelect={onSelect} />
        </svg>
        <figcaption>Schweiz · vergrößert</figcaption>
      </figure>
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

  /* After confirming a guess, bring the result/feedback into view so the
     player does not have to scroll up manually. */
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
        <p className="prompt">Wo sagt man dieses Wort? Wähle eine Region auf der Karte oder in der Liste.</p>
        {challenge && mode === "daily" && (
          <div className="challenge-banner">
            ⚔️ Freundes-Challenge: Schaffe es in weniger als {challenge.attempts}{" "}
            {challenge.attempts === 1 ? "Versuch" : "Versuchen"}!
            {challengeResult && <div style={{ marginTop: 6, fontWeight: 700 }}>{challengeResult}</div>}
          </div>
        )}
      </section>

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
                  : `${distanceKm(region, correctRegion)} km ${directionArrow(region, correctRegion)}${
                      region.country === word.country ? " · richtiges Land" : ""
                    }`}
              </span>
            </div>
          );
        })}
      </div>

      {!finished && (
        <>
          <section className="card map-card" aria-label="DACH-Karte">
            <div className="map-title">Karte — Region antippen</div>
            <AtlasMap guesses={guesses} selected={selected} onSelect={setSelected} />
            <div className="map-legend" aria-hidden="true">
              {COUNTRY_ORDER.map((c) => (
                <span key={c}><span className="guess-dot" style={{ background: COUNTRY_COLOR[c], display: "inline-block", marginRight: 6 }} />{COUNTRY_NAMES[c]}</span>
              ))}
              <span className="map-legend-count">37 Regionen</span>
            </div>
            {selected && <div className="map-selected" role="status">Ausgewählt: <b>{regionById(selected).name}</b></div>}
          </section>

          <div className="region-groups">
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
                      className={`chip${selected === region.id ? " selected" : ""}`}
                      disabled={guesses.includes(region.id)}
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

          <div className="guess-bar">
            <button type="button" className="guess-btn" disabled={!selected} onClick={submitGuess}>
              {selected ? `Tipp abgeben: ${regionById(selected).name}` : "Region wählen"}
            </button>
          </div>
        </>
      )}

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
