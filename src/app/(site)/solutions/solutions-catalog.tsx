"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ArrowIcon, CardGrid, LinkCard } from "@/components/site/page-kit";
import type { ProductImage } from "@/site/product-pages";
import { withBasePath } from "@/site/site-origin";

export type CatalogEntry = { slug: string; title: string; category: string; lead: string; image?: ProductImage };

/** Карточка оборудования: фото на светлой подложке сверху, как в каталоге производителя. */
function ProductCard({ entry, number }: { entry: CatalogEntry & { image: ProductImage }; number: string }) {
  return (
    <Link
      href={`/solutions/${entry.slug}`}
      className="group flex flex-col overflow-hidden rounded-[24px] bg-card shadow-[0_1px_0_var(--line)] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_1px_0_var(--line),0_30px_60px_-36px_var(--shadow)]"
    >
      <span className="relative flex aspect-[4/3] items-center justify-center bg-[radial-gradient(120%_100%_at_50%_0%,#ffffff_0%,#eef2f2_70%)] p-8 dark:bg-[radial-gradient(120%_100%_at_50%_0%,#f4f7f7_0%,#d9e0e0_75%)]">
        <Image
          src={withBasePath(entry.image.src)}
          alt={entry.image.alt}
          width={entry.image.width}
          height={entry.image.height}
          sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
          className="h-full w-auto max-w-full object-contain transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
        />
        <span className="absolute top-5 left-5 text-[0.85rem] font-semibold text-[#050708]/45 tabular-nums">{number}</span>
        <span className="absolute top-4 right-4 grid size-10 place-items-center rounded-full border border-[#050708]/15 text-[#050708]/70 transition-[background-color,color,border-color,transform] duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-[#050708]">
          <ArrowIcon />
        </span>
      </span>
      <span className="flex flex-1 flex-col p-7 sm:p-8">
        <span className="text-[0.88rem] font-medium text-accent-ink dark:text-accent">{entry.category}</span>
        <h2 className="mt-2 text-[1.55rem] leading-[1.1] font-semibold tracking-[-0.03em]">{entry.title}</h2>
        <p className="mt-3 leading-snug text-fg/65">{entry.lead}</p>
      </span>
    </Link>
  );
}

const ALL = "Все";

/** The category filter over a catalogue the server has already rendered in full. */
export function SolutionsCatalog({ entries }: { entries: CatalogEntry[] }) {
  const [filter, setFilter] = useState(ALL);
  const categories = useMemo(() => [ALL, ...new Set(entries.map((entry) => entry.category))], [entries]);
  const shown = filter === ALL ? entries : entries.filter((entry) => entry.category === filter);
  return (
    <>
      <div role="group" aria-label="Категории решений" className="mb-8 flex flex-wrap gap-2">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
            className="cursor-pointer rounded-full border border-line px-4 py-2 text-[0.92rem] text-fg/70 transition-colors hover:border-fg/30 hover:text-fg aria-pressed:border-fg aria-pressed:bg-fg aria-pressed:text-bg"
          >
            {item}
          </button>
        ))}
      </div>
      <CardGrid>
        {shown.map((entry, index) => {
          const number = String(index + 1).padStart(2, "0");
          return entry.image ? (
            <ProductCard key={entry.slug} entry={{ ...entry, image: entry.image }} number={number} />
          ) : (
            <LinkCard key={entry.slug} href={`/solutions/${entry.slug}`} number={number} kicker={entry.category} title={entry.title} text={entry.lead} />
          );
        })}
      </CardGrid>
    </>
  );
}
