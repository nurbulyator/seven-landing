import { ArrowIcon, buttonClass, ListCard, PageShell, Section, Split, TextCard } from "@/components/site/page-kit";
import { EmailLink } from "@/site/components/site-contacts";
import { pageMetadata } from "@/site/lib/page-metadata";
import { partners } from "@/site/site-content";

export const metadata = pageMetadata({
  path: "/partnership",
  title: "Партнёрство",
  description: "Технологические партнёры Seven Hills: глобальные вендоры и отраслевые команды, с которыми мы собираем совместимые решения и поддерживаем их в Казахстане.",
});

export default function Partnership() {
  return (
    <PageShell eyebrow="Партнёрство" title={<>Объединяем <em>компетенции и контуры.</em></>} lead="Работаем с глобальными технологическими вендорами и отраслевыми командами, чтобы собирать совместимые решения и поддерживать их в Казахстане.">
      <Section>
        <Split>
          <ListCard
            eyebrow="Формат работы"
            items={[
              "Проектирование совместных технологических решений",
              "Поставка, лицензирование и ввод в эксплуатацию",
              "Локальная экспертиза, сервис и сопровождение",
              "Совместные отраслевые предложения и развитие компетенций",
            ]}
          />
          <TextCard
            eyebrow="Партнёрская экосистема"
            title={<>Проверенные технологии. <em>Единая ответственность.</em></>}
            action={
              <EmailLink className={buttonClass} subject="Партнёрство с Seven Hills" after={<ArrowIcon />}>
                Стать партнёром
              </EmailLink>
            }
          >
            <ul aria-label="Технологические партнёры" className="mt-2 flex flex-wrap gap-2">
              {partners.map((partner) => (
                <li key={partner} className="rounded-full border border-line px-3.5 py-1.5 text-[0.9rem] font-semibold tracking-[0.02em] text-fg/75">
                  {partner}
                </li>
              ))}
            </ul>
          </TextCard>
        </Split>
      </Section>
    </PageShell>
  );
}
