import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";

import { HomeContentProvider } from "@/components/home/HomeContent";
import { SiteContactsProvider } from "@/site/components/site-contacts";
import { YandexMetrika } from "@/site/components/yandex-metrika";
import { getLiveHomeContent } from "@/site/content/live";
import { SITE_NAME } from "@/site/lib/page-metadata";
import { indexingAllowed, siteOrigin } from "@/site/site-origin";
import { readSiteContacts } from "@/site/site-settings";

import "../globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

/**
 * Pages are prerendered, and the build has no database: every five minutes a
 * visited page is rebuilt in the background with what the CMS holds now; a
 * save in the CMS rebuilds at once.
 */
export const revalidate = 300;

const title = "Seven Hills of Kazakhstan — системный интегратор";
const description =
  "Seven Hills of Kazakhstan — системный интегратор: создание, модернизация и сопровождение корпоративных информационных систем. Собственные продукты, представительства в 20 областях, поддержка 24/7.";

export function generateMetadata(): Metadata {
  return {
    title,
    description,
    metadataBase: new URL(siteOrigin),
    robots: indexingAllowed ? undefined : { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ru_KZ",
      url: siteOrigin,
      siteName: SITE_NAME,
      images: [{ url: `${siteOrigin}/og.jpg`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description, images: [`${siteOrigin}/og.jpg`] },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#d7ebed" },
    { media: "(prefers-color-scheme: dark)", color: "#050708" },
  ],
};

/** Ставит тему до первой отрисовки, чтобы не было вспышки светлого фона в тёмной теме. */
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})();`;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [contacts, content] = await Promise.all([readSiteContacts(), getLiveHomeContent()]);
  return (
    <html lang="ru" className={`${onest.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <SiteContactsProvider contacts={contacts}>
          {/* общие блоки всех страниц: меню, «Рабочая встреча», форма заявки и подвал; остальное главная получает сама */}
          <HomeContentProvider content={{ header: content.header, cta: content.cta, contact: content.contact, footer: content.footer }}>{children}</HomeContentProvider>
        </SiteContactsProvider>
        <YandexMetrika />
      </body>
    </html>
  );
}
