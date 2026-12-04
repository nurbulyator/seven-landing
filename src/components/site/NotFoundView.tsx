import { container, LinkCard, PageShell } from "@/components/site/page-kit";

/** 404 сайта: шапка, подвал и основные разделы — чтобы посетителю было куда уйти. */
export function NotFoundView() {
  return (
    <PageShell eyebrow="404 · Страница не найдена" title={<>Такой страницы <em>здесь нет.</em></>} lead="Адрес изменился или материал снят с публикации. Ниже — основные разделы." back={{ href: "/", label: "На главную" }}>
      <section className={`${container} mt-4`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LinkCard href="/directions" number="01" kicker="Направления" title="Чем мы занимаемся" text="Автоматизация, цифровые продукты, AI, безопасность, инфраструктура и поставки." />
          <LinkCard href="/solutions" number="02" kicker="Каталог" title="Решения и продукты" text="Программные продукты, оборудование и сервисы Seven Hills." />
          <LinkCard href="/contacts" number="03" kicker="Контакты" title="Связаться с нами" text="Телефоны, почта и адрес головного офиса в Астане." />
        </div>
      </section>
    </PageShell>
  );
}
