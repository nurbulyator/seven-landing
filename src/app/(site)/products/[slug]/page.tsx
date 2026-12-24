import { notFound } from "next/navigation";

import { requestHref } from "@/components/site/nav";
import { ButtonLink, container, ListCard, PageShell, Section, Split, TextCard } from "@/components/site/page-kit";
import { ProductPageView, productBackLink } from "@/components/site/product-page";
import { catalogSolutions } from "@/site/catalog-content.js";
import { getLiveProduct } from "@/site/content/live";
import { JsonLd } from "@/site/components/json-ld";
import { routeSlug } from "@/site/lib/entry-slug";
import { pageMetadata } from "@/site/lib/page-metadata";
import { breadcrumbs } from "@/site/lib/structured-data";
import { siteOrigin } from "@/site/site-origin";

type DetailSection = { title: string; text: string };
type Detail = { slug: string; title: string; category: string; direction: string; lead: string; points: string[]; sections: DetailSection[] };

/** Every page of the catalogue is in code; an unknown slug is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return catalogSolutions.map((entry: { slug: string }) => ({ slug: entry.slug }));
}

function catalogEntry(slug: string): Detail | undefined {
  return catalogSolutions.find((item: { slug: string }) => item.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  const entry = catalogEntry(slug);
  if (!entry) return {};
  const product = await getLiveProduct(slug);
  return pageMetadata({ path: `/products/${slug}`, title: product?.title || entry.title, description: product?.lead || entry.lead });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  const detail = catalogEntry(slug);
  if (!detail) notFound();
  const back = productBackLink(detail.category, detail.direction);

  // The page as the editor left it in the CMS section «Продукты и услуги».
  const product = await getLiveProduct(slug);
  if (product) {
    return (
      <ProductPageView slug={slug} page={product} category={detail.category} direction={detail.direction}>
        <JsonLd data={trail(product.title, slug, back)} />
      </ProductPageView>
    );
  }

  return (
    <PageShell eyebrow={`${detail.category} · ${detail.direction}`} title={detail.title} lead={detail.lead} back={back}>
      <JsonLd data={trail(detail.title, slug, back)} />
      <Section>
        <Split>
          <ListCard eyebrow="Ключевые возможности" items={detail.points} />
          <TextCard eyebrow="Следующий шаг" title={<>Обсудим контекст <em>и состав решения.</em></>} action={<ButtonLink href={requestHref(slug)}>Направить запрос</ButtonLink>}>
            <p>Подберём состав решения с учётом вашей инфраструктуры и ограничений.</p>
          </TextCard>
        </Split>
      </Section>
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

/** Хлебные крошки: Главная → «Продукты» или направление услуги → страница. */
function trail(title: string, slug: string, back: { href: string; label: string }) {
  const parent = back.href === "/products" ? "Продукты" : back.label;
  return breadcrumbs([
    { name: "Главная", url: siteOrigin },
    { name: parent, url: `${siteOrigin}${back.href}` },
    { name: title, url: `${siteOrigin}${encodeURI(`/products/${slug}`)}` },
  ]);
}
