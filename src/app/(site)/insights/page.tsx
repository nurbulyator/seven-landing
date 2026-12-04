import Link from "next/link";

import { ArrowIcon, container, Eyebrow, PageShell } from "@/components/site/page-kit";
import { publishedListing } from "@/site/cms-content";
import { formatPublished } from "@/site/lib/cms-dates";
import { pageMetadata } from "@/site/lib/page-metadata";

export const metadata = pageMetadata({
  path: "/insights",
  title: "Новости",
  description: "Новости Seven Hills, обновления продуктов и изменения законодательства, которые касаются цифровых систем организаций Казахстана.",
});

/** Announcements that ship with the site until the editors publish their own. */
const posts = [
  { type: "Новости компании", title: "Системы остаются управляемыми в момент изменений", summary: "Практика связывания инфраструктуры, данных и эксплуатации в едином контуре." },
  { type: "Изменения версий", title: "Обновления продуктов без потери устойчивости", summary: "Фиксируем значимые изменения версий и их влияние на действующие конфигурации." },
  { type: "Изменения законодательства", title: "Что учитывать при развитии контура информационной безопасности", summary: "Навигатор для команд, работающих с критичными данными и инфраструктурой." },
];

const rubrics = ["Новости компании", "Изменения версий", "Изменения законодательства"];

/**
 * The news feed, rendered on the server, so the publications are in the HTML a
 * crawler reads. Each CMS publication links to a page of its own; the built-in
 * announcements have none and stay plain rows.
 */
export default async function Insights() {
  const entries = await publishedListing("insight");
  return (
    <PageShell eyebrow="Новости" title={<>Практика, изменения <em>и технологический контекст.</em></>} lead="Новости компании, обновления продуктов и изменения законодательства.">
      <section className={`${container} mt-4`}>
        <div className="grid gap-4 lg:grid-cols-12">
          <aside className="rounded-[24px] bg-bg-2 p-7 sm:p-10 lg:col-span-4 lg:self-start">
            <Eyebrow>Рубрики</Eyebrow>
            <ul className="mt-5 grid gap-2">
              {rubrics.map((rubric) => (
                <li key={rubric} className="text-[1.1rem] font-medium tracking-[-0.01em]">
                  {rubric}
                </li>
              ))}
            </ul>
          </aside>
          <div className="grid gap-4 lg:col-span-8">
            {entries.map((entry) => (
              <article key={entry.slug} className="group relative rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line)] transition-transform duration-500 hover:-translate-y-0.5 sm:p-10">
                <Eyebrow>Публикация{entry.publishedAt ? ` · ${formatPublished(entry.publishedAt)}` : ""}</Eyebrow>
                <h2 className="mt-4 text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.08] font-semibold tracking-[-0.035em]">
                  {/* ссылка растянута на всю карточку */}
                  <Link href={`/insights/${entry.slug}`} className="after:absolute after:inset-0 after:rounded-[24px]">
                    {entry.title}
                  </Link>
                </h2>
                {entry.summary && <p className="mt-3 max-w-[44rem] text-[1.05rem] leading-relaxed text-fg/70">{entry.summary}</p>}
                <span aria-hidden className="absolute top-7 right-7 grid size-10 place-items-center rounded-full border border-line text-fg/60 transition-[background-color,color,transform] duration-500 group-hover:rotate-45 group-hover:bg-accent group-hover:text-[#050708] sm:top-10 sm:right-10">
                  <ArrowIcon />
                </span>
              </article>
            ))}
            {posts.map((post) => (
              <article key={`${post.type}-${post.title}`} className="rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line)] sm:p-10">
                <Eyebrow>{post.type}</Eyebrow>
                <h2 className="mt-4 text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.08] font-semibold tracking-[-0.035em]">{post.title}</h2>
                <p className="mt-3 max-w-[44rem] text-[1.05rem] leading-relaxed text-fg/70">{post.summary}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
