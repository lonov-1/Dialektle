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

/* Schematic DACH map: pins projected from lat/lon, soft country shapes. */
const LON_MIN = 5.6;
const LON_MAX = 17.4;
const LAT_MIN = 45.7;
const LAT_MAX = 55.1;
const MAP_W = 520;
const MAP_H = 430;

function project(lat: number, lon: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_W;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_H;
  return [x, y];
}

function polygon(points: [number, number][]): string {
  return points.map(([lat, lon]) => project(lat, lon).join(",")).join(" ");
}

/* Very simplified country outlines (schematic, not to scale). */
const OUTLINES: Record<Country, [number, number][]> = {
  DE: [
    [54.9, 8.7], [54.4, 10.0], [54.1, 12.0], [54.0, 14.2], [53.4, 14.4],
    [52.8, 14.4], [51.9, 14.8], [51.0, 14.9], [50.8, 14.2], [50.4, 12.5],
    [49.9, 12.8], [49.0, 13.2], [48.6, 13.7], [47.8, 12.9], [47.6, 11.0],
    [47.5, 9.7], [47.6, 8.6], [47.6, 7.6], [48.9, 8.2], [49.0, 6.9],
    [49.5, 6.1], [50.2, 6.0], [50.8, 5.9], [51.8, 6.0], [52.4, 6.8],
    [53.4, 7.2], [53.6, 8.1], [54.0, 8.7],
  ],
  CH: [
    [47.8, 8.6], [47.6, 9.7], [47.3, 10.4], [46.9, 10.4], [46.5, 10.0],
    [46.4, 9.0], [46.2, 8.9], [46.0, 8.0], [46.0, 7.0], [46.4, 6.8],
    [46.4, 6.1], [47.0, 6.8], [47.5, 7.4], [47.6, 7.6],
  ],
  AT: [
    [47.6, 9.7], [47.5, 10.4], [47.3, 11.0], [47.6, 12.9], [48.6, 13.7],
    [48.9, 14.8], [48.8, 15.9], [48.4, 16.9], [48.0, 17.1], [47.6, 16.6],
    [47.0, 16.4], [46.8, 15.9], [46.6, 14.8], [46.6, 13.7], [46.8, 12.4],
    [46.9, 11.0], [47.0, 10.2],
  ],
};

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
            <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} width="100%" role="img" aria-label="Karte von Deutschland, Österreich und der Schweiz mit 37 Regionen">
              <defs>
                <filter id="map-shadow" x="-5%" y="-5%" width="110%" height="110%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.14" />
                </filter>
              </defs>
              {/* subtle graticule */}
              {[7, 9, 11, 13, 15, 17].map((lon) => {
                const [x] = project(50, lon);
                return <line key={`lon-${lon}`} x1={x} y1={8} x2={x} y2={MAP_H - 8} className="map-graticule" />;
              })}
              {[47, 49, 51, 53, 55].map((lat) => {
                const [, y] = project(lat, 10);
                return <line key={`lat-${lat}`} x1={8} y1={y} x2={MAP_W - 8} y2={y} className="map-graticule" />;
              })}
              <g filter="url(#map-shadow)">
                {COUNTRY_ORDER.map((c) => (
                  <polygon
                    key={c}
                    points={polygon(OUTLINES[c])}
                    fill={COUNTRY_COLOR[c]}
                    fillOpacity={0.1}
                    stroke={COUNTRY_COLOR[c]}
                    strokeOpacity={0.65}
                    strokeWidth={1.6}
                    strokeLinejoin="round"
                  />
                ))}
              </g>
              {/* country names, quiet serif like an old atlas */}
              <text x={project(52.2, 10.2)[0]} y={project(52.2, 10.2)[1]} className="map-country">Deutschland</text>
              <text x={project(47.55, 14.1)[0]} y={project(47.55, 14.1)[1]} className="map-country">Österreich</text>
              <text x={project(46.75, 8.15)[0]} y={project(46.75, 8.15)[1]} className="map-country map-country-small">Schweiz</text>
              {REGIONS.map((region) => {
                const [x, y] = project(region.lat, region.lon);
                const guessed = guesses.includes(region.id);
                const isSelected = selected === region.id;
                return (
                  <g
                    key={region.id}
                    className={`pin${guessed ? " guessed" : ""}${isSelected ? " selected" : ""}`}
                    onClick={() => !guessed && setSelected(region.id)}
                    role="button"
                    aria-label={region.name}
                    aria-pressed={isSelected}
                  >
                    <circle cx={x} cy={y} r={16} className="pin-hit" />
                    {isSelected && <circle cx={x} cy={y} r={11} className="pin-ring" />}
                    <circle cx={x} cy={y} r={isSelected ? 6.5 : 5} fill={guessed ? "var(--bad)" : isSelected ? "var(--gold)" : COUNTRY_COLOR[region.country]} className="pin-dot" />
                    {guessed && (
                      <text x={x} y={y + 3.5} textAnchor="middle" className="pin-cross">×</text>
                    )}
                  </g>
                );
              })}
              {selected && (() => {
                const region = regionById(selected);
                const [x, y] = project(region.lat, region.lon);
                const label = region.name;
                const w = Math.max(64, label.length * 6.4 + 18);
                const lx = Math.min(Math.max(x - w / 2, 4), MAP_W - w - 4);
                const ly = y > 44 ? y - 40 : y + 16;
                return (
                  <g className="pin-label" pointerEvents="none">
                    <rect x={lx} y={ly} width={w} height={24} rx={12} />
                    <text x={lx + w / 2} y={ly + 16} textAnchor="middle">{label}</text>
                  </g>
                );
              })()}
            </svg>
            <div className="map-legend" aria-hidden="true">
              {COUNTRY_ORDER.map((c) => (
                <span key={c}><span className="guess-dot" style={{ background: COUNTRY_COLOR[c], display: "inline-block", marginRight: 6 }} />{COUNTRY_NAMES[c]}</span>
              ))}
              <span className="map-legend-count">37 Regionen</span>
            </div>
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
