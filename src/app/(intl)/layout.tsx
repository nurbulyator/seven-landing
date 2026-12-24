import type { Metadata, Viewport } from "next";
import { Noto_Sans_Arabic, Onest } from "next/font/google";

import { EnvironmentScript } from "@/site/components/environment-script";
import { YandexMetrika } from "@/site/components/yandex-metrika";
import { themeColors, themeScript } from "@/site/lib/theme-script";
import { indexingAllowed, siteOrigin } from "@/site/site-origin";

import "../globals.css";

/**
 * The country sites (`/cz`, `/ae`) in the design of the Kazakhstan site: the same
 * tokens, type and theme switch from `globals.css`. Their editors stay in the CMS
 * (`(classic)/cz/admin`, `(classic)/ae/admin`); the preview lives here, next to
 * the pages, so it is drawn by the same styles.
 */

// Czech needs latin-ext for its diacritics (ř, ů, ě), Russian — cyrillic.
const onest = Onest({ variable: "--font-onest", subsets: ["latin", "latin-ext", "cyrillic"], display: "swap" });
// Onest has no Arabic: the Arabic pages of /ae set their text in Noto Sans Arabic.
const arabic = Noto_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"], display: "swap" });

export const revalidate = 300;

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  robots: indexingAllowed ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: themeColors,
};

/**
 * Where the visitor's theme is kept. The key is `THEME_KEY` of `site/components/theme.tsx`, written out here: that
 * module is a client one, and its constants do not reach a server component.
 */
const THEME_KEY = "seven-hills-theme";

export default function IntlLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${onest.variable} ${arabic.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript(THEME_KEY) }} />
        <EnvironmentScript />
      </head>
      <body>
        {children}
        <YandexMetrika />
      </body>
    </html>
  );
}
