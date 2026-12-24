"use client";

import Link from "next/link";
import { useState } from "react";

import { ArrowIcon, Eyebrow } from "@/components/site/page-kit";
import { insightRubrics, type InsightRubric } from "@/site/insight-rubrics";

export type InsightCard = { slug: string; title: string; summary: string; rubric?: InsightRubric; date: string; dateTime?: string };

/**
 * Публикации из CMS: карточка ведёт на свою страницу. Фильтр по рубрикам — только когда есть
 * из чего выбирать (публикации хотя бы в двух рубриках), и только по рубрикам с публикациями.
 */
export function InsightsFeed({ entries }: { entries: InsightCard[] }) {
  const [filter, setFilter] = useState<InsightRubric | null>(null);
  const rubrics = (Object.keys(insightRubrics) as InsightRubric[]).filter((rubric) => entries.some((entry) => entry.rubric === rubric));
  const filtered = rubrics.length > 1;
  const active = filtered && filter && rubrics.includes(filter) ? filter : null;
  const shown = active ? entries.filter((entry) => entry.rubric === active) : entries;
  const options = [{ key: null, label: "Все", count: entries.length }, ...rubrics.map((key) => ({ key, label: insightRubrics[key], count: entries.filter((entry) => entry.rubric === key).length }))];

  return (
    <>
      {filtered && (
        <div role="group" aria-label="Рубрики" className="mt-4 mb-8 flex flex-wrap gap-2">
          {options.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={active === option.key}
              onClick={() => setFilter(option.key)}
              className="min-h-11 cursor-pointer rounded-full border border-line px-4 py-2 text-[0.95rem] text-fg/80 transition-colors hover:border-fg/30 hover:text-fg aria-pressed:border-fg aria-pressed:bg-fg aria-pressed:text-bg"
            >
              {option.label} <span className="tabular-nums opacity-70">{option.count}</span>
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4">
        {shown.map((entry) => (
          <article key={entry.slug} className="group relative rounded-[24px] bg-card p-7 pr-20 shadow-[0_1px_0_var(--line)] transition-transform duration-500 hover:-translate-y-0.5 sm:p-10 sm:pr-28">
            <Eyebrow>
              {entry.rubric ? insightRubrics[entry.rubric] : "Публикация"}
              {entry.date && (
                <>
                  {" · "}
                  <time dateTime={entry.dateTime}>{entry.date}</time>
                </>
              )}
            </Eyebrow>
            <h2 className="mt-4 text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.08] font-semibold tracking-[-0.035em]">
              {/* ссылка растянута на всю карточку */}
              <Link href={`/insights/${entry.slug}`} className="after:absolute after:inset-0 after:rounded-[24px]">
                {entry.title}
              </Link>
            </h2>
            {entry.summary && <p className="mt-3 max-w-[44rem] text-[1.05rem] leading-relaxed text-fg/75">{entry.summary}</p>}
            <span aria-hidden className="absolute top-7 right-7 grid size-10 place-items-center rounded-full border border-line text-fg/60 transition-[background-color,color,transform] duration-500 group-hover:rotate-45 group-hover:bg-accent group-hover:text-[#050708] sm:top-10 sm:right-10">
              <ArrowIcon />
            </span>
          </article>
        ))}
      </div>
    </>
  );
}
