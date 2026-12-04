import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "../theme";
import { SectionFooter, type ChromeLabels, type LinkItem } from "./chrome";
import { SubpageNav } from "./subpage-nav";
import type { LanguageOption } from "./locale";

/**
 * Subpage frame of a country section, on the classes the Kazakhstan subpages
 * use. It is the same frame for `/ae` and `/cz`; everything that differs — the
 * links, the language, the contacts — arrives as props.
 */
export function SubpageShell({
  homeHref, lang, dir, links, languages, locale, labels, contact, cta,
  eyebrow, title, lead, back, footer, children,
}: {
  homeHref: string;
  lang: string;
  dir: "ltr" | "rtl";
  links: readonly LinkItem[];
  languages: readonly LanguageOption[];
  locale: string;
  labels: ChromeLabels;
  contact: LinkItem;
  cta: LinkItem;
  eyebrow: string;
  title: React.ReactNode;
  lead: string;
  /** Where the back link points; the section's home page unless given. */
  back?: LinkItem;
  footer: React.ComponentProps<typeof SectionFooter>;
  children: React.ReactNode;
}) {
  return (
    <main className="subpage" lang={lang} dir={dir}>
      <header className="site-header subpage-header">
        <Link className="brand" href={homeHref}><BrandMark variant="group" /></Link>
        <SubpageNav links={links} languages={languages} locale={locale} labels={labels} contact={contact} cta={cta} />
      </header>

      <section className="subpage-hero">
        <div className="subpage-grid" />
        <div className="section-shell">
          <Link className="subpage-back" href={back?.href ?? homeHref}><ArrowLeft size={14} strokeWidth={2} /> {back?.label ?? labels.home}</Link>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{lead}</p>
        </div>
      </section>

      {children}

      <SectionFooter {...footer} />
    </main>
  );
}
