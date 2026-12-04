"use client";

import type { ReactNode } from "react";

import { useHomeContent } from "@/components/home/HomeContent";

/** Названия вендоров для бегущей строки, если вместо неё не передана лента логотипов. */
const vendorNames = ["Cisco", "HPE", "Dell EMC", "VMware", "NetApp", "Hex-Rays"];

type Props = {
  /** Чем заменить бегущую строку с названиями вендоров (в /v6 — лента логотипов PartnersLoop). */
  vendors?: ReactNode;
  /** Подзаголовок справа от заголовка (тексты CMS: trust.lead). */
  lead?: boolean;
  /** /v8: лента проходит волной за карточками — у ряда якорь data-ribbon="facts-cards", карточки её закрывают. */
  ribbonCards?: boolean;
  /** /v8: атмосфера пустот позади заголовка и карточек; с ней блок и его содержимое — relative. */
  backdrop?: ReactNode;
};

/** Почему нам доверяют: четыре крупных факта и бегущая строка вендоров. */
export function FactsV3({ vendors: vendorsSlot, lead, ribbonCards, backdrop }: Props = {}) {
  const { trust } = useHomeContent();
  const vendors = [...vendorNames, ...vendorNames];
  return (
    <section id="trust" data-ribbon="facts" className={`overflow-hidden py-24 lg:py-32 ${backdrop ? "relative" : ""}`}>
      {backdrop}
      <div className={`mx-auto w-full max-w-[90rem] px-5 sm:px-8 ${backdrop ? "relative" : ""}`}>
        <div className={lead ? "grid gap-6 lg:grid-cols-12 lg:items-end" : undefined}>
          <h2 className={`text-[clamp(2.6rem,6.6vw,6.4rem)] leading-[0.95] font-semibold tracking-[-0.045em] ${lead ? "lg:col-span-7" : ""}`}>
            <span data-shift="-0.04" className="block will-change-transform">
              {trust.title}
            </span>
          </h2>
          {lead && (
            <div className="lg:col-span-4 lg:col-start-9 lg:pb-3">
              <p className="max-w-[34rem] text-[1.1rem] leading-relaxed text-fg/75 sm:text-[1.25rem]">{trust.lead}</p>
            </div>
          )}
        </div>
        <ul data-ribbon={ribbonCards ? "facts-cards" : undefined} className="mt-12 grid gap-4 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
          {trust.facts.map((f, i) => (
            <li key={i} data-occlude={ribbonCards || undefined} className="reveal flex min-h-[15rem] flex-col justify-between rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line)]">
              <p className="text-brand text-[clamp(3rem,5vw,4.4rem)] leading-none font-bold tracking-[-0.04em]">{f.value}</p>
              <p className="mt-6 text-[1.05rem] leading-snug text-fg/75">{f.text}</p>
            </li>
          ))}
        </ul>
      </div>
      {vendorsSlot ? (
        <div className={`mt-16 lg:mt-20 ${backdrop ? "relative" : ""}`}>{vendorsSlot}</div>
      ) : (
        <div className="mt-16 lg:mt-20" aria-label="Работаем с продуктами вендоров">
          <div className="marquee flex w-max gap-[0.5em] text-[clamp(2.8rem,8vw,7rem)] leading-none font-bold tracking-[-0.045em] text-fg/15">
            {vendors.map((vendor, i) => (
              <span key={`${vendor}-${i}`} aria-hidden={i >= vendorNames.length} className="flex gap-[0.5em]">
                {vendor}
                <span className="text-accent/60">·</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
