import type { CountrySection } from "../site-origin.ts";

/**
 * Which site a request is for, decided by its domain.
 *
 * One application serves three sites: Kazakhstan on the main domain, and the
 * UAE and Czech sections, which live under `/ae` and `/cz` until each gets a
 * domain of its own. On a section's domain its pages drop the prefix —
 * `7hills.ae/en/faq` is the route `/ae/en/faq` — and the old prefixed address
 * on either domain sends the visitor to the new one for good.
 *
 * The CMS stays on the main domain: the editors' session cookie is set there,
 * and every section's editor and preview is under it.
 *
 * Pure, so it can be tested without a server; `proxy.ts` applies the answer.
 */

export type DomainRoute =
  | { kind: "pass" }
  | { kind: "rewrite"; path: string }
  | { kind: "redirect"; url: string; permanent: boolean };

export type DomainConfig = {
  /** The main (Kazakhstan) origin, home of the CMS. */
  main: string;
  /** Each section's own origin, or null while it is served under the main one. */
  sections: Readonly<Record<CountrySection, string | null>>;
};

/** The editors' paths: the CMS, its previews and the sign-in in front of them. */
const EDITOR_PATH = /^\/(?:admin|signin)(?:\/|$)/;
const SECTION_PATH = /^\/(ae|cz)(\/.*)?$/;

/** `WWW.7hills.ae:443` and `7hills.ae` are the same site. */
function siteHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
}

function sectionOfHost(host: string, sections: DomainConfig["sections"]): CountrySection | null {
  const wanted = siteHost(host);
  if (!wanted) return null;
  for (const [section, origin] of Object.entries(sections) as [CountrySection, string | null][]) {
    if (origin && siteHost(new URL(origin).host) === wanted) return section;
  }
  return null;
}

export function routeByDomain(request: { host: string; pathname: string; search: string }, config: DomainConfig): DomainRoute {
  const { pathname, search } = request;
  const section = sectionOfHost(request.host, config.sections);

  if (section) {
    const own = `/${section}`;
    const prefixed = pathname === own || pathname.startsWith(`${own}/`);
    const rest = prefixed ? pathname.slice(own.length) || "/" : pathname;
    if (EDITOR_PATH.test(rest)) {
      // `/admin` on 7hills.ae is the UAE editor, on the main domain.
      const target = rest.startsWith("/signin") ? rest : `${own}${rest}`;
      return { kind: "redirect", url: `${config.main}${target}${search}`, permanent: false };
    }
    // An address from before the section had a domain: /ae/en/faq → /en/faq.
    if (prefixed) return { kind: "redirect", url: `${config.sections[section]}${rest}${search}`, permanent: true };
    return { kind: "rewrite", path: pathname === "/" ? own : `${own}${pathname}` };
  }

  // The main domain: a section that has moved to its own domain is not served
  // here twice. Its editor and preview stay.
  const match = SECTION_PATH.exec(pathname);
  if (match) {
    const moved = config.sections[match[1] as CountrySection];
    const rest = match[2] ?? "/";
    if (moved && !EDITOR_PATH.test(rest)) return { kind: "redirect", url: `${moved}${rest}${search}`, permanent: true };
  }
  return { kind: "pass" };
}
