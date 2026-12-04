import { ArrowIcon, buttonClass, container, Eyebrow, PageShell, Section, Split, TextCard } from "@/components/site/page-kit";
import { publishedListing } from "@/site/cms-content";
import { EmailLink } from "@/site/components/site-contacts";
import { pageMetadata } from "@/site/lib/page-metadata";

export const metadata = pageMetadata({
  path: "/careers",
  title: "Карьера",
  description: "Вакансии Seven Hills: архитекторы, разработчики, эксперты 1С, data‑специалисты, инженеры и сервисные команды. Отправьте резюме.",
});

/** Open positions, rendered on the server: the vacancies are in the HTML a crawler reads. */
export default async function Careers() {
  const careers = await publishedListing("career");
  return (
    <PageShell eyebrow="Карьера" title={<>Работа для тех, <em>кому важно делать точно.</em></>} lead="В Seven Hills работают архитекторы, разработчики, эксперты 1С, data‑специалисты, инженеры и сервисные команды.">
      <section className={`${container} mt-4`}>
        <Eyebrow className="mt-12 mb-6 lg:mt-16">Открытые позиции</Eyebrow>
        {careers.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {careers.map((career) => (
              <article key={career.slug} className="flex flex-col rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line)] sm:p-10">
                <span className="text-[0.88rem] font-medium text-accent-ink dark:text-accent">Вакансия</span>
                <h2 className="mt-3 text-[clamp(1.6rem,2.6vw,2.2rem)] leading-[1.08] font-semibold tracking-[-0.035em]">{career.title}</h2>
                {career.summary && <p className="mt-3 text-[1.05rem] leading-relaxed text-fg/70">{career.summary}</p>}
                <div className="mt-auto pt-8">
                  <EmailLink subject={`Отклик: ${career.title}`} className="inline-flex items-center gap-2 font-medium text-accent-ink transition-colors hover:text-fg dark:text-accent" after={<ArrowIcon />}>
                    Откликнуться
                  </EmailLink>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-[24px] bg-bg-2 p-7 text-[1.1rem] text-fg/70 sm:p-10">Сейчас нет открытых вакансий.</p>
        )}
      </section>
      <Section>
        <Split>
          <div className="hidden lg:col-span-5 lg:block" />
          <TextCard
            eyebrow="Но мы на связи"
            title={<>Сильным специалистам <em>найдётся сложная задача.</em></>}
            action={
              <EmailLink className={buttonClass} subject="Резюме Seven Hills" after={<ArrowIcon />}>
                Отправить резюме
              </EmailLink>
            }
          >
            <p>Отправьте резюме — свяжемся с вами, когда появится подходящая задача.</p>
          </TextCard>
        </Split>
      </Section>
    </PageShell>
  );
}
