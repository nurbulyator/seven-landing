import { productCategories } from "@/components/site/nav";
import { PageShell, Section } from "@/components/site/page-kit";
import { pageMetadata } from "@/site/lib/page-metadata";

import { shippedCatalogEntries } from "./catalog-entries";
import { ProductsCatalog } from "./products-catalog";

export const metadata = pageMetadata({
  path: "/products",
  title: "Продукты",
  description: "Продукты Seven Hills: компьютеры и серверы SEVEN HILLS, Smart Batyr, OSIRIS, 1С:Бухгалтерия и другие системы на 1С, SmartCommand, RFID Control и Hex-Rays.",
});

/**
 * Пункт меню «Продукты», как на старом sevenhills.kz: оборудование SEVEN HILLS и собственное ПО.
 * Услуги (категория «Сервис») живут на страницах своих направлений, адреса у всех — /products/<slug>.
 */
export default async function ProductsPage() {
  const categories: readonly string[] = productCategories;
  const entries = (await shippedCatalogEntries()).filter((entry) => categories.includes(entry.category));
  return (
    <PageShell eyebrow="Продукты" title={<>Оборудование и ПО <em>Seven Hills.</em></>} lead="Компьютеры и серверы SEVEN HILLS, программные продукты для безопасности, учёта и управления.">
      <Section>
        <ProductsCatalog entries={entries} />
      </Section>
    </PageShell>
  );
}
