"use client";

import { useRef } from "react";

import { Lines, useHomeContent } from "@/components/home/HomeContent";
import SpecularButton from "@/components/reactbits/SpecularButton";
import { Arrow, RequestDialog } from "@/components/site/RequestDialog";
import { SiteFooter } from "@/components/site/SiteFooter";
import { useTheme } from "@/components/ThemeToggle";
import { EmailLink, useSiteContacts } from "@/site/components/site-contacts";
import { phoneHref } from "@/site/lib/site-contacts";

/**
 * Низ главной: блок «Рабочая встреча» по центру — заголовок, текст, кнопка «Направить запрос»,
 * ниже номер фирменным бирюзовым и почта (из настроек CMS); кнопка открывает окно с формой
 * запроса, заявка сохраняется в CMS (/api/requests). Ниже — подвал сайта.
 * Фон блока — серый (bg-2): из-за его верхнего края выглядывает глобус «Международного присутствия».
 */
export function ContactV7() {
  const { cta } = useHomeContent();
  const { phone } = useSiteContacts();
  const dark = useTheme() === "dark";
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <section id="contact" aria-labelledby="contact-title" className="bg-bg-2 px-5 pt-24 pb-20 text-center sm:px-8 lg:pt-36 lg:pb-28">
        <p className="text-[0.95rem] font-semibold text-accent-ink dark:text-accent">{cta.eyebrow}</p>
        <h2 id="contact-title" className="mx-auto mt-6 max-w-[16ch] text-[clamp(3rem,8.4vw,8.5rem)] leading-[0.95] font-semibold tracking-[-0.055em]">
          <Lines text={cta.title[0]} />
          <br />
          <span className="text-fg/45">
            <Lines text={cta.title[1]} />
          </span>
        </h2>
        <p className="mx-auto mt-7 max-w-[34rem] text-[1.2rem] leading-snug text-fg/70 sm:text-[1.4rem]">{cta.text}</p>
        <div className="mt-12 flex justify-center">
          <SpecularButton
            size="lg"
            radius={999}
            glow={0}
            tint={dark ? "#f3f5f5" : "#111618"}
            tintOpacity={1}
            textColor={dark ? "#050708" : "#fbfbfa"}
            lineColor={dark ? "#00bbc4" : "#ffffff"}
            baseColor={dark ? "#c9d3d4" : "#3a4446"}
            onClick={() => dialogRef.current?.showModal()}
            aria-haspopup="dialog"
          >
            {cta.action}
            <Arrow className="size-[1.05em]" />
          </SpecularButton>
        </div>
        <div className="mt-16 grid justify-items-center gap-2 lg:mt-20">
          <a href={phoneHref(phone)} className="text-brand text-[clamp(2.2rem,5.6vw,4.8rem)] leading-none font-bold tracking-[-0.035em]">
            {phone}
          </a>
          <EmailLink className="mt-2 text-[1.1rem] text-fg/65 transition-colors hover:text-accent-ink" />
        </div>
      </section>

      <SiteFooter />

      <RequestDialog dialogRef={dialogRef} source="home" />
    </>
  );
}
