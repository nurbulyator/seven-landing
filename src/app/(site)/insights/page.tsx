import { ButtonLink, container, Eyebrow, PageShell } from "@/components/site/page-kit";
import { publishedListing } from "@/site/cms-content";
import { insightRubrics } from "@/site/insight-rubrics";
import { formatPublished, parseCmsTimestamp } from "@/site/lib/cms-dates";
import { pageMetadata } from "@/site/lib/page-metadata";

import { InsightsFeed } from "./insights-feed";

export const metadata = pageMetadata({
  path: "/insights",
  title: "Новости",
  description: "Новости Seven Hills, обновления продуктов и изменения законодательства, которые касаются цифровых систем организаций Казахстана.",
});

/**
 * The news feed, rendered on the server, so the publications are in the HTML a
 * crawler reads. Only what the editors published in the CMS, each with a page
 * of its own; while there is nothing, the page says so.
 */
export default async function Insights() {
  const entries = (await publishedListing("insight")).map(({ slug, title, summary, publishedAt, rubric }) => ({
    slug,
    title,
    summary,
    rubric,
    date: formatPublished(publishedAt),
    dateTime: parseCmsTimestamp(publishedAt)?.toISOString(),
  }));
  return (
    <PageShell eyebrow="Новости" title={<>Практика, изменения <em>и технологический контекст.</em></>} lead="Новости компании, обновления продуктов и изменения законодательства.">
      <section className={`${container} mt-4`}>
        {entries.length > 0 ? (
          <InsightsFeed entries={entries} />
        ) : (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-[24px] bg-bg-2 p-7 sm:p-10 lg:col-span-4">
              <Eyebrow>Темы раздела</Eyebrow>
              <ul className="mt-5 grid gap-2">
                {Object.values(insightRubrics).map((rubric) => (
                  <li key={rubric} className="text-[1.1rem] font-medium tracking-[-0.01em]">
                    {rubric}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line)] sm:p-10 lg:col-span-8">
              <h2 className="text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.08] font-semibold tracking-[-0.035em]">Публикаций пока нет.</h2>
              <p className="mt-3 max-w-[44rem] text-[1.05rem] leading-relaxed text-fg/75">Когда выйдет первый материал, он появится здесь. А пока посмотрите наши продукты или расскажите о своей задаче.</p>
              <div className="mt-auto flex flex-wrap gap-3 pt-9">
                <ButtonLink href="/products">Смотреть продукты</ButtonLink>
                <ButtonLink href="/request">Направить запрос</ButtonLink>
              </div>
            </div>
          </div>
        )}
      </section>
    </PageShell>
  );
}
