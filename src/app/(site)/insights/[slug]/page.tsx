import { notFound } from "next/navigation";

import { ButtonLink, PageShell, ProseCard, proseClass, Section, Split, TextCard } from "@/components/site/page-kit";
import { parseBody } from "@/site/cms-body";
import { publishedEntry } from "@/site/cms-content";
import { EntryText } from "@/site/components/entry-text";
import { JsonLd } from "@/site/components/json-ld";
import { insightRubrics } from "@/site/insight-rubrics";
import { formatPublished, parseCmsTimestamp } from "@/site/lib/cms-dates";
import { routeSlug } from "@/site/lib/entry-slug";
import { pageMetadata, SITE_NAME } from "@/site/lib/page-metadata";
import { article, breadcrumbs } from "@/site/lib/structured-data";
import { siteOrigin } from "@/site/site-origin";

type Params = { params: Promise<{ slug: string }> };

/**
 * One publication from the CMS «Инсайты» collection. None is built ahead —
 * the build has no database — so each renders on its first visit and is
 * cached; the CMS drops the cache when the entry changes. A draft, a deleted
 * entry or an unknown address is a real 404.
 */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Params) {
  const slug = routeSlug((await params).slug);
  const entry = await publishedEntry("insight", slug);
  if (!entry) return {};
  return pageMetadata({ path: `/insights/${entry.slug}`, title: entry.title, description: entry.summary || entry.title, type: "article" });
}

export default async function InsightPage({ params }: Params) {
  const slug = routeSlug((await params).slug);
  const entry = await publishedEntry("insight", slug);
  if (!entry) notFound();
  const published = entry.publishedAt ? formatPublished(entry.publishedAt) : "";
  const url = `${siteOrigin}${encodeURI(`/insights/${slug}`)}`;
  const { image, rubric } = parseBody(entry.body);
  const kind = rubric ? insightRubrics[rubric] : "Публикация";

  return (
    <PageShell eyebrow={published ? `${kind} · ${published}` : kind} title={entry.title} lead={entry.summary} back={{ href: "/insights", label: "Все новости" }}>
      <JsonLd
        data={[
          article({
            headline: entry.title,
            description: entry.summary,
            url,
            image: image ? (image.startsWith("/") ? `${siteOrigin}${image}` : image) : undefined,
            datePublished: parseCmsTimestamp(entry.publishedAt)?.toISOString(),
            publisher: { name: SITE_NAME, logo: `${siteOrigin}/apple-icon.png` },
          }),
          breadcrumbs([{ name: "Главная", url: siteOrigin }, { name: "Новости", url: `${siteOrigin}/insights` }, { name: entry.title, url }]),
        ]}
      />
      <Section>
        <Split>
          <ProseCard>
            <EntryText body={entry.body} className={proseClass} />
          </ProseCard>
          <div className="lg:col-span-5 lg:self-start">
            <TextCard eyebrow="Обсудить задачу" title={<>Нужна похожая система <em>или консультация?</em></>} action={<ButtonLink href="/request">Направить запрос</ButtonLink>}>
              <p>Расскажите о контексте — подключим профильную команду Seven Hills.</p>
            </TextCard>
          </div>
        </Split>
      </Section>
    </PageShell>
  );
}
