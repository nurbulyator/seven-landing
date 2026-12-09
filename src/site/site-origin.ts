/**
 * The public origins, in one place: the main (Kazakhstan) site's, and below
 * it the UAE and Czech sections' own. The main one may carry a path when the
 * site lives under a shared domain; see `basePath`.
 *
 * Fixed values rather than the request's own headers: each site is served from
 * a known domain, and keeping metadata request-independent lets the public
 * pages prerender as static instead of rendering per request.
 *
 * Canonical metadata, Open Graph images, robots.txt and sitemap.xml all have to
 * agree on it. `sitemap.ts` used to carry its own hardcoded domain, so a deploy
 * on any other host published a sitemap full of links to sevenhills.kz.
 *
 * NEXT_PUBLIC_SITE_URL is inlined at build time, not read at runtime: it must
 * be set for `next build`, not only for the process that serves the result.
 */
function resolveOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  return "https://sevenhills.kz";
}

export const siteOrigin = resolveOrigin();

/**
 * Whether search engines may index the site. A test stand must not: it would compete with the
 * real site in search results. Decided from the origin, so no deploy needs a separate switch —
 * an address with an explicit port (demo.sevenhills.kz:8443), localhost, or a host whose first
 * label is demo, staging, stage, dev, test or preview is a stand and gets "noindex".
 * Like the origin itself, decided at build time.
 */
export function indexingAllowedFor(origin: string): boolean {
  const url = new URL(origin);
  if (url.port) return false;
  const host = url.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost") || host.endsWith(".test")) return false;
  return !/^(demo|staging|stage|dev|test|preview)[.-]/.test(host);
}

export const indexingAllowed = indexingAllowedFor(siteOrigin);

/**
 * The sub-path the site is served under: "/site" when NEXT_PUBLIC_SITE_URL is
 * https://demo.sevenhills.kz:8443/site, "" at the root of a domain. It is
 * next.config's `basePath` and comes from the same variable, so the two
 * cannot disagree.
 *
 * `siteOrigin` keeps the path: `${siteOrigin}/contacts` is already the public
 * address of a page.
 */
export const basePath = new URL(siteOrigin).pathname.replace(/\/+$/, "");

/**
 * A root-relative address of this app — a public file, an API route, a CMS
 * picture `/api/media/<id>` — as the browser has to request it.
 *
 * Next prefixes `next/link`, its router and `redirect()` by itself; `fetch`,
 * `<a>`, `<img>`, `next/image` sources and the like go through this. Anything
 * else — `https://…`, `mailto:`, `#section`, a path already prefixed — is
 * returned as is, so it is safe on any href.
 */
export function withBasePath(url: string): string {
  if (!basePath || !url.startsWith("/") || url.startsWith("//")) return url;
  if (url === basePath || url.startsWith(`${basePath}/`) || url.startsWith(`${basePath}?`)) return url;
  // The home page is `/site`, not `/site/`: Next answers the latter with a redirect.
  if (url === "/" || url.startsWith("/?") || url.startsWith("/#")) return `${basePath}${url.slice(1)}`;
  return `${basePath}${url}`;
}

/**
 * The UAE and Czech sites, each on a domain of its own once one is set.
 *
 * Until then a section is served under `/ae` or `/cz` of the main origin — as
 * in development and on a preview deploy — so every page and link keeps
 * working with no domain known yet. Build inputs like NEXT_PUBLIC_SITE_URL:
 * client components build their links from them.
 */
export const sectionOrigins = {
  ae: ownOrigin(process.env.NEXT_PUBLIC_AE_SITE_URL),
  cz: ownOrigin(process.env.NEXT_PUBLIC_CZ_SITE_URL),
} as const;

export type CountrySection = keyof typeof sectionOrigins;

/** "7hills.ae", "https://7hills.ae/" and blank alike: an origin, or none. */
export function ownOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  return /^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** Where a section's paths start: nothing on its own domain, `/ae` on the main one. */
export function sectionPrefix(section: CountrySection): string {
  return sectionOrigins[section] ? "" : `/${section}`;
}

/** The origin a section's pages are published on: canonical links, hreflang, its sitemap. */
export function sectionOrigin(section: CountrySection): string {
  return sectionOrigins[section] ?? siteOrigin;
}

/**
 * A link to a section page from outside the section — the Kazakhstan site, the
 * CMS. Absolute once the section has its own domain, a plain path before that.
 */
export function sectionHref(section: CountrySection, path: string): string {
  const origin = sectionOrigins[section];
  return origin ? `${origin}${path}` : path;
}
