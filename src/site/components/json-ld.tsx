/**
 * Structured data for search engines (schema.org as JSON-LD). Rendered on the
 * server into the page's HTML. `<` is escaped, so text from the CMS can never
 * close the script element early.
 */
export function JsonLd({ data }: { data: object | object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
