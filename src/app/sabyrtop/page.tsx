import type { Metadata, Viewport } from "next";
import { Nunito, Shantell_Sans } from "next/font/google";

import { INTRO } from "./content";
import { SabyrJourney } from "./sabyr-journey";

// Личная страница для друга: sabyrtop.timely-plan.com (см. src/lib/host-routing.ts).
export const dynamic = "force-static";

const hand = Shantell_Sans({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  variable: "--font-sabyr-hand",
});

const body = Nunito({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "600"],
  variable: "--font-sabyr-body",
});

export const viewport: Viewport = {
  themeColor: "#b3bdd0",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: { absolute: INTRO.title },
  description: INTRO.text,
  // Личное письмо: в поиске ему делать нечего.
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  openGraph: { type: "website", title: INTRO.title, description: INTRO.text, siteName: "Сабыр" },
  twitter: { card: "summary", title: INTRO.title, description: INTRO.text },
  manifest: null,
  keywords: null,
  icons: { icon: "/sabyrtop/icon.svg" },
};

export default function SabyrPage() {
  return (
    <div className={`${hand.variable} ${body.variable}`}>
      <SabyrJourney />
    </div>
  );
}
