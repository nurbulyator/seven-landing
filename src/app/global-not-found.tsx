import type { Metadata } from "next";
import { Onest } from "next/font/google";

import { NotFoundView } from "@/components/site/NotFoundView";

import "./globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin", "cyrillic"], display: "swap" });

export const metadata: Metadata = {
  title: "Страница не найдена — Seven Hills of Kazakhstan",
  robots: { index: false },
};

/** Тема — как в layout сайта: до первой отрисовки, без вспышки светлого фона. */
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})();`;

/**
 * A 404 for an address that matches no route at all. The site has three root
 * layouts (the site, the CMS with the UAE and Czech sections), so this page
 * brings its own document, styles and theme.
 */
export default function GlobalNotFound() {
  return (
    <html lang="ru" className={`${onest.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <NotFoundView />
      </body>
    </html>
  );
}
