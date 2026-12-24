import { container, Eyebrow, ListCard, PageShell } from "@/components/site/page-kit";
import { RequestForm } from "@/components/site/RequestDialog";
import { pageMetadata } from "@/site/lib/page-metadata";

import { shippedCatalogEntries } from "../products/catalog-entries";

export const metadata = pageMetadata({
  path: "/request",
  title: "Направить запрос",
  description: "Опишите задачу — системы, данные, 1С, AI, веб‑продукты или инфраструктура — и Seven Hills подключит профильную команду.",
});

/**
 * The request form of the whole site; the request is stored in the CMS and the team is notified.
 * A product page leads here with `?product=<slug>`: the form shows the product and sends it along.
 */
export default async function RequestPage() {
  const products = (await shippedCatalogEntries()).map(({ slug, title, category }) => ({ slug, title, category }));
  return (
    <PageShell eyebrow="Рабочая встреча" title={<>Расскажите <em>о задаче.</em></>} lead="Системы, данные, 1С, AI, веб‑продукты или инфраструктура — подключим нужную экспертизу." cta={false}>
      <section className={`${container} mt-4`}>
        <div className="grid gap-4 lg:grid-cols-12">
          <ListCard eyebrow="Что полезно указать" items={["Контекст и цель проекта", "Текущие системы и ограничения", "Сроки и ожидаемый результат"]} />
          <div className="rounded-[24px] bg-card p-7 shadow-[0_1px_0_var(--line),0_20px_50px_-36px_var(--shadow)] sm:p-10 lg:col-span-7">
            <Eyebrow>Заявка</Eyebrow>
            <RequestForm source="request-page" products={products} />
          </div>
        </div>
      </section>
    </PageShell>
  );
}
