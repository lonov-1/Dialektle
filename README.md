# Dialektle

Tägliches Dialekt-Ratespiel für die DACH-Region: Jeden Tag ein Dialektwort aus
Österreich, Deutschland oder der Schweiz lesen und in 5 Versuchen die
Herkunftsregion erraten.

- Tageswort deterministisch nach Datum (Europe/Vienna), kein Backend nötig
- 100 kuratierte regionale Alltagswörter in `src/lib/words.json`
- Noch kein Audio im Spiel; Aufnahmen in `audio-src/` werden überarbeitet
  (später echte Dialekt-Aufnahmen)
- 37 ratbare Regionen, Karte + Liste, Nähe-Hinweis als Feedback
- Reines Daily Game, Freundes-Challenge, Serie & Statistik (lokal gespeichert)
- Design „Alpenpapier“, hell als Standard, dunkle Papiervariante als Option

## Entwicklung

```bash
npm install
npm run dev
```

## Status

Live auf dialektle.com. Privates, nicht-kommerzielles Hobbyprojekt von
Leon Ring, Wien.
