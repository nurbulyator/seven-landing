import { notFound } from "next/navigation";

import { DirectionView } from "@/components/site/direction-page";
import { publishedEntry } from "@/site/cms-content";
import { JsonLd } from "@/site/components/json-ld";
import { getLiveHomeContent } from "@/site/content/live";
import { relatedProducts } from "@/site/content/related-products";
import { directionPhoto } from "@/site/direction-photos";
import { routeSlug } from "@/site/lib/entry-slug";
import { pageMetadata } from "@/site/lib/page-metadata";
import { breadcrumbs } from "@/site/lib/structured-data";
import { solutions } from "@/site/site-content";
import { siteOrigin } from "@/site/site-origin";

/** The six built-in directions prerender; a CMS-authored slug renders on demand. */
export function generateStaticParams() {
  return solutions.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  if (solutions.some((entry) => entry.slug === slug)) {
    const { title, lead } = (await getLiveHomeContent()).pages[slug];
    return pageMetadata({ path: `/directions/${slug}`, title, description: lead });
  }
  const entry = await publishedEntry("direction", slug);
  return entry ? pageMetadata({ path: `/directions/${slug}`, title: entry.title, description: entry.summary || entry.title }) : {};
}

function crumbs(slug: string, name: string) {
  return <JsonLd data={breadcrumbs([{ name: "Главная", url: siteOrigin }, { name: "Направления", url: `${siteOrigin}/directions` }, { name, url: `${siteOrigin}${encodeURI(`/directions/${slug}`)}` }])} />;
}

export default async function DirectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = routeSlug((await params).slug);
  const index = solutions.findIndex((entry) => entry.slug === slug);

  if (index >= 0) {
    const direction = solutions[index];
    const [home, related] = await Promise.all([getLiveHomeContent(), relatedProducts(direction.label)]);
    const photo = directionPhoto(slug, index, home.pictures);
    return (
      <>
        {crumbs(slug, home.pages[slug].title)}
        <DirectionView number={direction.id} content={home.pages[slug]} photo={photo ? { src: photo, alt: direction.visual.alt } : undefined} tags={direction.tags} related={related} />
      </>
    );
  }

  const entry = await publishedEntry("direction", slug);
  // A real 404 for an unknown slug, not an empty page that answers 200.
  if (!entry) notFound();
  return (
    <>
      {crumbs(slug, entry.title)}
      <DirectionView
        content={{
          title: entry.title,
          lead: entry.summary,
          scope: ["Обследование задачи", "Проектирование и внедрение", "Поддержка после запуска"],
          resultTitle: "Новый технологический контур.",
          result: "Состав работ и результат согласуем с учётом вашей задачи.",
          more: { title: "", text: "" },
        }}
        body={entry.body}
      />
    </>
  );
}
