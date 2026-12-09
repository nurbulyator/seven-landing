import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import { AmbientMotion } from "../../site/components/cinematic";
import { EnvironmentScript } from "../../site/components/environment-script";
import { SiteContactsProvider } from "../../site/components/site-contacts";
import { ThemeScript } from "../../site/components/theme";
import { YandexMetrika } from "../../site/components/yandex-metrika";
import { fontFaceCss, fontUrl } from "../../site/fonts";
import { SITE_NAME } from "../../site/lib/page-metadata";
import { indexingAllowed, siteOrigin } from "../../site/site-origin";
import { readSiteContacts } from "../../site/site-settings";
import "./styles/globals.css";
import "./styles/illustrated-design.css";
import "./styles/rich-design.css";
import "./styles/corporate-design.css";
import "./styles/architecture-system.css";
import "./styles/kinetic-design.css";

/**
 * Pages are prerendered, and the build has no database: without this they
 * would keep the contacts and texts they were built with until an editor next
 * saved. Every five minutes a visited page is rebuilt in the background with
 * what the CMS holds now; a save in the CMS rebuilds at once.
 */
export const revalidate = 300;

/** The browser chrome on phones follows the page's own background, in both themes. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#080b0c" },
    { media: "(prefers-color-scheme: light)", color: "#f7f8f4" },
  ],
  colorScheme: "dark light",
};

export function generateMetadata(): Metadata {
  return {
    title: "Seven Hills — Цифровые системы. Полная ответственность.",
    description:
      "1С, веб-системы, AI, безопасность, инфраструктура и поставки — единая команда для сложных задач.",
    metadataBase: new URL(siteOrigin),
    robots: indexingAllowed ? undefined : { index: false, follow: false },
    openGraph: {
      title: "Seven Hills — Цифровые системы. Полная ответственность.",
      description:
        "Создаём и развиваем цифровые системы для организаций Казахстана с 2005 года.",
      type: "website",
      locale: "ru_KZ",
      url: siteOrigin,
      siteName: SITE_NAME,
      images: [{ url: `${siteOrigin}/og.jpg`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Seven Hills — Цифровые системы. Полная ответственность.",
      description:
        "Создаём и развиваем цифровые системы для организаций Казахстана с 2005 года.",
      images: [`${siteOrigin}/og.jpg`],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const contacts = await readSiteContacts();
  // The faces of the first screen — body text and the headline — load with
  // the page instead of after the stylesheet is parsed; light and bold swap in.
  for (const face of ["Regular", "SemiBold"] as const) preload(fontUrl(face), { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="ru" data-theme="dark" suppressHydrationWarning>
      <head><style dangerouslySetInnerHTML={{ __html: fontFaceCss }} /><ThemeScript /><EnvironmentScript /></head>
      <body><SiteContactsProvider contacts={contacts}>{children}</SiteContactsProvider><AmbientMotion /><YandexMetrika /></body>
    </html>
  );
}
