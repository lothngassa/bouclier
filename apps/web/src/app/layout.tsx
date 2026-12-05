import type { Metadata, Viewport } from "next";
import { Geist, IBM_Plex_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { THEME_INIT_SCRIPT } from "@/design/theme";
import { colorValue } from "@/design/tokens";
import "@/styles/globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://bouclier-jet.vercel.app"),
  title: { default: "Bouclier : un second regard sur chaque RIB", template: "%s | Bouclier" },
  description:
    "Bouclier relit les demandes de paiement de votre PME avant le virement : adresse sosie, domaine récent, RIB modifié, manipulation. Verdict expliqué en dix secondes.",
  openGraph: {
    title: "Bouclier : un second regard sur chaque RIB",
    description: "Le pare-feu des virements pour les PME. Détecte la fraude au faux RIB avant le paiement.",
    locale: "fr_FR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: colorValue("bg-primary", "light") },
    { media: "(prefers-color-scheme: dark)", color: colorValue("bg-primary", "dark") },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      data-theme="light"
      suppressHydrationWarning
      className={`${geist.variable} ${plexMono.variable} antialiased`}
    >
      <head>
        {/* Pose le thème avant le premier affichage : aucun flash de l'autre thème. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <a
          href="#contenu"
          className="sr-only z-50 rounded bg-ink px-3 py-2 text-sheet focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Aller au contenu
        </a>
        <SiteHeader />
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
