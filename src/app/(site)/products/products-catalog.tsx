"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ArrowIcon } from "@/components/site/page-kit";
import type { ProductImage } from "@/site/product-pages";
import { withBasePath } from "@/site/site-origin";

export type CatalogEntry = { slug: string; title: string; category: string; direction: string; lead: string; image?: ProductImage };

/** Карточка оборудования: фото на светлой подложке сверху, как в каталоге производителя. */
function ProductCard({ entry, number }: { entry: CatalogEntry & { image: ProductImage }; number: string }) {
  return (
    <Link
      href={`/products/${entry.slug}`}
      className="group row-span-3 grid grid-cols-1 grid-rows-subgrid gap-0 overflow-hidden rounded-[24px] bg-card shadow-[0_1px_0_var(--line)] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_1px_0_var(--line),0_30px_60px_-36px_var(--shadow)]"
    >
      <span className="relative block aspect-[4/3] bg-[radial-gradient(120%_100%_at_50%_0%,#ffffff_0%,#eef2f2_70%)] dark:bg-[radial-gradient(120%_100%_at_50%_0%,#f4f7f7_0%,#d9e0e0_75%)]">
        {/* фото вне потока: высокий системный блок не растягивает подложку, она у всех карточек одна */}
        <Image
          src={withBasePath(entry.image.src)}
          alt={entry.image.alt}
          width={entry.image.width}
          height={entry.image.height}
          sizes="(max-width: 640px) 90vw, (max-width: 1280px) 45vw, 23vw"
          className="absolute inset-8 h-[calc(100%-4rem)] w-[calc(100%-4rem)] object-contain transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
        />
        <span className="absolute top-5 left-5 text-[0.85rem] font-semibold text-[#050708]/65 tabular-nums">{number}</span>
        <span className="absolute top-4 right-4 grid size-10 place-items-center rounded-full border border-[#050708]/15 text-[#050708]/70 transition-[background-color,color,border-color,transform] duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-[#050708]">
          <ArrowIcon />
        </span>
      </span>
      {/* заголовок и описание — свои строки общей сетки: описания в ряду начинаются на одной высоте */}
      <h3 className="px-7 pt-7 text-[1.55rem] leading-[1.1] font-semibold tracking-[-0.03em] sm:px-8 sm:pt-8">{entry.title}</h3>
      <p className="px-7 pt-3 pb-7 leading-snug text-fg/70 sm:px-8 sm:pb-8">{entry.lead}</p>
    </Link>
  );
}

/**
 * Карточка программы: без картинки, поэтому текст идёт сразу от верха, а не прижат к низу.
 * Вместо категории (она в заголовке группы) — направление: по нему ищут глазами.
 */
function SoftwareCard({ entry, number }: { entry: CatalogEntry; number: string }) {
  return (
    <Link
      href={`/products/${entry.slug}`}
      className="group flex gap-5 rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line)] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_1px_0_var(--line),0_30px_60px_-36px_var(--shadow)] sm:p-8"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex gap-3 text-[0.92rem] font-medium">
          <span className="font-semibold text-fg/60 tabular-nums">{number}</span>
          <span className="text-accent-ink dark:text-accent">{entry.direction}</span>
        </span>
        <h3 className="mt-3 text-[1.55rem] leading-[1.1] font-semibold tracking-[-0.03em]">{entry.title}</h3>
        <p className="mt-3 leading-snug text-fg/70">{entry.lead}</p>
      </span>
      <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-fg/60 transition-[background-color,color,border-color,transform] duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-[#050708]">
        <ArrowIcon />
      </span>
    </Link>
  );
}

const ALL = "Все";

/** Заголовки групп; категория, которой здесь нет, выводится как есть. */
const groupTitles: Record<string, string> = { Оборудование: "Оборудование", "Программный продукт": "Программные продукты" };

/**
 * The category filter over a catalogue the server has already rendered in full.
 * Each category is a group of its own: cards with a photo never share a row
 * with cards of text, so no card is stretched to the height of a picture.
 */
export function ProductsCatalog({ entries }: { entries: CatalogEntry[] }) {
  const [filter, setFilter] = useState(ALL);
  const groups = useMemo(() => {
    const numbered = entries.map((entry, index) => ({ entry, number: String(index + 1).padStart(2, "0") }));
    return [...new Set(entries.map((entry) => entry.category))].map((category) => {
      const items = numbered.filter((item) => item.entry.category === category);
      return { category, title: groupTitles[category] ?? category, items, photos: items.filter((item) => item.entry.image), texts: items.filter((item) => !item.entry.image) };
    });
  }, [entries]);
  const shown = filter === ALL ? groups : groups.filter((group) => group.category === filter);
  const options = [{ key: ALL, label: ALL, count: entries.length }, ...groups.map((group) => ({ key: group.category, label: group.title, count: group.items.length }))];
  return (
    <>
      <div role="group" aria-label="Категории каталога" className="mb-10 flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={filter === option.key}
            onClick={() => setFilter(option.key)}
            className="min-h-11 cursor-pointer rounded-full border border-line px-4 py-2 text-[0.95rem] text-fg/80 transition-colors hover:border-fg/30 hover:text-fg aria-pressed:border-fg aria-pressed:bg-fg aria-pressed:text-bg"
          >
            {option.label} <span className="tabular-nums opacity-70">{option.count}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-14 lg:gap-20">
        {shown.map((group) => (
          <section key={group.category} aria-label={group.title}>
            <h2 className="mb-6 text-[clamp(1.7rem,3vw,2.6rem)] leading-[1.02] font-semibold tracking-[-0.04em]">{group.title}</h2>
            <div className="grid grid-cols-1 gap-4">
              {group.photos.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {group.photos.map(({ entry, number }) => entry.image && <ProductCard key={entry.slug} entry={{ ...entry, image: entry.image }} number={number} />)}
                </div>
              )}
              {group.texts.length > 0 && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {group.texts.map(({ entry, number }) => (
                    <SoftwareCard key={entry.slug} entry={entry} number={number} />
                  ))}
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
