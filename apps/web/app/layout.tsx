import type { Metadata, Viewport } from "next";
import { Public_Sans, IBM_Plex_Mono } from "next/font/google";
// MSDS component styles (D-74) first, globals.css second (D-80): Tailwind's
// output is unlayered, so on an equal-specificity tie the later file wins,
// and a utility class at a call site (`w-full`, `text-accent`) has to beat
// the `.msds-*` default it refines. Custom properties resolve at computed-
// value time, so the token bridge in globals.css reaches msds.css either way.
import "../lib/msds/msds.css";
import "./globals.css";
import { Providers } from "./providers";
import { RegisterServiceWorker } from "@/components/layout/RegisterServiceWorker";
import { SectionTheme } from "@/components/layout/SectionTheme";
import { UsageVitals } from "@/components/layout/UsageVitals";
import { ptBR } from "@/lib/i18n";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/theme";
import { APPEARANCE_BOOTSTRAP_SCRIPT } from "@/lib/appearance";
import { AMBIENCE_BOOTSTRAP_SCRIPT } from "@/lib/ambience";

export const metadata: Metadata = {
  title: ptBR.appName,
  description: ptBR.tagline,
};

/** The browser toolbar follows the reader's colour scheme: the page paper, or the dark surface. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#14161C" },
  ],
};

/**
 * Load fonts from next/font/google: self-hosted at build time, no third-party
 * request at runtime, CSS `@font-face` inlined. Trade-off: costs a fetch at CI
 * build time, but every reader gets zero network delay and zero layout shift.
 */
const sans = Public_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The bootstrap script writes data-theme before React sees the document, so
    // the server markup and the client's first render disagree by design.
    <html lang="pt-BR" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        {/* Blocking on purpose: a theme applied after first paint is a white
            flash for every reader who chose the dark one. First in <body>, so they
            still run before anything is painted, and never in <head> (D-317):
            webpack deletes the chunk scripts it has loaded from there, and React,
            matching our scripts among them, sometimes lost its place, threw the
            page away and drew it again without the theme. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        {/* D-196: the app colour, contrast and motion, for the same reason. */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOTSTRAP_SCRIPT }} />
        {/* D-256: the ambience paints the whole page, so it also has to be on before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: AMBIENCE_BOOTSTRAP_SCRIPT }} />
        <SectionTheme />
        <RegisterServiceWorker />
        <UsageVitals />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
