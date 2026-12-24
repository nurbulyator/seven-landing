import type { ReactNode } from "react";

import { productCategories, requestHref } from "@/components/site/nav";
import { ButtonLink, ListCard, PageShell, Section, Split, TextCard } from "@/components/site/page-kit";
import { ContactLines, DocLinks, ProductBlocks, ProductCover, ProductNote } from "@/components/site/product-blocks";
import type { ProductContent } from "@/site/content/products";
import { solutions } from "@/site/site-content";

/**
 * Куда ведёт «назад» со страницы каталога: оборудование и собственное ПО — в «Продукты»,
 * услуга — на страницу своего направления (IT Service Management — на «Поддержку 24/7»).
 */
export function productBackLink(category: string, direction: string) {
  if ((productCategories as readonly string[]).includes(category)) return { href: "/products", label: "Все продукты" };
  if (direction === "Поддержка 24/7") return { href: "/support", label: "Поддержка 24/7" };
  const home = solutions.find((entry) => entry.label === direction);
  return home ? { href: `/directions/${home.slug}`, label: home.label } : { href: "/directions", label: "Все направления" };
}

/**
 * Страница продукта или услуги каталога целиком: первый экран, разделы описания, документы,
 * «Следующий шаг». Общая для сайта и предпросмотра в CMS: сайт отдаёт её с сервера, предпросмотр
 * собирает из черновика редактора. Тексты и картинки — из раздела CMS «Продукты и услуги».
 *
 * `data-cms-block` отмечает части страницы, которые открывает редактор, — для предпросмотра.
 */
export function ProductPageView({ slug, page, category, direction, children }: { slug: string; page: ProductContent; category: string; direction: string; children?: ReactNode }) {
  const docs = page.docs?.length ? page.docs : undefined;
  const back = productBackLink(category, direction);
  return (
    <PageShell eyebrow={`${category} · ${direction}`} title={page.title} lead={page.lead || undefined} back={back}>
      {children}
      {page.cover ? (
        <div data-cms-block="cover">
          <ProductCover page={page} points={page.points} />
        </div>
      ) : (
        <Section>
          <Split>
            <ListCard eyebrow="Ключевые возможности" items={page.points.filter((point) => point.trim())}>
              {docs && (
                <div className="mt-8" data-cms-block="docs">
                  <DocLinks docs={docs} />
                </div>
              )}
            </ListCard>
            <NextStep slug={slug} page={page} />
          </Split>
        </Section>
      )}
      <ProductBlocks blocks={page.blocks} />
      {/* у продукта с обложкой «Следующий шаг» — в конце, после всего описания */}
      {page.cover && (
        <Section className="mt-16 lg:mt-24">
          <Split>
            <NextStep slug={slug} page={page} />
            {docs && (
              <ListCard eyebrow="Документы">
                <div className="mt-6" data-cms-block="docs">
                  <DocLinks docs={docs} />
                </div>
              </ListCard>
            )}
          </Split>
        </Section>
      )}
      {page.copyright?.trim() && <ProductNote text={page.copyright} />}
    </PageShell>
  );
}

/** Карточка «Следующий шаг»: запрос, а у продукта со своими контактами — и они. */
function NextStep({ slug, page }: { slug: string; page: ProductContent }) {
  return (
    <TextCard eyebrow="Следующий шаг" title={<>Обсудим контекст <em>и состав решения.</em></>} action={<ButtonLink href={requestHref(slug)}>Направить запрос</ButtonLink>}>
      <div className="grid gap-4" data-cms-block="contacts">
        <p>{page.contacts?.text || "Подберём состав решения с учётом вашей инфраструктуры и ограничений."}</p>
        {page.contacts && <ContactLines items={page.contacts.channels} />}
      </div>
    </TextCard>
  );
}

/** Где на странице стоит каждый блок редактора; блоки без отметки предпросмотр ищет по тексту. */
export function productBlockSelectors(slug: string, page: ProductContent): Record<string, string> {
  const base = `pages.${slug}`;
  return {
    [base]: "#top",
    [`${base}.cover`]: '[data-cms-block="cover"]',
    [`${base}.docs`]: '[data-cms-block="docs"]',
    [`${base}.contacts`]: '[data-cms-block="contacts"]',
    ...Object.fromEntries(page.blocks.map((_, index) => [`${base}.blocks.${index}`, `[data-cms-block="blocks.${index}"]`])),
  };
}
