import { ArrowDown, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { SubpageShell } from "../../site/components/subpage-shell";

/**
 * Now that the catalog pages issue real 404s, this is what a visitor and a
 * crawler actually get — so it carries the site's own chrome and a way out,
 * rather than Next's unstyled default.
 */
export default function NotFound() {
  return (
    <SubpageShell
      eyebrow="404 · Страница не найдена"
      title={<>Такой страницы<br /><em>здесь нет.</em></>}
      lead="Адрес изменился или материал снят с публикации. Ниже — основные разделы."
      backHref="/"
      backLabel="На главную"
    >
      <div className="catalog-section section-shell not-found-routes">
        <Link className="btn btn--lime" href="/directions">Все направления <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link>
        <Link className="text-link" href="/solutions">Каталог решений <span><ArrowDown size={16} strokeWidth={2} /></span></Link>
        <Link className="text-link" href="/contacts">Контакты <span><ArrowDown size={16} strokeWidth={2} /></span></Link>
      </div>
    </SubpageShell>
  );
}
