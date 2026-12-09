import { ArrowIcon, buttonClass, ListCard, Section, Split, TextCard, PageShell } from "@/components/site/page-kit";
import { EmailLink, PhoneLink } from "@/site/components/site-contacts";
import { pageMetadata } from "@/site/lib/page-metadata";

export const metadata = pageMetadata({
  path: "/careers",
  title: "Карьера",
  description: "Работа в Seven Hills: архитекторы, разработчики, эксперты 1С, data‑специалисты, инженеры и сервисные команды. Напишите нам и приложите резюме.",
});

/**
 * Без списка вакансий: только приглашение связаться. Вакансии в CMS (раздел «Вакансии») на
 * странице сейчас не выводятся.
 */
export default function Careers() {
  return (
    <PageShell eyebrow="Карьера" title={<>Работа для тех, <em>кому важно делать точно.</em></>} lead="В Seven Hills работают архитекторы, разработчики, эксперты 1С, data‑специалисты, инженеры и сервисные команды.">
      <Section>
        <Split>
          <ListCard
            eyebrow="Кого мы ищем"
            items={["Разработчиков и архитекторов", "Экспертов 1С", "Инженеров инфраструктуры и ИБ", "Сервисных специалистов в регионах"]}
          />
          <TextCard
            eyebrow="Свяжитесь с нами"
            title={<>Хотите в команду? <em>Напишите нам.</em></>}
            action={
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <EmailLink className={buttonClass} subject="Резюме Seven Hills" after={<ArrowIcon />}>
                  Написать нам
                </EmailLink>
                <PhoneLink className="font-medium text-fg/75 transition-colors hover:text-fg" />
              </div>
            }
          >
            <p>Расскажите о себе и приложите резюме — свяжемся с вами, когда появится подходящая задача.</p>
          </TextCard>
        </Split>
      </Section>
    </PageShell>
  );
}
