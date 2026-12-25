import type { Metadata } from "next";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import ThemeToggle from "./components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://dialektle.com"),
  title: {
    default: "Dialektle – Das tägliche Dialekt-Ratespiel für Österreich, Deutschland & die Schweiz",
    template: "%s · Dialektle",
  },
  description:
    "Jeden Tag ein Dialektwort aus der DACH-Region: anhören, Region raten, in 5 Versuchen lösen. Kostenlos, ohne Download, ohne Konto.",
  keywords: ["Dialekt", "Ratespiel", "Daily Game", "Österreich", "Deutschland", "Schweiz", "Mundart", "Wortspiel"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "de_AT",
    url: "https://dialektle.com",
    siteName: "Dialektle",
    title: "Dialektle – Wo sagt man dieses Wort?",
    description: "Jeden Tag ein Dialektwort. 5 Versuche, die Region zu erraten.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dialektle – Wo sagt man dieses Wort?",
    description: "Jeden Tag ein Dialektwort. 5 Versuche, die Region zu erraten.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
};

/* Hell („Alpenpapier“) ist der Standard; nur eine gespeicherte
   Dunkel-Wahl schaltet vor dem ersten Paint auf die dunkle Variante. */
const themeScript = `(function(){try{if(localStorage.getItem("dialektle-theme")==="dark"){document.documentElement.dataset.theme="dark";}}catch(e){}})();`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "Dialektle",
      url: "https://dialektle.com",
      inLanguage: "de",
    },
    {
      "@type": "VideoGame",
      name: "Dialektle",
      url: "https://dialektle.com",
      description:
        "Tägliches Dialekt-Ratespiel: Ein Wort aus Österreich, Deutschland oder der Schweiz anhören und in 5 Versuchen die Herkunftsregion erraten.",
      genre: ["Wortspiel", "Ratespiel"],
      gamePlatform: "Web Browser",
      operatingSystem: "Any",
      applicationCategory: "Game",
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" data-theme="light" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="shell">
          <header className="topbar">
            <div>
              <Link href="/" className="logo">
                Dialektle<span className="dot">.</span>
              </Link>
              <div className="tagline">Wo sagt man dieses Wort?</div>
            </div>
            <ThemeToggle />
          </header>
          <main>{children}</main>
          <footer className="footer">
            <Link href="/how-to-play">So geht&apos;s</Link>
            <Link href="/imprint">Impressum</Link>
            <Link href="/privacy">Datenschutz</Link>
          </footer>
        </div>
        <Analytics />
      </body>
    </html>
  );
}
