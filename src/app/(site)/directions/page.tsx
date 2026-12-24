import Image from "next/image";

import { CardGrid, LinkCard, PageShell, PhotoCard, Section } from "@/components/site/page-kit";
import { entryImage } from "@/site/cms-body";
import { publishedEntries } from "@/site/cms-content";
import { getLiveHomeContent } from "@/site/content/live";
import { directionPhoto } from "@/site/direction-photos";
import { pageMetadata } from "@/site/lib/page-metadata";
import { solutions } from "@/site/site-content";
import { withBasePath } from "@/site/site-origin";

export const metadata = pageMetadata({
  path: "/directions",
  title: "Направления",
  description: "Направления Seven Hills: автоматизация и 1С, цифровые продукты и AI, информационная безопасность, инфраструктура и поставки технологий.",
});

/** A card a third of the row wide on a desktop, the full width on a phone. */
const CARD_SIZES = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

/**
 * Rendered on the server, CMS directions included: they are in the HTML and
 * link to their pages for crawlers too.
 */
export default async function Directions() {
  const [cmsEntries, home] = await Promise.all([publishedEntries("direction"), getLiveHomeContent()]);
  return (
    <PageShell eyebrow="Направления" title={<>Цифровой контур <em>от задачи до эксплуатации.</em></>} lead="Автоматизация, цифровые продукты, AI, безопасность, инфраструктура и поставки.">
      <Section>
        <CardGrid>
          {solutions.map((entry, index) => {
            const photo = directionPhoto(entry.slug, index, home.pictures) ?? entry.visual.src;
            return (
              <PhotoCard
                key={entry.id}
                href={`/directions/${entry.slug}`}
                number={entry.id}
                kicker="Направление"
                title={home.pages[entry.slug].title}
                text={home.pages[entry.slug].lead}
                image={<Image src={withBasePath(photo)} alt="" fill sizes={CARD_SIZES} className="object-cover" preload={index === 0} />}
              />
            );
          })}
          {cmsEntries.map((entry, index) => {
            const number = String(solutions.length + index + 1).padStart(2, "0");
            const image = entryImage(entry.body);
            return image ? (
              <PhotoCard
                key={entry.slug}
                href={`/directions/${entry.slug}`}
                number={number}
                kicker="Направление"
                title={entry.title}
                text={entry.summary}
                image={<Image src={withBasePath(image)} alt="" fill sizes={CARD_SIZES} className="object-cover" />}
              />
            ) : (
              <LinkCard key={entry.slug} href={`/directions/${entry.slug}`} number={number} kicker="Новое направление" title={entry.title} text={entry.summary} />
            );
          })}
        </CardGrid>
      </Section>
    </PageShell>
  );
}
