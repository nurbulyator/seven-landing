import Link from "next/link";
import { SectionCta, SectionFooter, SectionHeader, type ChromeLabels, type LinkItem } from "./chrome";
import type { LanguageOption } from "./locale";
import { canvasClass, Eyebrow, headingEm, SevenBackdrop } from "./ui";

/**
 * Subpage frame of a country section, as the Kazakhstan inner pages are drawn:
 * the header, the opening «7» canvas with the page's title, the content, a call
 * to action and the footer. It is the same frame for `/ae` and `/cz`; everything
 * that differs — the links, the language, the contacts — arrives as props.
 */
export function SubpageShell({
  homeHref, lang, dir, links, languages, locale, labels, contact, cta,
  eyebrow, title, lead, back, footer, closing, current, children,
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
  /** The call to action before the footer; the request page has none. */
  closing?: { eyebrow: string; title: React.ReactNode; text: string; contacts: readonly LinkItem[] };
  /** The address of this page, marked in the menu. */
  current?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="subpage" lang={lang} dir={dir}>
      <SectionHeader
        homeHref={homeHref}
        brandLabel={labels.home}
        links={links}
        languages={languages}
        locale={locale}
        labels={labels}
        contact={contact}
        cta={cta.label}
        ctaHref={cta.href}
        current={current}
      />

      <section className="px-2.5 pt-[4.25rem] sm:px-4">
        <div className={canvasClass}>
          <SevenBackdrop />
          <div className="flex min-h-[min(34rem,72svh)] flex-col justify-end p-6 pt-20 sm:p-10 sm:pt-24 lg:p-14 lg:pt-28">
            <Link
              href={back?.href ?? homeHref}
              className="mb-8 inline-flex w-fit items-center gap-2 rounded-full bg-(--glass) px-4 py-2 text-[0.88rem] text-fg/75 backdrop-blur-md transition-colors hover:text-fg"
            >
              <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 8H3m4-4L3 8l4 4" />
              </svg>
              {back?.label ?? labels.home}
            </Link>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className={`mt-4 max-w-[18ch] text-[clamp(2.3rem,6.2vw,6rem)] leading-[0.97] font-semibold tracking-[-0.045em] text-balance ${headingEm}`}>{title}</h1>
            <p className="mt-6 max-w-[40rem] text-[1.08rem] leading-snug text-fg/75 sm:text-[1.25rem]">{lead}</p>
          </div>
        </div>
      </section>

      <div className="pt-4 pb-4">{children}</div>

      {closing ? <SectionCta {...closing} action={cta.label} actionHref={cta.href} /> : <div className="pb-24 lg:pb-32" />}

      <SectionFooter {...footer} />
    </main>
  );
}
