/**
 * The forms a request can come from, by the `source` each one sends: for the
 * notifications and for the CMS. Free of imports, so the client can use it.
 */
const sourceLabels: Record<string, string> = {
  home: "Казахстан — форма на главной",
  // The homepage form of earlier releases; its requests are still in the CMS.
  hero: "Казахстан — форма на сайте",
  "request-page": "Казахстан — страница «Направить запрос»",
  ae: "ОАЭ — форма на главной",
  "ae-request-page": "ОАЭ — страница Send a request",
  cz: "Чехия — форма на главной",
  "cz-contact-page": "Чехия — страница контактов",
  site: "Сайт",
};

export function sourceLabel(source: string) {
  // `source` comes from the visitor: «constructor» must not reach Object.prototype.
  return Object.hasOwn(sourceLabels, source) ? sourceLabels[source] : source;
}

/** Forms of the Kazakhstan site: their visitors read Russian, so the server may answer in it. */
export const kzSources: readonly string[] = ["home", "hero", "request-page"];
