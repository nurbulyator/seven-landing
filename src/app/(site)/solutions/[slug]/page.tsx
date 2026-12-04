import { notFound } from "next/navigation";

import { ButtonLink, container, ListCard, PageShell, ProseCard, proseClass, Section, Split, TextCard } from "@/components/site/page-kit";
import { ContactLines, DocLinks, ProductBlocks, ProductCover, ProductNote } from "@/components/site/product-blocks";
import { catalogSolutions } from "@/site/catalog-content.js";
import { publishedEntry } from "@/site/cms-content";
import { EntryText, entryParagraphs } from "@/site/components/entry-text";
import { JsonLd } from "@/site/components/json-ld";
import { routeSlug } from "@/site/lib/entry-slug";
import { pageMetadata } from "@/site/lib/page-metadata";
import { breadcrumbs } from "@/site/lib/structured-data";
import { productPages, type ProductPage } from "@/site/product-pages";
import { siteOrigin } from "@/site/site-origin";

type DetailSection = { title: string; text: string };
type Detail = { title: string; category: string; direction: string; lead: string; points: string[]; sections: DetailSection[] };

/** Catalog entries prerender; a CMS-authored slug renders on demand. */
export function generateStaticParams() {
  return catalogSolutions.map((entry: { slug: string }) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  const staticEntry: Detail | undefined = catalogSolutions.find((item: { slug: string }) => item.slug === slug);
  if (staticEntry) return pageMetadata({ path: `/solutions/${slug}`, title: staticEntry.title, description: staticEntry.lead });
  const entry = await publishedEntry("solution", slug);
  return entry ? pageMetadata({ path: `/solutions/${slug}`, title: entry.title, description: entry.summary || entry.title }) : {};
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  const staticEntry: Detail | undefined = catalogSolutions.find((item: { slug: string }) => item.slug === slug);

  let detail: Detail | null = staticEntry ?? null;
  // The main text an editor wrote, for a solution that comes from the CMS.
  let body: string | null = null;
  if (!detail) {
    const entry = await publishedEntry("solution", slug);
    body = entry?.body ?? null;
    detail = entry && {
      title: entry.title,
      category: "Новое решение",
      direction: "Seven Hills",
      lead: entry.summary,
      points: ["Подбор состава решения под задачу", "Экспертиза Seven Hills для внедрения", "Поддержка после запуска"],
      sections: [],
    };
  }

  // A real 404 for an unknown slug.
  if (!detail) notFound();

  // Full description carried over from the old site: product lines, specs, screenshots, PDFs.
  const page = staticEntry ? productPages[slug] : undefined;

  return (
    <PageShell eyebrow={`${detail.category} · ${detail.direction}`} title={detail.title} lead={detail.lead} back={{ href: "/solutions", label: "Все решения" }}>
      <JsonLd data={breadcrumbs([{ name: "Главная", url: siteOrigin }, { name: "Каталог решений", url: `${siteOrigin}/solutions` }, { name: detail.title, url: `${siteOrigin}${encodeURI(`/solutions/${slug}`)}` }])} />
      {page?.cover ? (
        <ProductCover page={page} points={detail.points} />
      ) : (
        <Section>
          <Split>
            <ListCard eyebrow="Ключевые возможности" items={detail.points}>
              {page?.docs && (
                <div className="mt-8">
                  <DocLinks docs={page.docs} />
                </div>
              )}
            </ListCard>
            <NextStep page={page} />
          </Split>
        </Section>
      )}
      {entryParagraphs(body).length > 0 && (
        <Section>
          <Split>
            <ProseCard>
              <EntryText body={body} className={proseClass} />
            </ProseCard>
          </Split>
        </Section>
      )}
      {page && <ProductBlocks blocks={page.blocks} />}
      {!page && detail.sections.length > 0 && (
        <section className={`${container} mt-4`}>
          <div className="grid gap-4 md:grid-cols-2">
            {detail.sections.map((section, index) => (
              <article key={section.title} className="rounded-[24px] bg-bg-2 p-7 sm:p-10">
                <span className="text-brand text-[2.4rem] leading-none font-bold tracking-[-0.04em] tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                <h2 className="mt-6 text-[1.6rem] leading-[1.1] font-semibold tracking-[-0.03em]">{section.title}</h2>
                <p className="mt-3 text-[1.05rem] leading-relaxed text-fg/70">{section.text}</p>
              </article>
            ))}
          </div>
        </section>
      )}
      {/* у продукта с обложкой «Следующий шаг» — в конце, после всего описания */}
      {page?.cover && (
        <Section className="mt-16 lg:mt-24">
          <Split>
            <NextStep page={page} />
            {page.docs && (
              <ListCard eyebrow="Документы">
                <div className="mt-6">
                  <DocLinks docs={page.docs} />
                </div>
              </ListCard>
            )}
          </Split>
        </Section>
      )}
      {page?.note && <ProductNote text={page.note} />}
    </PageShell>
  );
}

/** Карточка «Следующий шаг»: запрос, а у продукта со своими контактами — и они. */
function NextStep({ page }: { page?: ProductPage }) {
  return (
    <TextCard eyebrow="Следующий шаг" title={<>Обсудим контекст <em>и состав решения.</em></>} action={<ButtonLink href="/request">Направить запрос</ButtonLink>}>
      <p>{page?.contacts?.text ?? "Подберём состав решения с учётом вашей инфраструктуры и ограничений."}</p>
      {page?.contacts && <ContactLines items={page.contacts.items} />}
    </TextCard>
  );
}
