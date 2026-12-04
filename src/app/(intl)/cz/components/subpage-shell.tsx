import { Headline } from "../../../../site/components/section/headline";
import { SubpageShell } from "../../../../site/components/section/subpage";
import { contacts, czLanguageOptions, czPath, localeDir, localeTags, type Content, type Locale, type PageSlug } from "../content";

/** The Czech subpage frame: the shared shell, filled from this dictionary. */
export function CzSubpageShell({ locale, content, target, eyebrow, title, lead, back, children }: {
  locale: Locale;
  content: Content;
  /** Which page the language switch should point at in the other languages. */
  target: { slug?: PageSlug; product?: string };
  eyebrow: string;
  title: React.ReactNode;
  lead: string;
  back?: { href: string; label: string };
  children: React.ReactNode;
}) {
  const { ui, nav, company, footerTagline, cta } = content;
  const links = nav.map((item) => ({ href: czPath(locale, item.slug), label: item.label }));
  const mail = { href: `mailto:${contacts.email}`, label: contacts.email };

  return (
    <SubpageShell
      homeHref={czPath(locale)}
      lang={localeTags[locale]}
      dir={localeDir(locale)}
      links={links}
      languages={czLanguageOptions(target)}
      locale={locale}
      labels={ui}
      contact={mail}
      cta={{ href: czPath(locale, "contact"), label: ui.requestDemo }}
      eyebrow={eyebrow}
      title={title}
      lead={lead}
      back={back}
      current={target.slug ? czPath(locale, target.slug) : target.product ? czPath(locale, "products") : undefined}
      closing={target.slug === "contact" ? undefined : { eyebrow: cta.eyebrow, title: <Headline text={cta.title[0]} accent={cta.title[1]} />, text: cta.text, contacts: [mail] }}
      footer={{
        homeHref: czPath(locale),
        tagline: footerTagline,
        navTitle: ui.navigation,
        navLinks: links,
        contactsTitle: ui.contacts,
        contacts: [mail],
        note: company,
        bottom: [company, mail],
      }}
    >
      {children}
    </SubpageShell>
  );
}
