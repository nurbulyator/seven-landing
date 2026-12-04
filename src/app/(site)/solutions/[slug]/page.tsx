import { notFound } from "next/navigation";

import { ButtonLink, container, ListCard, PageShell, ProseCard, proseClass, Section, Split, TextCard } from "@/components/site/page-kit";
import { ProductPageView } from "@/components/site/product-page";
import { catalogSolutions } from "@/site/catalog-content.js";
import { getLiveProduct } from "@/site/content/live";
import { publishedEntry } from "@/site/cms-content";
import { EntryText, entryParagraphs } from "@/site/components/entry-text";
import { JsonLd } from "@/site/components/json-ld";
import { routeSlug } from "@/site/lib/entry-slug";
import { pageMetadata } from "@/site/lib/page-metadata";
import { breadcrumbs } from "@/site/lib/structured-data";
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
  if (staticEntry) {
    const product = await getLiveProduct(slug);
    return pageMetadata({ path: `/solutions/${slug}`, title: product?.title || staticEntry.title, description: product?.lead || staticEntry.lead });
  }
  const entry = await publishedEntry("solution", slug);
  return entry ? pageMetadata({ path: `/solutions/${slug}`, title: entry.title, description: entry.summary || entry.title }) : {};
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  const staticEntry: Detail | undefined = catalogSolutions.find((item: { slug: string }) => item.slug === slug);

  // A catalogue product: its page as the editor left it in the CMS section «Продукты и услуги».
  const product = staticEntry ? await getLiveProduct(slug) : undefined;
  if (staticEntry && product) {
    return (
      <ProductPageView page={product} category={staticEntry.category} direction={staticEntry.direction}>
        <JsonLd data={trail(product.title, slug)} />
      </ProductPageView>
    );
  }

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

  return (
    <PageShell eyebrow={`${detail.category} · ${detail.direction}`} title={detail.title} lead={detail.lead} back={{ href: "/solutions", label: "Все решения" }}>
      <JsonLd data={trail(detail.title, slug)} />
      <Section>
        <Split>
          <ListCard eyebrow="Ключевые возможности" items={detail.points} />
          <TextCard eyebrow="Следующий шаг" title={<>Обсудим контекст <em>и состав решения.</em></>} action={<ButtonLink href="/request">Направить запрос</ButtonLink>}>
            <p>Подберём состав решения с учётом вашей инфраструктуры и ограничений.</p>
          </TextCard>
        </Split>
      </Section>
      {entryParagraphs(body).length > 0 && (
        <Section>
          <Split>
            <ProseCard>
              <EntryText body={body} className={proseClass} />
            </ProseCard>
          </Split>
        </Section>
      )}
      {detail.sections.length > 0 && (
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
    </PageShell>
  );
}

function trail(title: string, slug: string) {
  return breadcrumbs([{ name: "Главная", url: siteOrigin }, { name: "Каталог решений", url: `${siteOrigin}/solutions` }, { name: title, url: `${siteOrigin}${encodeURI(`/solutions/${slug}`)}` }]);
}
