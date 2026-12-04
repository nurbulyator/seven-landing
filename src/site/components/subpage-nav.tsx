"use client";

import { ArrowUpRight, Headset } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ThemeToggle } from "./theme";

/**
 * Subpage header navigation. The nav collapses below 800px, and without a
 * burger the header was left with nothing but the logo and the theme switch,
 * so every subpage was a navigation dead end on a phone. The support and
 * request links are hidden at that width too, so the menu carries them.
 */
export function SubpageNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <nav className={open ? "nav-open" : ""} aria-label="Основная навигация">
        <Link href="/directions" onClick={close}>Направления</Link>
        <Link href="/solutions" onClick={close}>Решения</Link>
        <Link href="/company" onClick={close}>Компания</Link>
        <Link href="/insights" onClick={close}>Новости</Link>
        <Link href="/contacts" onClick={close}>Контакты</Link>
        <Link className="nav-only-mobile" href="/support" onClick={close}>Поддержка 24/7</Link>
        <Link className="nav-only-mobile" href="/request" onClick={close}>Направить запрос <ArrowUpRight size={13} strokeWidth={2} /></Link>
      </nav>
      <div className="header-actions">
        <ThemeToggle />
        <Link className="support-link" href="/support" aria-label="Поддержка 24/7" title="Поддержка 24/7"><Headset size={18} strokeWidth={2} /><span className="sr-only">Поддержка 24/7</span></Link>
        <Link className="header-cta" href="/request">Направить запрос <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link>
        <button
          className="menu-toggle"
          aria-label={open ? "Закрыть меню" : "Открыть меню"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <i /><i />
        </button>
      </div>
    </>
  );
}
