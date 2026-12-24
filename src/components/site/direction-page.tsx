import Image from "next/image";

import { ButtonLink, CardGrid, LinkCard, ListCard, PageShell, ProseCard, proseClass, Section, Split, TextCard } from "@/components/site/page-kit";
import { EntryText, entryParagraphs } from "@/site/components/entry-text";
import type { DirectionPageContent } from "@/site/content/home";
import { withBasePath } from "@/site/site-origin";

export type RelatedProduct = { slug: string; category: string; title: string; lead: string };

/**
 * The page of a direction. The site hands it the published texts and the CMS
 * preview a draft — one markup for both, so the preview is the page.
 */
export function DirectionView({ number, content, photo, tags = [], body, related = [] }: {
  /** «04» of a built-in direction; one written in the CMS has none. */
  number?: string;
  content: DirectionPageContent;
  photo?: { src: string; alt: string };
  tags?: readonly string[];
  /** The main text of a direction written in the CMS. */
  body?: string | null;
  related?: readonly RelatedProduct[];
}) {
  const more = content.more.text.trim();
  return (
    <PageShell eyebrow={number ? `${number} · Направление` : "Направление"} title={content.title} lead={content.lead} back={{ href: "/directions", label: "Все направления" }}>
      {photo && (
        <Section>
          <div className="relative aspect-[21/9] overflow-hidden rounded-[24px] bg-[#050708] max-sm:aspect-[4/3]">
            <Image src={withBasePath(photo.src)} alt={photo.alt} fill sizes="(max-width: 1440px) 100vw, 1440px" className="object-cover" preload />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050708]/50 to-transparent" />
            {tags.length > 0 && (
              <div className="absolute inset-x-6 bottom-6 flex flex-wrap gap-2 sm:inset-x-8 sm:bottom-8">
                {tags.map((tag) => (
                  <span key={tag} className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[0.85rem] text-white/90 backdrop-blur-md">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Section>
      )}
      <Section>
        <Split>
          <ListCard eyebrow="Что входит" items={content.scope.filter((item) => item.trim())} />
          <TextCard eyebrow="Результат" title={content.resultTitle} action={<ButtonLink href="/request">Обсудить задачу</ButtonLink>}>
            <p>{content.result}</p>
          </TextCard>
        </Split>
      </Section>
      {more && (
        <Section eyebrow={content.more.title}>
          <Split>
            <ProseCard>
              <EntryText body={JSON.stringify({ content: more })} className={proseClass} />
            </ProseCard>
          </Split>
        </Section>
      )}
      {entryParagraphs(body).length > 0 && (
        <Section>
          <Split>
            <ProseCard>
              <EntryText body={body} className={proseClass} />
            </ProseCard>
          </Split>
        </Section>
      )}
      {related.length > 0 && (
        <Section eyebrow="Продукты и услуги направления" title={<>Конкретные <em>продукты и сервисы.</em></>}>
          <CardGrid>
            {related.map((entry, i) => (
              <LinkCard key={entry.slug} href={`/products/${entry.slug}`} number={String(i + 1).padStart(2, "0")} kicker={entry.category} title={entry.title} text={entry.lead} as="h3" />
            ))}
          </CardGrid>
        </Section>
      )}
    </PageShell>
  );
}
