/**
 * Адреса старого сайта sevenhills.kz и куда они ведут теперь. Постоянные редиректы
 * сохраняют позиции в поиске и внешние ссылки (в том числе на PDF-каталоги в рассылках).
 * Старый сайт отдавал адреса со слешем в конце; Next.js сначала убирает слеш, затем
 * срабатывает правило отсюда. Конкретные адреса стоят перед общими.
 */
export const legacyRedirects: { source: string; destination: string }[] = [
  { source: "/products/csg/sh300-qbt1250", destination: "/solutions/sh300-qbt" },
  { source: "/products/csg/sh300-qct1250", destination: "/solutions/sh300-qct" },
  { source: "/products/csg", destination: "/solutions/computers-accessories" },
  { source: "/products/enterprise_solutions", destination: "/solutions/enterprise-sh" },
  { source: "/products/sbes", destination: "/solutions/smart-batyr" },
  { source: "/products/cofs", destination: "/solutions/cofs" },
  { source: "/products/buxgalterskii_uchet", destination: "/solutions/accounting-1c" },
  { source: "/products/kadrovyi_uchet", destination: "/solutions/hr-1c" },
  { source: "/products/uchet_osnovnyx_sredstv", destination: "/solutions/fixed-assets-1c" },
  { source: "/products/erp_byudzhet", destination: "/solutions/erp-budget" },
  { source: "/products/hex-rays", destination: "/solutions/hex-rays" },
  { source: "/products/smartcommand", destination: "/solutions/smartcommand" },
  { source: "/products/rfid_control", destination: "/solutions/rfid-control" },
  { source: "/products/osiris", destination: "/solutions/osiris" },
  // `:path+`, не `:path*`: сам /products — страница продуктов нового сайта, её правило не трогает.
  { source: "/products/:path+", destination: "/products" },
  { source: "/services/it_service_management", destination: "/solutions/it-service-management" },
  { source: "/services/vds_vps", destination: "/solutions/vds-vps" },
  { source: "/services/hardware_and_software", destination: "/solutions/hardware-and-software" },
  { source: "/services/:path*", destination: "/solutions" },
  { source: "/o_kompanii/:path*", destination: "/company" },
  { source: "/kontakty/:path*", destination: "/contacts" },
  { source: "/partners/:path*", destination: "/partnership" },
  { source: "/vakansii/:path*", destination: "/careers" },
  { source: "/news_/:path*", destination: "/insights" },
];
