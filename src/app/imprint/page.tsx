import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Impressum",
  description: "Impressum von Dialektle (dialektle.com): Betreiber und Kontakt.",
  alternates: { canonical: "/imprint" },
};

export default function Imprint() {
  return (
    <div className="legal" style={{ padding: "8px 4px 24px" }}>
      <p>
        <Link href="/">← Zurück zum Spiel</Link>
      </p>
      <h1 className="serif">Impressum</h1>
      <p>Diese Website wird betrieben von:</p>
      <p>
        Leon Ring
        <br />
        Thurngasse 19/10
        <br />
        1090 Wien
        <br />
        Österreich
      </p>
      <p>
        E-Mail: <a href="mailto:leon1992@hotmail.de">leon1992@hotmail.de</a>
      </p>
      <p>
        Website:{" "}
        <a href="https://dialektle.com" rel="noopener noreferrer">
          https://dialektle.com
        </a>
      </p>
      <p>Dies ist ein privates, nicht-kommerzielles Hobbyprojekt ohne Werbung, Sponsoring oder Affiliate-Links.</p>
    </div>
  );
}
