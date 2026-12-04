import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { SectionAdminShell } from "../../app/(classic)/admin/section-editor";
import { CmsNotice as Notice } from "../components/cms-notice";
import { getCmsAccess } from "../cms-access";
import { sectionRegistry, type SectionId } from "./registry";

/**
 * The editor of one country section, at its own address (`/ae/admin`,
 * `/cz/admin`).
 *
 * Each site gets its own panel rather than a tab inside the Kazakhstan CMS:
 * they are different sites, run by different people. The panel itself is the
 * same shell, so an editor who knows one knows the other.
 */
export async function SectionAdminPage({ section }: { section: SectionId }) {
  const access = await getCmsAccess();
  const entry = sectionRegistry[section];

  if (!access.allowed) {
    if (access.reason === "signed_out") {
      return <Notice><h1>Сначала<br /><em>войдите.</em></h1><p>Управление сайтом {entry.admin.domain} доступно только редакторам Seven Hills.</p><Link className="btn btn--lime" href="/signin">Войти <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link></Notice>;
    }
    if (access.reason === "not_configured") {
      return <Notice><h1>Доступ<br /><em>не настроен.</em></h1><p>Укажите разрешённые адреса сотрудников в защищённой переменной CMS_ADMIN_EMAILS. До этого управление контентом закрыто.</p></Notice>;
    }
    return <Notice><h1>Доступ<br /><em>не разрешён.</em></h1><p>Ваш адрес не входит в список редакторов. Обратитесь к администратору Seven Hills.</p></Notice>;
  }

  // The page list comes from the registry, not the fetch, so the sidebar is
  // filled on first paint exactly as the Kazakhstan menu is.
  const pages = entry.pages.map((page) => ({ id: page.id, label: page.label, href: page.href(entry.locales[0]) }));

  // Beside the blocks, the page renders the draft: `{page}` and `{locale}` are filled in by the editor.
  return <SectionAdminShell section={section} site={entry.admin} displayName={access.displayName} pages={pages} locales={entry.locales} previewSrc={`/${section}/admin/preview?page={page}&locale={locale}`} />;
}
