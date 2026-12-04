import { ListCard, PageShell, Section, Split, TextCard } from "@/components/site/page-kit";
import { EmailLink } from "@/site/components/site-contacts";
import { pageMetadata } from "@/site/lib/page-metadata";

export const metadata = pageMetadata({
  path: "/privacy",
  title: "Конфиденциальность",
  description: "Как Seven Hills обрабатывает данные, которые посетитель передаёт через формы сайта: что сохраняется, как используется и как запросить удаление.",
});

export default function PrivacyPage() {
  return (
    <PageShell eyebrow="Конфиденциальность" title={<>Данные используются <em>только для связи по запросу.</em></>} lead="Краткое и понятное описание обработки информации, которую посетитель передаёт через формы сайта.">
      <Section>
        <Split>
          <ListCard
            eyebrow="Что сохраняется"
            items={["Имя и организация, если они указаны", "Телефон или электронная почта", "Описание задачи или обращения", "Технические данные посещения при подключённой аналитике"]}
          />
          <TextCard eyebrow="Как используется" title={<>Для ответа <em>и улучшения сайта.</em></>}>
            <p>Контактные данные и текст обращения доступны только уполномоченным редакторам и специалистам Seven Hills. Они используются для обработки запроса, сопровождения проекта и обратной связи.</p>
            <p>
              Для уточнения, исправления или удаления переданных данных напишите на <EmailLink className="font-medium text-accent-ink underline underline-offset-2 dark:text-accent" />.
            </p>
          </TextCard>
        </Split>
      </Section>
    </PageShell>
  );
}
