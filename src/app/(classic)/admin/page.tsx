import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CmsNotice } from "../../../site/components/cms-notice";
import { AdminExperience } from "./admin-experience";
import { readEntryList } from "./entries";
import { readOverviewBundle } from "./overview";
import type { CmsEntry, CmsSite, Overview } from "./types";
import { getCmsAccess } from "../../../site/cms-access";
import { cmsDb } from "../../../site/cms-store";
import { sectionRegistry } from "../../../site/sections/registry";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "CMS Seven Hills of Kazakhstan", robots: { index: false, follow: false } };

/** Where each section's own editor lives. */
const adminPaths: Record<string, string> = { kz: "/admin", ae: "/ae/admin", cz: "/cz/admin" };

export default async function AdminPage() {
  const access = await getCmsAccess();
  if (!access.allowed) {
    if (access.reason === "signed_out") return <CmsNotice><h1>Сначала<br /><em>войдите.</em></h1><p>Доступ к управлению сайтом предоставляется только редакторам Seven Hills.</p><Link className="btn btn--lime" href="/signin">Войти в CMS <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link></CmsNotice>;
    if (access.reason === "not_configured") return <CmsNotice><h1>Доступ<br /><em>не настроен.</em></h1><p>Укажите разрешённые адреса сотрудников в защищённой переменной CMS_ADMIN_EMAILS. До этого управление контентом закрыто.</p></CmsNotice>;
    return <CmsNotice><h1>Доступ<br /><em>не разрешён.</em></h1><p>Ваш адрес не входит в список редакторов. Обратитесь к администратору Seven Hills.</p></CmsNotice>;
  }
  // The first screen is rendered with real figures, not with placeholders that jump.
  let initial: { entries: CmsEntry[]; overview: Overview };
  try {
    const db = await cmsDb();
    const [entryResult, overview] = await Promise.all([
      readEntryList(db, { limit: 500 }),
      readOverviewBundle(db, 30),
    ]);
    initial = { entries: entryResult, overview };
  } catch {
    return <CmsNotice><h1>CMS готова,<br /><em>но база недоступна.</em></h1><p>Проверьте DATABASE_URL и доступность PostgreSQL. Сайт остаётся доступным посетителям.</p></CmsNotice>;
  }
  // The homepage and the product pages are edited with the section editor the UAE and Czech sites use.
  const editorOf = (entry: (typeof sectionRegistry)["kz" | "products"]) => ({ site: entry.admin, locales: entry.locales, pages: entry.pages.map((page) => ({ id: page.id, label: page.label, href: page.href(entry.locales[0]) })) });
  const homeEditor = editorOf(sectionRegistry.kz);
  const productsEditor = editorOf(sectionRegistry.products);
  // Sites, not sections: the product pages belong to 7hills.kz.
  const sites: CmsSite[] = Object.entries(sectionRegistry).filter(([id]) => id !== "products").map(([id, entry]) => ({ id, label: entry.label, domain: entry.admin.domain, locales: entry.locales, adminHref: adminPaths[id] ?? "/admin", home: entry.admin.home }));
  return <AdminExperience displayName={access.displayName} initialEntries={initial.entries} initialOverview={initial.overview} homeEditor={homeEditor} productsEditor={productsEditor} sites={sites} />;
}
