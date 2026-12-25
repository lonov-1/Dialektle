import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Datenschutz",
  description: "Datenschutzerklärung von Dialektle: Hosting, lokale Speicherung, anonyme Reichweitenmessung und deine Rechte.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <div className="legal" style={{ padding: "8px 4px 24px" }}>
      <p>
        <Link href="/">← Zurück zum Spiel</Link>
      </p>
      <h1 className="serif">Datenschutz</h1>
      <p>
        Dialektle ist so gebaut, dass möglichst wenige personenbezogene Daten anfallen. Es gibt
        keine Konten, keine Werbung und kein Tracking zu Werbezwecken.
      </p>

      <h2>Spielstand und Statistik</h2>
      <p>
        Dein Spielstand, deine Serie und deine Statistik werden ausschließlich lokal in deinem
        Browser gespeichert (Local Storage). Sie verlassen dein Gerät nicht und werden nicht an
        uns übertragen. Du kannst sie jederzeit über die Website-Daten deines Browsers löschen.
      </p>

      <h2>Hosting</h2>
      <p>
        Diese Website wird bei Vercel Inc. (USA) gehostet. Beim Aufruf verarbeitet Vercel
        technisch notwendige Daten wie deine IP-Adresse, um die Seite auszuliefern und die
        Sicherheit des Betriebs zu gewährleisten.
      </p>

      <h2>Reichweitenmessung</h2>
      <p>
        Um zu verstehen, wie viele Menschen Dialektle spielen, nutzen wir Vercel Web Analytics.
        Erfasst werden anonyme, aggregierte Statistiken wie Seitenaufrufe, die besuchte Seite,
        die verweisende Seite, eine ungefähre Region (aus der IP-Adresse abgeleitet) sowie
        Geräte-, Betriebssystem- und Browsertyp.
      </p>
      <p>
        Vercel Web Analytics verwendet keine Cookies, speichert nichts in deinem Browser und
        erstellt keine persönlichen Profile. Zur Zählung wird ein kurzlebiger Hash aus der
        Anfrage gebildet, der nach 24 Stunden verworfen wird; deine IP-Adresse wird nicht mit
        den Statistiken gespeichert. Wir sehen nur aggregierte Zahlen.
      </p>
      <p>
        Rechtsgrundlage ist unser berechtigtes Interesse an anonymer, datensparsamer
        Reichweitenmessung (Art. 6 Abs. 1 lit. f DSGVO). Du kannst dieser Verarbeitung
        jederzeit widersprechen (Art. 21 DSGVO), etwa per E-Mail an die unten genannte Adresse,
        oder das Analytics-Skript mit einem Content-Blocker blockieren – das Spiel funktioniert
        dann unverändert.
      </p>

      <h2>Cookies</h2>
      <p>
        Wir setzen keine Tracking-Cookies. Nur die oben beschriebene lokale Speicherung ist für
        das Spiel nötig.
      </p>

      <h2>Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der
        Verarbeitung deiner Daten sowie das Recht, der Verarbeitung aus berechtigtem Interesse
        zu widersprechen. Kontakt:{" "}
        <a href="mailto:leon1992@hotmail.de">leon1992@hotmail.de</a>
      </p>
    </div>
  );
}
