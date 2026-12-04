import Image from "next/image";
import type { ReactNode } from "react";

import { ArrowIcon, CheckList, Eyebrow, Section, container } from "@/components/site/page-kit";
import type { ProductBlock, ProductContact, ProductDoc, ProductImage, ProductPage } from "@/site/product-pages";
import { withBasePath } from "@/site/site-origin";

/**
 * Содержимое страницы продукта: линейки оборудования, характеристики, функции по модулям,
 * снимки экранов, документы. Серверный компонент — весь текст и ссылки в HTML.
 */

const card = "rounded-[24px] bg-card shadow-[0_1px_0_var(--line),0_20px_50px_-36px_var(--shadow)]";

/**
 * Светлая подложка под фото оборудования и логотипы: у снимков белый или прозрачный фон
 * и тёмные корпуса, поэтому подложка светлая и в тёмной теме.
 */
const plateBg = "bg-[radial-gradient(120%_100%_at_50%_0%,#ffffff_0%,#eef2f2_70%)] dark:bg-[radial-gradient(120%_100%_at_50%_0%,#f4f7f7_0%,#d9e0e0_75%)]";
const plate = `relative overflow-hidden rounded-[24px] ${plateBg}`;

/** Пустые строки — пункты, которые редактор очистил в CMS: на странице их нет. */
function filled(items: readonly string[] | undefined): string[] {
  return (items ?? []).filter((item) => item.trim());
}

function Picture({ image, sizes, className = "", preload = false }: { image: ProductImage; sizes: string; className?: string; preload?: boolean }) {
  return <Image src={withBasePath(image.src)} alt={image.alt} width={image.width} height={image.height} sizes={sizes} className={className} preload={preload} />;
}

function PdfIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M12 12v6m-3-3 3 3 3-3" />
    </svg>
  );
}

