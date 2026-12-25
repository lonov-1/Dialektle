# Dialektle

Tägliches Dialekt-Ratespiel für die DACH-Region: Jeden Tag ein Dialektwort aus
Österreich, Deutschland oder der Schweiz anhören und in 5 Versuchen die
Herkunftsregion erraten.

- Tageswort deterministisch nach Datum (Europe/Vienna), kein Backend nötig
- 100 kuratierte regionale Alltagswörter in `src/lib/words.json`
- Audio für alle Wörter in `public/audio/` (neutrale Stimme)
- 20 ratbare Regionen, Karte + Liste, Entfernung + Richtung als Feedback
- Üben-Modus, Freundes-Challenge, Serie & Statistik (lokal gespeichert)
- Design „Alpenpapier“, hell als Standard, dunkle Papiervariante als Option

## Entwicklung

```bash
npm install
npm run dev
```

## Status

Preview-Stand. Domain dialektle.com wird erst nach Freigabe des Inhabers
verbunden. Privates, nicht-kommerzielles Hobbyprojekt von Leon Ring, Wien.
