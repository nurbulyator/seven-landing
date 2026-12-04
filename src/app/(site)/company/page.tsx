import { ButtonLink, container, ListCard, PageShell, Section, Split, TextCard } from "@/components/site/page-kit";
import { pageMetadata } from "@/site/lib/page-metadata";

const facts = [
  { value: "2005", text: "С этого года создаём и развиваем IT‑системы" },
  { value: "150+", text: "Специалистов по всему Казахстану" },
  { value: "20", text: "Регионов присутствия" },
  { value: "250+", text: "Организаций на обслуживании ежегодно" },
];

const principles = [
  "Работаем на измеримый результат и соблюдаем согласованные сроки",
  "Фиксируем ответственность и уровни сервиса в SLA",
  "Собираем сертифицированную команду под конкретную архитектуру",
  "Поддерживаем мультивендорные решения после ввода в эксплуатацию",
  "Строим долгосрочные отношения и защищаем деловую репутацию",
];

export const metadata = pageMetadata({
  path: "/company",
  title: "О компании",
  description: "Seven Hills of Kazakhstan — системный интегратор с 2005 года: архитектура, поставка, внедрение и эксплуатация цифровых систем для организаций Казахстана.",
});

export default function Company() {
  return (
    <PageShell eyebrow="О компании" title={<>Инженерная экспертиза <em>для задач, где ошибка недопустима.</em></>} lead="Seven Hills of Kazakhstan — казахстанский системный интегратор, который ведёт проект от архитектуры и поставки до устойчивой эксплуатации.">
      <section className={`${container} mt-4`}>
        <ul aria-label="Компания в цифрах" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {facts.map((fact) => (
            <li key={fact.value} className="flex min-h-[13rem] flex-col justify-between rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line)]">
              <p className="text-brand text-[clamp(2.8rem,5vw,4.4rem)] leading-none font-bold tracking-[-0.04em]">{fact.value}</p>
              <p className="mt-6 text-[1.02rem] leading-snug text-fg/70">{fact.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <Section>
        <Split>
          <ListCard eyebrow="Сертификация" items={["СТ РК ISO 9001-2016 — системы менеджмента качества", "СТ РК ИСО 14001-2006 — системы экологического менеджмента", "Поддержка 24/7 без выходных"]} />
          <TextCard eyebrow="Полный цикл" title={<>Одна команда. <em>Полная ответственность.</em></>} action={<ButtonLink href="/request">Обсудить задачу</ButtonLink>}>
            <p>Проектируем и запускаем IT‑системы, интегрируем оборудование и ПО, сопровождаем их после внедрения.</p>
            <p>17 региональных сервисных центров позволяют поддерживать распределённые организации и работать с обращениями в более чем 250 населённых пунктах.</p>
          </TextCard>
        </Split>
      </Section>
      <Section>
        <Split>
          <ListCard eyebrow="Принципы" items={principles} />
          <TextCard eyebrow="Экспертиза" title={<>Технологии связаны <em>с реальной работой.</em></>}>
            <p>Разработчики, эксперты 1С, специалисты по инфраструктуре и безопасности работают в одной команде. Это упрощает интеграцию и сопровождение систем.</p>
          </TextCard>
        </Split>
      </Section>
    </PageShell>
  );
}
