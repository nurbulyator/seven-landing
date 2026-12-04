import { Headline } from "../../../../site/components/section/headline";
import { SubpageShell } from "../../../../site/components/section/subpage";
import { aeLanguageOptions, aePath, contacts, localeDir, localeTags, pageKeyBySlug, type Content, type Locale, type PageSlug } from "../content";

/**
 * The UAE subpage frame: the shared shell, filled from this section's
 * dictionary. The eyebrow and the lead come from the page's own entry, so a
 * page only has to name its slug.
 */
export function AeSubpageShell({ locale, content, slug, title, children }: {
  locale: Locale;
  content: Content;
  slug: PageSlug;
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  const { ui, nav, legal, site, footerTagline, cta } = content;
  const page = content.pages[pageKeyBySlug[slug]];
  const links = nav.map((item) => ({ href: aePath(locale, item.slug), label: item.label }));
  const phone = { href: `tel:${contacts.phoneHref}`, label: contacts.phone };
  const mail = { href: `mailto:${contacts.email}`, label: contacts.email };

  return (
    <SubpageShell
      homeHref={aePath(locale)}
      lang={localeTags[locale]}
      dir={localeDir(locale)}
      links={links}
      languages={aeLanguageOptions(slug)}
      locale={locale}
      labels={ui}
      contact={phone}
      cta={{ href: aePath(locale, "request"), label: ui.sendRequest }}
      eyebrow={page.eyebrow}
      title={title}
      lead={page.lead}
      current={aePath(locale, slug)}
      closing={slug === "request" ? undefined : { eyebrow: cta.eyebrow, title: <Headline text={cta.title[0]} accent={cta.title[1]} />, text: cta.text, contacts: [phone, mail] }}
      footer={{
        homeHref: aePath(locale),
        tagline: footerTagline,
        navTitle: ui.navigation,
        navLinks: links,
        contactsTitle: ui.contacts,
        contacts: [phone, mail],
        note: site.address,
        bottom: [site.copyright, ...legal],
      }}
    >
      {children}
    </SubpageShell>
  );
}
