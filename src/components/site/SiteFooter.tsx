"use client";

import Link from "next/link";

import { useHomeContent } from "@/components/home/HomeContent";
import { Logo } from "@/components/Logo";
import { menuHrefs, moreLinks } from "@/components/site/nav";
import { AddressText, EmailLink, PhoneLink, PrivacyLink } from "@/site/components/site-contacts";

const linkClass = "text-fg/80 transition-colors hover:text-accent-ink";

/**
 * Подвал всего сайта — карточкой на сером фоне, как полотна страницы (не чёрной плашкой):
 * знак, слоган, меню и остальные страницы, контакты из настроек CMS. Ссылки на все страницы
 * сайта есть на каждой из них — для посетителей и поисковиков.
 */
export function SiteFooter() {
  const { header, footer } = useHomeContent();
  return (
    <footer className="bg-bg-2 px-2.5 pb-2.5 sm:px-4 sm:pb-4">
      <div className="rounded-[32px] bg-card px-6 shadow-[0_1px_0_var(--line),0_20px_50px_-30px_var(--shadow)] sm:px-10 lg:px-14">
        <div className="grid gap-12 pt-12 pb-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10 lg:pt-16">
          <div className="sm:col-span-2 lg:col-span-5">
            <Link href="/" aria-label="На главную" className="inline-block">
              <Logo className="h-9 w-auto" />
            </Link>
            <p className="mt-8 text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.08] font-semibold tracking-[-0.035em]">
              {footer.tagline[0]}
              <br />
              <span className="text-fg/45">{footer.tagline[1]}</span>
            </p>
          </div>
          <nav aria-label={footer.navTitle} className="lg:col-span-3 lg:col-start-7">
            <p className="text-[0.85rem] text-muted">{footer.navTitle}</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-1 lg:grid-cols-2">
              {menuHrefs.map((href, i) => (
                <li key={href}>
                  <Link href={href} className={linkClass}>
                    {header.nav[i]}
                  </Link>
                </li>
              ))}
              {moreLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="lg:col-span-3">
            <p className="text-[0.85rem] text-muted">{footer.contactsTitle}</p>
            <ul className="mt-4 grid gap-2.5 text-fg/80">
              <li>
                <PhoneLink className={linkClass} />
              </li>
              <li>
                <EmailLink className={linkClass} />
              </li>
              <li>
                <AddressText />
              </li>
              <li>
                <Link href="/support" className={linkClass}>
                  {footer.support}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line py-6 text-[0.85rem] text-muted">
          <p>{footer.copyright}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <PrivacyLink className="transition-colors hover:text-fg">Политика конфиденциальности</PrivacyLink>
            <a href="#top" className="transition-colors hover:text-fg">
              {footer.top}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
