import type { Metadata } from "next";
import { Onest } from "next/font/google";

import { NotFoundView } from "@/components/site/NotFoundView";
import { themeScript } from "@/site/lib/theme-script";

import "./globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin", "cyrillic"], display: "swap" });

export const metadata: Metadata = {
  title: "Страница не найдена — Seven Hills of Kazakhstan",
  robots: { index: false },
};

/**
 * A 404 for an address that matches no route at all. The site has three root
 * layouts (the site, the CMS with the UAE and Czech sections), so this page
 * brings its own document, styles and theme.
 */
export default function GlobalNotFound() {
  return (
    <html lang="ru" className={`${onest.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript("theme") }} />
      </head>
      <body>
        <NotFoundView />
      </body>
    </html>
  );
}