export function DocLinks({ docs }: { docs: readonly ProductDoc[] }) {
  return (
    <ul className="grid gap-2">
      {docs.map((doc) => (
        <li key={doc.href}>
          <a
            href={withBasePath(doc.href)}
            target="_blank"
            rel="noopener"
            className="group flex items-center gap-4 rounded-[18px] border border-line px-4 py-3.5 transition-colors hover:border-accent"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/12 text-accent-ink dark:text-accent">
              <PdfIcon />
            </span>
            <span className="min-w-0">
              <span className="block leading-snug font-medium">{doc.label}</span>
              <span className="mt-0.5 block text-[0.88rem] text-fg/55">{doc.meta}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function ContactLines({ items }: { items: readonly ProductContact[] }) {
  return (
    <dl className="grid gap-3">
      {items.map((item, index) => (
        <div key={index} className="flex flex-wrap items-baseline gap-x-3">
          <dt className="text-[0.9rem] text-fg/55">{item.label}</dt>
          <dd>
            <a
              href={withBasePath(item.href)}
              {...(item.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}
              className="text-[1.15rem] font-semibold text-accent-ink transition-opacity hover:opacity-80 dark:text-accent"
            >
              {item.text}
            </a>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Первый экран продукта: фото или логотип на светлой подложке и ключевые возможности рядом. */
export function ProductCover({ page, points }: { page: ProductPage; points: readonly string[] }) {
  const cover = page.cover;
  if (!cover) return null;
  const logo = cover.kind === "logo";
  return (
    <Section>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className={`${plate} flex min-h-[18rem] items-center justify-center p-8 sm:p-12 lg:col-span-7 lg:min-h-[28rem]`}>
          <Picture
            image={cover}
            sizes="(max-width: 1024px) 90vw, 50vw"
            preload
            className={logo ? "h-auto w-full max-w-[26rem] object-contain" : "h-auto max-h-[26rem] w-full object-contain"}
          />
        </div>
        <div className={`${card} flex flex-col p-7 sm:p-10 lg:col-span-5`}>
          <Eyebrow>Ключевые возможности</Eyebrow>
          <CheckList items={filled(points)} />
          {page.docs && page.docs.length > 0 && (
            <div className="mt-auto pt-8">
              <DocLinks docs={page.docs} />
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

function Header({ eyebrow, title, lead, children }: { eyebrow?: string; title?: string; lead?: string; children: ReactNode }) {
  return (
    <Section eyebrow={eyebrow} title={title} lead={lead}>
      {children}
    </Section>
  );
}

function Paragraphs({ items }: { items: readonly string[] }) {
  return (
    <div className="grid max-w-[46rem] gap-4 text-[1.08rem] leading-relaxed text-fg/78">
      {filled(items).map((text, index) => (
        <p key={index}>{text}</p>
      ))}
    </div>
  );
}

function Block({ block }: { block: ProductBlock }) {
  switch (block.type) {
    case "text":
      return (
        <Header eyebrow={block.eyebrow} title={block.title}>
          {block.image ? (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className={`${plate} flex items-center justify-center p-8 lg:col-span-5`}>
                <Picture image={block.image} sizes="(max-width: 1024px) 90vw, 40vw" className="h-auto max-h-[22rem] w-full object-contain" />
              </div>
              <div className={`${card} p-7 sm:p-10 lg:col-span-7`}>
                <Paragraphs items={block.paragraphs} />
              </div>
            </div>
          ) : (
            <div className={`${card} p-7 sm:p-10`}>
              <Paragraphs items={block.paragraphs} />
            </div>
          )}
        </Header>
      );

    case "list":
      return (
        <Header eyebrow={block.eyebrow} title={block.title} lead={block.lead}>
          <div className={`${card} p-7 sm:p-10`}>
            <div className={filled(block.points).length > 6 ? "lg:columns-2 lg:gap-10 [&_ul]:mt-0 [&_li]:break-inside-avoid" : "[&_ul]:mt-0"}>
              <CheckList items={filled(block.points)} />
            </div>
          </div>
        </Header>
      );

    case "groups":
      return (
        <Header eyebrow={block.eyebrow} title={block.title} lead={block.lead}>
          <div className={`grid gap-4 md:grid-cols-2 ${block.lists.length % 3 === 0 ? "xl:grid-cols-3" : ""}`}>
            {block.lists.map((group, index) => (
              <article key={index} className={`${card} p-7 sm:p-9`}>
                {group.title && <h3 className="mb-3 text-[1.45rem] leading-[1.12] font-semibold tracking-[-0.03em]">{group.title}</h3>}
                {group.lead && <p className="leading-snug text-fg/62">{group.lead}</p>}
                <CheckList items={filled(group.points)} />
              </article>
            ))}
          </div>
        </Header>
      );

    case "lines":
      return (
        <Header eyebrow={block.eyebrow} title={block.title} lead={block.lead}>
          <div className="grid gap-4">
            {block.models.map((item, index) => (
              <article key={index} className={`${card} grid overflow-hidden lg:grid-cols-12`}>
                <div className={`${plateBg} relative flex min-h-[16rem] items-center justify-center p-8 sm:p-10 lg:col-span-5 ${index % 2 ? "lg:order-last" : ""}`}>
                  <Picture image={item.image} sizes="(max-width: 1024px) 90vw, 36vw" className="h-auto max-h-[18rem] w-full object-contain" />
                </div>
                <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-12">
                  <span className="flex items-center gap-3 text-[0.88rem] font-medium text-accent-ink dark:text-accent">
                    <span className="text-fg/40 tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                    {item.kicker}
                  </span>
                  <h3 className="mt-3 text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.05] font-semibold tracking-[-0.035em]">{item.title}</h3>
                  <div className="mt-5">
                    <Paragraphs items={item.paragraphs} />
                  </div>
                  {item.points && <CheckList items={filled(item.points)} />}
                </div>
              </article>
            ))}
          </div>
        </Header>
      );

    case "specs":
      return (
        <Header eyebrow={block.eyebrow} title={block.title}>
          <div className={`${card} p-7 sm:p-10`}>
            <dl className="border-t border-line">
              {block.rows.map((row, index) => (
                <div key={index} className="grid gap-2 border-b border-line py-5 sm:grid-cols-[minmax(10rem,16rem)_1fr] sm:gap-8">
                  <dt className="font-semibold">{row.label}</dt>
                  <dd className="text-fg/78">
                    {row.values && (
                      <ul className="grid gap-1.5">
                        {filled(row.values).map((value, index) => (
                          <li key={index}>{value}</li>
                        ))}
                      </ul>
                    )}
                    {row.parts && (
                      <div className="grid gap-6 md:grid-cols-2">
                        {row.parts.map((group, index) => (
                          <div key={index}>
                            {group.title && <p className="mb-2 text-[0.9rem] font-medium text-fg/55">{group.title}</p>}
                            <ul className="grid gap-1.5">
                              {filled(group.values).map((value, index) => (
                                <li key={index}>{value}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Header>
      );

    case "gallery":
      return (
        <Header eyebrow={block.eyebrow} title={block.title}>
          <div className={`grid gap-4 ${block.images.length > 1 ? "md:grid-cols-2" : ""}`}>
            {block.images.map((image, index) => (
              <a
                key={index}
                href={withBasePath(image.src)}
                target="_blank"
                rel="noopener"
                className={`${plate} group flex items-center justify-center p-3 sm:p-4`}
                aria-label={`${image.alt} — открыть в полном размере`}
              >
                <Picture image={image} sizes="(max-width: 768px) 92vw, 45vw" className="h-auto w-full rounded-[14px] object-contain shadow-[0_10px_30px_-20px_rgba(0,0,0,0.45)]" />
                <span className="absolute top-5 right-5 grid size-9 place-items-center rounded-full bg-white/85 text-[#050708] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <ArrowIcon />
                </span>
              </a>
            ))}
          </div>
        </Header>
      );

    case "facts":
      return (
        <Header eyebrow={block.eyebrow} title={block.title}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {block.facts.map((item, index) => (
              <article key={index} className="rounded-[24px] bg-bg-2 p-7 sm:p-9">
                <span className="text-brand text-[2.2rem] leading-none font-bold tracking-[-0.04em] tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-6 text-[1.4rem] leading-[1.1] font-semibold tracking-[-0.03em]">{item.title}</h3>
                <p className="mt-3 leading-relaxed text-fg/70">{item.text}</p>
              </article>
            ))}
          </div>
        </Header>
      );
  }
}

/** Разделы описания. `data-cms-block` — по нему предпросмотр в CMS находит раздел, который открыл редактор. */
export function ProductBlocks({ blocks }: { blocks: readonly ProductBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => (
        <div key={index} data-cms-block={`blocks.${index}`}>
          <Block block={block} />
        </div>
      ))}
    </>
  );
}

/** Строка о правах и официальном поставщике. */
export function ProductNote({ text }: { text: string }) {
  return <p className={`${container} mt-10 max-w-[90rem] text-[0.92rem] leading-relaxed text-fg/50`}>{text}</p>;
}
