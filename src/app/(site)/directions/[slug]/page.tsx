import Image from "next/image";
import { notFound } from "next/navigation";

import { ButtonLink, CardGrid, ListCard, LinkCard, PageShell, ProseCard, proseClass, Section, Split, TextCard } from "@/components/site/page-kit";
import { catalogSolutions } from "@/site/catalog-content.js";
import { publishedEntry } from "@/site/cms-content";
import { EntryText, entryParagraphs } from "@/site/components/entry-text";
import { JsonLd } from "@/site/components/json-ld";
import { getLiveHomeContent, getLiveProducts } from "@/site/content/live";
import { directionPhoto } from "@/site/direction-photos";
import { routeSlug } from "@/site/lib/entry-slug";
import { pageMetadata } from "@/site/lib/page-metadata";
import { breadcrumbs } from "@/site/lib/structured-data";
import { solutions } from "@/site/site-content";
import { siteOrigin, withBasePath } from "@/site/site-origin";

// `tags` is readonly on the built-in directions, so the shared shape has to be too.
type Detail = { id: string; label: string; title: string; text: string; tags: readonly string[]; scope: readonly string[]; outcome: string };

/** The six built-in directions prerender; a CMS-authored slug renders on demand. */
export function generateStaticParams() {
  return solutions.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  const staticDirection = solutions.find((entry) => entry.slug === slug);
  if (staticDirection) return pageMetadata({ path: `/directions/${slug}`, title: staticDirection.label, description: staticDirection.text });
  const entry = await publishedEntry("direction", slug);
  return entry ? pageMetadata({ path: `/directions/${slug}`, title: entry.title, description: entry.summary || entry.title }) : {};
}

export default async function DirectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  const index = solutions.findIndex((entry) => entry.slug === slug);
  const staticDirection = index >= 0 ? solutions[index] : undefined;

  let detail: Detail | null = staticDirection ?? null;
  // The main text an editor wrote, for a direction that comes from the CMS.
  let body: string | null = null;
  if (!detail) {
    const entry = await publishedEntry("direction", slug);
    body = entry?.body ?? null;
    detail = entry && {
      id: "",
      label: entry.title,
      title: "Новый технологический контур.",
      text: entry.summary,
      tags: [],
      scope: ["Обследование задачи", "Проектирование и внедрение", "Поддержка после запуска"],
      outcome: "Состав работ и результат согласуем с учётом вашей задачи.",
    };
  }

  // A real 404 for an unknown slug, not an empty page that answers 200.
  if (!detail) notFound();

  // Names and leads of the related products as the editor left them in the CMS.
  const products = staticDirection ? (await getLiveProducts()).pages : {};
  const related = staticDirection
    ? catalogSolutions
      .filter((entry: { direction: string }) => entry.direction === staticDirection.label)
      .map((entry: { slug: string; category: string; title: string; lead: string }) => ({ ...entry, title: products[entry.slug]?.title || entry.title, lead: products[entry.slug]?.lead || entry.lead }))
    : [];
  const photo = staticDirection ? directionPhoto(staticDirection.slug, index, (await getLiveHomeContent()).pictures) : undefined;

  return (
    <PageShell eyebrow={detail.id ? `${detail.id} · Направление` : "Направление"} title={detail.label} lead={detail.text} back={{ href: "/directions", label: "Все направления" }}>
      <JsonLd data={breadcrumbs([{ name: "Главная", url: siteOrigin }, { name: "Направления", url: `${siteOrigin}/directions` }, { name: detail.label, url: `${siteOrigin}${encodeURI(`/directions/${slug}`)}` }])} />
      {photo && staticDirection && (
        <Section>
          <div className="relative aspect-[21/9] overflow-hidden rounded-[24px] bg-[#050708] max-sm:aspect-[4/3]">
            <Image src={withBasePath(photo)} alt={staticDirection.visual.alt} fill sizes="(max-width: 1440px) 100vw, 1440px" className="object-cover" preload />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050708]/50 to-transparent" />
            {detail.tags.length > 0 && (
              <div className="absolute bottom-6 left-6 flex flex-wrap gap-2 sm:bottom-8 sm:left-8">
                {detail.tags.map((tag) => (
                  <span key={tag} className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[0.85rem] text-white/90 backdrop-blur-md">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Section>
      )}
      <Section>
        <Split>
          <ListCard eyebrow="Что входит" items={detail.scope} />
          <TextCard eyebrow="Результат" title={detail.title} action={<ButtonLink href="/request">Обсудить задачу</ButtonLink>}>
            <p>{detail.outcome}</p>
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
      {related.length > 0 && (
        <Section eyebrow="Продукты и услуги направления" title={<>Конкретные <em>продукты и сервисы.</em></>}>
          <CardGrid>
            {related.map((entry: { slug: string; category: string; title: string; lead: string }, i: number) => (
              <LinkCard key={entry.slug} href={`/products/${entry.slug}`} number={String(i + 1).padStart(2, "0")} kicker={entry.category} title={entry.title} text={entry.lead} as="h3" />
            ))}
          </CardGrid>
        </Section>
      )}
    </PageShell>
  );
}
