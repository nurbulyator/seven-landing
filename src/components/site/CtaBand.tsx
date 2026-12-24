"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Lines, useHomeContent } from "@/components/home/HomeContent";
import { requestHrefFrom } from "@/components/site/nav";
import { useSiteContacts } from "@/site/components/site-contacts";
import { phoneHref } from "@/site/lib/site-contacts";

/**
 * «Рабочая встреча» внизу внутренних страниц — тот же блок, что на главной, короче:
 * заголовок, текст, кнопка на страницу запроса (со страницы продукта — с этим продуктом) и номер фирменным бирюзовым. Тексты — из CMS.
 */
export function CtaBand() {
  const { cta } = useHomeContent();
  const { phone } = useSiteContacts();
  const pathname = usePathname();
  return (
    <section aria-labelledby="cta-title" className="bg-bg-2 px-5 pt-20 pb-16 text-center sm:px-8 lg:pt-28 lg:pb-24">
      <p className="text-[0.95rem] font-semibold text-accent-ink dark:text-accent">{cta.eyebrow}</p>
      <h2 id="cta-title" className="mx-auto mt-5 max-w-[16ch] text-[clamp(2.4rem,6vw,5.6rem)] leading-[0.95] font-semibold tracking-[-0.05em]">
        <Lines text={cta.title[0]} />
        <br />
        <span className="text-fg/45">
          <Lines text={cta.title[1]} />
        </span>
      </h2>
      <p className="mx-auto mt-6 max-w-[34rem] text-[1.15rem] leading-snug text-fg/70 sm:text-[1.3rem]">{cta.text}</p>
      <div className="mt-10 flex flex-col items-center gap-6">
        <Link
          href={requestHrefFrom(pathname)}
          className="inline-flex items-center gap-2.5 rounded-full bg-fg px-6 py-3.5 text-[1.05rem] font-medium text-bg transition-[opacity,transform] duration-300 hover:-translate-y-0.5 hover:opacity-90"
        >
          {cta.action}
          <span aria-hidden className="size-1.5 rounded-full bg-accent" />
        </Link>
        <a href={phoneHref(phone)} className="text-brand text-[clamp(1.8rem,4vw,3.2rem)] leading-none font-bold tracking-[-0.035em]">
          {phone}
        </a>
      </div>
    </section>
  );
}
