import type { CountrySection } from "./site-origin.ts";

/**
 * Адреса старого сайта sevenhills.kz и куда они ведут теперь. Постоянные редиректы
 * сохраняют позиции в поиске и внешние ссылки (в том числе на PDF-каталоги в рассылках).
 * Старый сайт отдавал адреса со слешем в конце; Next.js сначала убирает слеш, затем
 * срабатывает правило отсюда. Конкретные адреса стоят перед общими. Старые адреса, совпавшие
 * с новыми (/products/cofs, hex-rays, smartcommand, osiris), отдельного правила не требуют.
 */
export const legacyRedirects: { source: string; destination: string }[] = [
  { source: "/products/csg/sh300-qbt1250", destination: "/products/sh300-qbt" },
  { source: "/products/csg/sh300-qct1250", destination: "/products/sh300-qct" },
  { source: "/products/csg", destination: "/products/computers-accessories" },
  { source: "/products/enterprise_solutions", destination: "/products/enterprise-sh" },
  { source: "/products/sbes", destination: "/products/smart-batyr" },
  { source: "/products/buxgalterskii_uchet", destination: "/products/erp-budget" },
  // Бухгалтерский учёт — часть «1С:Бюджет», отдельной страницы у него больше нет.
  { source: "/products/accounting-1c", destination: "/products/erp-budget" },
  { source: "/products/kadrovyi_uchet", destination: "/products/hr-1c" },
  { source: "/products/uchet_osnovnyx_sredstv", destination: "/products/fixed-assets-1c" },
  { source: "/products/erp_byudzhet", destination: "/products/erp-budget" },
  { source: "/products/rfid_control", destination: "/products/rfid-control" },
  // Остальные адреса старого раздела /products/… вложены глубже одного уровня: страницы
  // продуктов нового сайта — /products/<slug>, один сегмент, их правило не трогает.
  { source: "/products/:section/:path+", destination: "/products" },
  { source: "/services/it_service_management", destination: "/products/it-service-management" },
  { source: "/services/vds_vps", destination: "/products/vds-vps" },
  { source: "/services/hardware_and_software", destination: "/products/hardware-and-software" },
  { source: "/services/:path*", destination: "/directions" },
  // Каталог «Решения» нового сайта слит с «Продуктами» и направлениями: адреса страниц те же.
  { source: "/solutions", destination: "/products" },
  { source: "/solutions/:slug", destination: "/products/:slug" },
  { source: "/o_kompanii/:path*", destination: "/company" },
  { source: "/kontakty/:path*", destination: "/contacts" },
  { source: "/partners/:path*", destination: "/partnership" },
  { source: "/vakansii/:path*", destination: "/careers" },
  { source: "/news_/:path*", destination: "/insights" },
];

/**
 * Адреса прежних сайтов 7hills.ae и 7hills.cz. Действуют только на собственном домене
 * раздела: на основном такие пути (`/products/<slug>`) — его собственные страницы.
 * Язык — основной язык раздела: ОАЭ — `/en`, Чехия — `/cs`.
 */
export const legacySectionRedirects: Record<CountrySection, { source: string; destination: string }[]> = {
  ae: [
    ...["about-us", "products", "platforms", "services", "our-partners"].map((slug) => ({ source: `/page/${slug}`, destination: `/en/${slug}` })),
    { source: "/page/:path*", destination: "/en" },
    ...["privacy-policy", "cookie-policy"].flatMap((name) =>
      ["/docs", "/source/uploads/pdf"].map((folder) => ({ source: `${folder}/${name}.pdf`, destination: `/ae/docs/${name}.pdf` }))),
  ],
  cz: [
    { source: "/products", destination: "/cs/products" },
    { source: "/products/:slug", destination: "/cs/products/:slug" },
  ],
};
