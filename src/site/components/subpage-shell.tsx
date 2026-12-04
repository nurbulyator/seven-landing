import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "./theme";
import { BackgroundAtmosphere } from "./cinematic";
import { SubpageNav } from "./subpage-nav";
import { AddressText, EmailLink, PhoneLink } from "./site-contacts";

/**
 * The frame of every Kazakhstan subpage. Its footer carries the same links as
 * the homepage's, so every page of the site is reachable from every other one
 * — for visitors and for crawlers alike.
 */
export function SubpageShell({ eyebrow, title, lead, children, backHref = "/", backLabel = "На главную" }: { eyebrow: string; title: React.ReactNode; lead: string; children: React.ReactNode; backHref?: string; backLabel?: string }) {
  return <main className="subpage"><header className="site-header subpage-header"><Link className="brand" href="/"><BrandMark /></Link><SubpageNav /></header><section className="subpage-hero ambient-section"><BackgroundAtmosphere /><div className="subpage-grid" /><div className="section-shell"><Link className="subpage-back" href={backHref}><ArrowLeft size={14} strokeWidth={2} /> {backLabel}</Link><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{lead}</p></div></section>{children}<footer><div className="footer-main section-shell"><Link className="brand" href="/"><BrandMark /></Link><p>Цифровые системы.<br />Полная ответственность.</p><div className="footer-links"><div><span>Навигация</span><Link href="/directions">Направления</Link><Link href="/solutions">Решения</Link><Link href="/company">Компания</Link><Link href="/insights">Новости</Link><Link href="/partnership">Партнёрство</Link><Link href="/careers">Карьера</Link></div><div><span>Контакты</span><PhoneLink /><EmailLink /><p><AddressText /></p><Link href="/support">Техническая поддержка</Link><Link href="/privacy">Конфиденциальность</Link></div></div></div></footer></main>;
}
