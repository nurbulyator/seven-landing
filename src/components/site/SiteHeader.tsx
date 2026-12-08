"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useHomeContent } from "@/components/home/HomeContent";
import { Logo } from "@/components/Logo";
import SpecularButton from "@/components/reactbits/SpecularButton";
import { ThemeToggle, useTheme } from "@/components/ThemeToggle";
import { menuHrefs, productCategories } from "@/components/site/nav";
import { scrollToSection } from "@/lib/scroll";
import { useSiteContacts } from "@/site/components/site-contacts";
import { catalogSolutions } from "@/site/catalog-content.js";
import { phoneHref } from "@/site/lib/site-contacts";

type CatalogItem = { slug: string; title: string; category: string };

/** Продукты в выпадающем списке пункта «Продукты»: по колонке на категорию, в порядке каталога. */
const productMenu = productCategories.map((category) => ({
  title: category === "Оборудование" ? "Оборудование" : "Программные продукты",
  items: (catalogSolutions as CatalogItem[]).filter((item) => item.category === category),
}));

/** Страница продукта живёт по адресу каталога /solutions/…, но в меню относится к «Продуктам». */
const productPaths = new Set(productMenu.flatMap((group) => group.items.map((item) => `/solutions/${item.slug}`)));

/** Линия шапки по вертикали: если под ней «ночной» блок, шапка переходит на тёмные токены. */
const PROBE_Y = 34;

/**
 * Шапка всего сайта: логотип, меню страниц, телефон из настроек CMS, тема и «Связаться».
 * Над блоками с `data-night` (ночная сцена глобуса) переходит на тёмные цвета и в светлой теме.
 * На главной «Связаться» листает к блоку «Рабочая встреча», на остальных страницах ведёт на /request.
 * На телефоне меню открывается кнопкой — выпадающей карточкой под шапкой.
 */
export function SiteHeader() {
  const { header } = useHomeContent();
  const { phone } = useSiteContacts();
  const pathname = usePathname();
  const router = useRouter();
  const home = pathname === "/";
  const [night, setNight] = useState(false);
  // меню открыто на той странице, где его открыли: переход на другую закрывает его сам
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (next: boolean | ((was: boolean) => boolean)) =>
    setOpenAt((at) => ((typeof next === "function" ? next(at === pathname) : next) ? pathname : null));
  const dark = useTheme() === "dark" || night;

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      let over = false;
      document.querySelectorAll<HTMLElement>("[data-night]").forEach((el) => {
        if (el.dataset.night === "off") return;
        const r = el.getBoundingClientRect();
        if (r.top <= PROBE_Y && r.bottom >= PROBE_Y) over = true;
      });
      setNight(over);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Esc закрывает меню
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const contact = () => {
    setOpen(false);
    if (home) scrollToSection("contact");
    else router.push("/request");
  };

  const links = menuHrefs.map((href, i) => ({ href, label: header.nav[i] }));
  const onProduct = productPaths.has(pathname);
  const isActive = (href: string) => (onProduct ? href === "/products" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <header data-theme={night ? "dark" : undefined} className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <div className="flex h-[4.25rem] items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          aria-label="Seven Hills of Kazakhstan — на главную"
          className="pointer-events-auto rounded-full bg-(--glass) px-3.5 py-2 text-fg backdrop-blur-xl transition-colors duration-500"
        >
          <Logo className="h-6 w-auto sm:h-7" title="Seven Hills of Kazakhstan" />
        </Link>
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-(--glass) p-1 backdrop-blur-xl transition-colors duration-500">
          <nav aria-label="Основное меню" className="hidden items-center lg:flex">
            {links.map((l) => {
              const link = (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className="block rounded-full px-3.5 py-1.5 text-[0.84rem] text-fg/75 transition-colors group-hover:bg-fg/8 group-hover:text-fg hover:bg-fg/8 hover:text-fg aria-[current=page]:bg-fg/8 aria-[current=page]:text-fg"
                >
                  {l.label}
                </Link>
              );
              if (l.href !== "/products") return link;
              // «Продукты» раскрывают список продуктов при наведении и при фокусе с клавиатуры, как на старом sevenhills.kz
              return (
                <div key={l.href} className="group relative">
                  {link}
                  <div className="invisible absolute top-full left-1/2 -translate-x-1/2 pt-3 opacity-0 transition-[opacity,visibility] duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <div className="grid w-[36rem] grid-cols-[1fr_1.35fr] gap-6 rounded-[1.5rem] border border-line bg-card p-6 text-fg shadow-[0_30px_80px_-30px_var(--shadow)]">
                      {productMenu.map((group) => (
                        <div key={group.title}>
                          <p className="px-2 text-[0.78rem] font-medium text-accent-ink dark:text-accent">{group.title}</p>
                          <ul className="mt-2 grid">
                            {group.items.map((item) => (
                              <li key={item.slug}>
                                <Link
                                  href={`/solutions/${item.slug}`}
                                  aria-current={pathname === `/solutions/${item.slug}` ? "page" : undefined}
                                  className="block rounded-xl px-2 py-1.5 text-[0.88rem] leading-snug text-fg/75 transition-colors hover:bg-fg/6 hover:text-fg aria-[current=page]:text-accent-ink"
                                >
                                  {item.title}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      <Link href="/products" className="col-span-2 flex items-center justify-between border-t border-line px-2 pt-4 text-[0.88rem] font-medium text-fg/80 hover:text-fg">
                        Все продукты
                        <span aria-hidden className="text-accent">→</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>
          <a href={phoneHref(phone)} className="hidden px-2 text-[0.84rem] whitespace-nowrap text-fg/75 hover:text-fg xl:block">
            {phone}
          </a>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            className="grid size-9 cursor-pointer place-items-center rounded-full text-fg/80 transition-colors hover:bg-fg/8 hover:text-fg lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
          <SpecularButton
            size="sm"
            radius={999}
            glow={0}
            tint={dark ? "#f3f5f5" : "#111618"}
            tintOpacity={1}
            textColor={dark ? "#050708" : "#fbfbfa"}
            lineColor={dark ? "#00bbc4" : "#ffffff"}
            baseColor={dark ? "#c9d3d4" : "#3a4446"}
            onClick={contact}
            className="whitespace-nowrap"
          >
            {header.cta}
            <span aria-hidden className="size-1.5 rounded-full bg-accent" />
          </SpecularButton>
        </div>
      </div>

      {open && (
        <nav
          id="site-menu"
          aria-label="Основное меню"
          className="pointer-events-auto mx-2.5 rounded-[1.75rem] border border-line bg-card/95 p-3 text-fg shadow-[0_30px_80px_-30px_var(--shadow)] backdrop-blur-xl sm:mx-4 lg:hidden"
        >
          <ul className="grid">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-[1.15rem] font-medium tracking-[-0.02em] transition-colors hover:bg-fg/5 aria-[current=page]:text-accent-ink"
                >
                  {l.label}
                  <span aria-hidden className="text-fg/30">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <a href={phoneHref(phone)} className="mt-2 block border-t border-line px-4 pt-4 pb-2 text-[1.05rem] text-accent-ink">
            {phone}
          </a>
        </nav>
      )}
    </header>
  );
}
