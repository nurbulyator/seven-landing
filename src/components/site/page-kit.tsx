import Link from "next/link";
import type { ReactNode } from "react";

import { SEVEN_PATH } from "@/components/Logo";
import { CtaBand } from "@/components/site/CtaBand";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

/**
 * Блоки внутренних страниц в языке главной: полотна с большим скруглением на сером фоне,
 * крупные заголовки с плотным трекингом, бирюзовые надзаголовки, кнопки-«таблетки».
 * Серверные компоненты: страницы читают CMS на сервере и отдают готовый HTML.
 * Вторая часть заголовка в <em> — приглушённым цветом, как на главной.
 */

export const container = "mx-auto w-full max-w-[90rem] px-5 sm:px-8";

export function ArrowIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  );
}

const headingEm = "[&_em]:text-fg/45 [&_em]:not-italic";

/** Главная кнопка: тёмная «таблетка» с бирюзовой точкой, в тёмной теме — светлая. */
export const buttonClass =
  "inline-flex w-fit items-center gap-2.5 rounded-full bg-fg px-5 py-3 text-[0.98rem] font-medium text-bg transition-[opacity,transform] duration-300 hover:-translate-y-0.5 hover:opacity-90";

export function ButtonLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass}>
      {children}
      <ArrowIcon />
    </Link>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[0.95rem] font-semibold text-accent-ink dark:text-accent ${className}`}>{children}</p>;
}

/** Каркас внутренней страницы: шапка, первый экран-полотно, содержимое, «Рабочая встреча» и подвал. */
export function PageShell({
  eyebrow,
  title,
  lead,
  back,
  cta = true,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  back?: { href: string; label: string };
  /** Блок «Рабочая встреча» перед подвалом; на странице запроса он не нужен. */
  cta?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main id="top">
        <section className="px-2.5 pt-[4.25rem] sm:px-4">
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-[radial-gradient(120%_90%_at_70%_30%,#ffffff_0%,#edf1f1_65%)] dark:bg-[radial-gradient(120%_90%_at_70%_30%,#13201f_0%,#070c0e_60%)]">
            {/* знак «7» контуром справа и бирюзовое свечение — фирменная деталь первого экрана */}
            <svg
              viewBox="0 0 203.3 285.92"
              aria-hidden
              className="pointer-events-none absolute top-[12%] right-[-6%] -z-10 h-[125%] w-auto text-accent opacity-[0.12] sm:right-[2%] dark:opacity-[0.16]"
            >
              <path d={SEVEN_PATH} fill="none" stroke="currentColor" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
            </svg>
            <div aria-hidden className="pointer-events-none absolute -top-1/3 right-0 -z-10 size-[44rem] rounded-full bg-accent/15 blur-[120px] dark:bg-accent/12" />
            <div className="flex min-h-[min(34rem,72svh)] flex-col justify-end p-6 pt-20 sm:p-10 sm:pt-24 lg:p-14 lg:pt-28">
              {back && (
                <Link
                  href={back.href}
                  className="mb-8 inline-flex w-fit items-center gap-2 rounded-full bg-(--glass) px-4 py-2 text-[0.88rem] text-fg/75 backdrop-blur-md transition-colors hover:text-fg"
                >
                  <svg viewBox="0 0 16 16" aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 8H3m4-4L3 8l4 4" />
                  </svg>
                  {back.label}
                </Link>
              )}
              <Eyebrow>{eyebrow}</Eyebrow>
              <h1 className={`mt-4 max-w-[18ch] text-[clamp(2.3rem,6.2vw,6rem)] leading-[0.97] font-semibold tracking-[-0.045em] text-balance ${headingEm}`}>
                {title}
              </h1>
              {lead && <p className="mt-6 max-w-[40rem] text-[1.08rem] leading-snug text-fg/75 sm:text-[1.25rem]">{lead}</p>}
            </div>
          </div>
        </section>
        <div className="pt-4 pb-24 lg:pb-32">{children}</div>
        {cta && <CtaBand />}
      </main>
      <SiteFooter />
    </>
  );
}

/** Ряд содержимого страницы: заголовок секции (необязательный) и её тело. */
export function Section({ eyebrow, title, lead, children, className = "" }: { eyebrow?: string; title?: ReactNode; lead?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`${container} mt-4 ${className}`}>
      {(eyebrow || title) && (
        <div className="mt-16 mb-10 grid gap-6 lg:mt-24 lg:mb-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            {title && <h2 className={`mt-4 text-[clamp(2.1rem,4.6vw,4.4rem)] leading-[0.98] font-semibold tracking-[-0.045em] ${headingEm}`}>{title}</h2>}
          </div>
          {lead && <p className="max-w-[34rem] text-[1.1rem] leading-relaxed text-fg/70 lg:col-span-4 lg:col-start-9">{lead}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

const cardClass = "rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line),0_20px_50px_-36px_var(--shadow)] sm:p-10";

/** Две колонки: слева список (что входит), справа — мысль и действие. */
export function Split({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 lg:grid-cols-12">{children}</div>;
}

export function ListCard({ eyebrow, items, children }: { eyebrow: string; items?: readonly ReactNode[]; children?: ReactNode }) {
  return (
    <div className={`${cardClass} lg:col-span-5`}>
      <Eyebrow>{eyebrow}</Eyebrow>
      {items && <CheckList items={items} />}
      {children}
    </div>
  );
}

export function TextCard({ eyebrow, title, children, action }: { eyebrow: string; title?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={`${cardClass} flex flex-col lg:col-span-7`}>
      <Eyebrow>{eyebrow}</Eyebrow>
      {title && <h2 className={`mt-5 text-[clamp(1.9rem,3.4vw,3.2rem)] leading-[1.02] font-semibold tracking-[-0.04em] ${headingEm}`}>{title}</h2>}
      {children && <div className="mt-5 grid max-w-[40rem] gap-4 text-[1.08rem] leading-relaxed text-fg/75">{children}</div>}
      {action && <div className="mt-auto pt-9">{action}</div>}
    </div>
  );
}

export function CheckList({ items }: { items: readonly ReactNode[] }) {
  return (
    <ul className="mt-6 border-t border-line">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3 border-b border-line py-4 text-[1.05rem] leading-snug">
          <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent/12 text-accent-ink dark:text-accent">
            <ArrowIcon className="size-3.5" />
          </span>
          <span className="min-w-0 [&_a]:transition-colors [&_a:hover]:text-accent-ink">{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Сетка карточек-ссылок: три в ряд на компьютере, одна на телефоне. */
export function CardGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

export function LinkCard({ href, number, kicker, title, text, as: Heading = "h2" }: { href: string; number: string; kicker: string; title: string; text?: string; as?: "h2" | "h3" }) {
  return (
    <Link
      href={href}
      className="group relative flex min-h-[17rem] flex-col rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line)] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_1px_0_var(--line),0_30px_60px_-36px_var(--shadow)] sm:p-8"
    >
      <span className="flex items-center justify-between">
        <span className="text-[0.85rem] font-semibold text-fg/40 tabular-nums">{number}</span>
        <span className="grid size-10 place-items-center rounded-full border border-line text-fg/60 transition-[background-color,color,border-color,transform] duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-[#050708]">
          <ArrowIcon />
        </span>
      </span>
      <span className="mt-auto pt-10 text-[0.88rem] font-medium text-accent-ink dark:text-accent">{kicker}</span>
      <Heading className="mt-2 text-[1.55rem] leading-[1.1] font-semibold tracking-[-0.03em]">{title}</Heading>
      {text && <p className="mt-3 leading-snug text-fg/65">{text}</p>}
    </Link>
  );
}

/** Карточка с фото сверху — для направлений. */
export function PhotoCard({ href, number, kicker, title, text, image }: { href: string; number: string; kicker: string; title: string; text: string; image: ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-[24px] bg-card shadow-[0_1px_0_var(--line)] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_1px_0_var(--line),0_30px_60px_-36px_var(--shadow)]"
    >
      <span className="relative block aspect-[4/3] overflow-hidden bg-[#050708]">
        <span className="absolute inset-0 transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]">{image}</span>
        <span className="absolute inset-0 bg-gradient-to-t from-[#050708]/55 to-transparent" />
        <span className="absolute top-5 left-5 text-[0.9rem] font-semibold text-white/85 tabular-nums">{number}</span>
        <span className="absolute top-4 right-4 grid size-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-md transition-[background-color,color,transform] duration-500 group-hover:rotate-45 group-hover:bg-white group-hover:text-[#050708]">
          <ArrowIcon />
        </span>
      </span>
      <span className="flex flex-1 flex-col p-7 sm:p-8">
        <span className="text-[0.88rem] font-medium text-accent-ink dark:text-accent">{kicker}</span>
        <h2 className="mt-2 text-[1.55rem] leading-[1.1] font-semibold tracking-[-0.03em]">{title}</h2>
        <p className="mt-3 leading-snug text-fg/65">{text}</p>
      </span>
    </Link>
  );
}

/** Основной текст материала из CMS абзацами — читаемой колонкой. */
export const proseClass = "grid max-w-[46rem] gap-5 text-[1.12rem] leading-relaxed text-fg/80 [&_p]:m-0";

export function ProseCard({ children }: { children: ReactNode }) {
  return <div className={`${cardClass} lg:col-span-7`}>{children}</div>;
}
