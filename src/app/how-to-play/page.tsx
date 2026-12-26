import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "So geht's – Regeln & Tipps",
  description:
    "Dialektle erklärt: Jeden Tag ein Dialektwort aus Österreich, Deutschland oder der Schweiz lesen und in 5 Versuchen die Herkunftsregion erraten.",
  alternates: { canonical: "/how-to-play" },
};

const faqs = [
  {
    q: "Wie funktioniert Dialektle?",
    a: "Jeden Tag gibt es ein neues Dialektwort aus Österreich, Deutschland oder der Schweiz. Du hast 5 Versuche, die Herkunftsregion zu erraten – auf der Karte oder in der Regionen-Liste.",
  },
  {
    q: "Was bedeuten Nähe-Hinweis und Pfeil?",
    a: "Nach jedem Tipp siehst du grob, wie nah deine gewählte Region an der richtigen liegt („sehr nah“ bis „weit weg“). „Richtiges Land“ heißt: Das Land stimmt, die Region noch nicht. Ab dem dritten Versuch kommt ein Richtungspfeil dazu: Er zeigt von deiner geratenen Region in die Richtung, in der die richtige Region liegt.",
  },
  {
    q: "Kann ich das Wort anhören?",
    a: "Noch nicht. Dialektle startet bewusst ohne Audio, weil die Aussprachen noch nicht gut genug sind. Echte Dialekt-Aufnahmen sind für später geplant.",
  },
  {
    q: "Warum gibt es nur ein Wort pro Tag?",
    a: "Dialektle ist ein Daily Game: Jeden Tag wartet genau ein neues Wort auf dich. So bleibt jedes Wort eine kleine Überraschung – und du kannst dein Ergebnis mit Freunden vergleichen.",
  },
  {
    q: "Wie fordere ich Freunde heraus?",
    a: "Nach dem Tageswort kannst du dein Ergebnis teilen. Der Link enthält eine Challenge: Deine Freunde müssen das Wort in weniger Versuchen schaffen.",
  },
  {
    q: "Kostet Dialektle etwas?",
    a: "Nein. Dialektle ist ein privates Hobbyprojekt, kostenlos und ohne Konto spielbar.",
  },
];

export default function HowToPlay() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="legal" style={{ padding: "8px 4px 24px" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <h1 className="serif">So geht&apos;s</h1>
      <p>
        Jeden Tag ein Dialektwort aus der DACH-Region. Lies es und rate in{" "}
        <b>5 Versuchen</b>, wo man es sagt – in Österreich, Deutschland oder der Schweiz, und in
        welcher Region genau.
      </p>
      <ol>
        <li>Wort lesen.</li>
        <li>Region auf der Karte antippen oder in der Liste wählen.</li>
        <li>Tipp abgeben und den Nähe-Hinweis nutzen – ab Versuch 3 hilft zusätzlich ein Richtungspfeil.</li>
        <li>Am Ende gibt es die Auflösung mit Bedeutung und Beispielsatz.</li>
      </ol>
      <p>
        <Link href="/">Zum heutigen Wort →</Link>
      </p>
      <h2 className="serif">Häufige Fragen</h2>
      {faqs.map((f) => (
        <div key={f.q}>
          <h3>{f.q}</h3>
          <p>{f.a}</p>
        </div>
      ))}
    </div>
  );
}
