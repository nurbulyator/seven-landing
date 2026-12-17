import { ArrowIcon, buttonClass, CardGrid, LinkCard, ListCard, PageShell, Section, Split, TextCard } from "@/components/site/page-kit";
import { EmailLink } from "@/site/components/site-contacts";
import { pageMetadata } from "@/site/lib/page-metadata";

export const metadata = pageMetadata({
  path: "/support",
  title: "Техническая поддержка",
  description: "Поддержка 24/7 инфраструктуры, программных продуктов и сервисов после запуска: приём обращений, SLA, удалённая и выездная инженерная помощь.",
});

export default function Support() {
  return (
    <PageShell eyebrow="Техническая поддержка" title={<>Система в работе. <em>Команда на связи.</em></>} lead="Поддерживаем инфраструктуру, программные продукты и сервисы после запуска. Для действующих клиентов — отдельный маршрут обработки обращений.">
      <Section>
        <Split>
          <ListCard
            eyebrow="Поддержка 24/7"
            items={[
              "Единая точка приёма и маршрутизации обращений",
              "Контроль инцидентов, SLA и сроков восстановления",
              "Удалённая и выездная инженерная помощь",
              "Плановые работы и развитие технологического контура",
              "17 сервисных центров и покрытие 250+ населённых пунктов",
            ]}
          />
          <TextCard
            eyebrow="Нужна помощь?"
            title={<>Передайте обращение <em>сервисной команде.</em></>}
            action={<EmailLink className={buttonClass} support subject="Обращение в поддержку" after={<ArrowIcon />} />}
          >
            <p>Укажите организацию, контакт, договор или систему и кратко опишите ситуацию. Это позволит быстрее определить приоритет и направить обращение профильному специалисту.</p>
          </TextCard>
        </Split>
      </Section>
      <Section eyebrow="Сервис" title={<>Поддержка <em>по договору.</em></>}>
        <CardGrid>
          <LinkCard href="/products/it-service-management" number="01" kicker="Сервис" title="IT Service Management" text="Управление IT‑сервисами и поддержка пользователей по согласованным уровням сервиса." as="h3" />
        </CardGrid>
      </Section>
    </PageShell>
  );
}
