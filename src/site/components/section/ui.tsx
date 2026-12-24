import Image from "next/image";
import type { ReactNode } from "react";

import { SEVEN_PATH } from "@/components/Logo";
import type { VisualContent } from "../../site-content";
import { withBasePath } from "../../site-origin";

/**
 * The building blocks of the country sites, in the language of the Kazakhstan
 * site: canvases with a large radius on the grey page, tight display headings,
 * teal eyebrows, pill buttons. Directions are logical (`ps-`, `start-`), so the
 * Arabic pages of /ae mirror without rules of their own.
 */

export const container = "mx-auto w-full max-w-[90rem] px-5 sm:px-8";

/** The second part of a heading, in `<em>`, is set in the muted ink, as on the Kazakhstan site. */
export const headingEm = "[&_em]:text-fg/45 [&_em]:not-italic";

export const card = "rounded-[24px] bg-card shadow-[0_1px_0_var(--line),0_20px_50px_-36px_var(--shadow)]";

/** The main button: a dark pill with a teal dot, light in the dark theme. */
export const buttonClass =
  "inline-flex w-fit cursor-pointer items-center gap-2.5 rounded-full bg-fg px-5 py-3 text-[0.98rem] font-medium text-bg transition-[opacity,transform] duration-300 hover:-translate-y-0.5 hover:opacity-90 disabled:cursor-wait disabled:opacity-60";

export const textLinkClass =
  "inline-flex w-fit items-center gap-2 text-[0.98rem] font-medium text-fg/80 underline-offset-4 transition-colors hover:text-accent-ink hover:underline dark:hover:text-accent";

export function Dot() {
  return <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />;
}

/** The diagonal arrow; mirrored on right-to-left pages. */
export function ArrowIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`${className} rtl:-scale-x-100`} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[0.95rem] font-semibold text-accent-ink dark:text-accent ${className}`}>{children}</p>;
}

/** The outline of the «7» and a teal glow — the mark of every opening canvas. */
export function SevenBackdrop() {
  return (
    <>
      <svg
        viewBox="0 0 203.3 285.92"
        aria-hidden
        className="pointer-events-none absolute top-[12%] -end-[6%] -z-10 h-[125%] w-auto text-accent opacity-[0.12] sm:end-[2%] dark:opacity-[0.16] rtl:-scale-x-100"
      >
        <path d={SEVEN_PATH} fill="none" stroke="currentColor" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
      </svg>
      <div aria-hidden className="pointer-events-none absolute -top-1/3 end-0 -z-10 size-[44rem] rounded-full bg-accent/15 blur-[120px] dark:bg-accent/12" />
    </>
  );
}

export const canvasClass =
  "relative isolate overflow-hidden rounded-[2rem] bg-(image:--canvas)";

/**
 * A photograph of the shared library, or the one the editor put in its place.
 * The library's drawn illustrations are not used here: the photographs carry
 * the cards, as on the Kazakhstan site.
 */
export function Photo({ visual, src, alt, sizes, priority = false, className = "object-cover" }: {
  visual?: Pick<VisualContent, "src" | "alt">;
  src?: string;
  alt?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const file = src ?? visual?.src;
  if (!file) return null;
  return <Image src={withBasePath(file)} alt={alt ?? visual?.alt ?? ""} fill sizes={sizes} preload={priority} className={className} />;
}

/** A section of a page: an optional heading row, then its body. */
export function Section({ id, eyebrow, title, lead, children, className = "" }: {
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  lead?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`${container} scroll-mt-24 ${className}`}>
      {(eyebrow || title) && (
        <div className="mt-20 mb-10 grid gap-6 lg:mt-28 lg:mb-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            {title && <h2 className={`mt-4 text-[clamp(2.1rem,4.6vw,4.4rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance ${headingEm}`}>{title}</h2>}
          </div>
          {lead && <p className="max-w-[34rem] text-[1.1rem] leading-relaxed text-fg/70 lg:col-span-4 lg:col-start-9">{lead}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Two columns: a list on one side, the argument on the other. */
export function Split({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`${container} mt-4 grid gap-4 lg:grid-cols-12 ${className}`}>{children}</div>;
}

export function ListCard({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  return (
    <div className={`${card} p-7 sm:p-10 lg:col-span-5`}>
      <Eyebrow>{eyebrow}</Eyebrow>
      {children}
    </div>
  );
}

export function TextCard({ eyebrow, title, children }: { eyebrow?: string; title?: ReactNode; children?: ReactNode }) {
  return (
    <div className={`${card} flex flex-col p-7 sm:p-10 lg:col-span-7`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      {title && <h2 className={`mt-5 text-[clamp(1.9rem,3.4vw,3.2rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance ${headingEm}`}>{title}</h2>}
      {children && <div className="mt-5 grid max-w-[40rem] gap-4 text-[1.08rem] leading-relaxed text-fg/75 [&_p]:m-0">{children}</div>}
    </div>
  );
}

/** Blank lines are dropped: a catalogue entry created in the CMS starts as empty fields. */
export function CheckList({ items }: { items: readonly ReactNode[] }) {
  const written = items.filter((item) => typeof item !== "string" || item.trim());
  return (
    <ul className="mt-6 border-t border-line">
      {written.map((item, i) => (
        <li key={i} className="flex items-start gap-3 border-b border-line py-4 text-[1.05rem] leading-snug">
          <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent/12 text-accent-ink dark:text-accent">
            <ArrowIcon className="size-3.5" />
          </span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** A row of small cards: a label, a title and a paragraph each. */
export function NoteGrid({ items }: { items: readonly { label: string; title: string; text: string; footer?: ReactNode }[] }) {
  return (
    <div className={`${container} mt-4 grid gap-4 md:grid-cols-3`}>
      {items.map((item) => (
        <article key={item.title} className={`${card} flex flex-col p-7 sm:p-8`}>
          <p className="text-[0.85rem] font-medium text-accent-ink dark:text-accent">{item.label}</p>
          <h2 className="mt-3 text-[1.45rem] leading-[1.12] font-semibold tracking-[-0.03em]">{item.title}</h2>
          <p className="mt-3 leading-snug text-fg/65">{item.text}</p>
          {item.footer && <div className="mt-auto pt-6">{item.footer}</div>}
        </article>
      ))}
    </div>
  );
}
