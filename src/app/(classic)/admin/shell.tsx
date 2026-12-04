"use client";

import { Bell, BellOff, ChevronsUpDown, ExternalLink, Menu, Search, X, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { BrandMark } from "../../../site/components/theme";
import { CmsThemeToggle } from "./cms-theme";
import { SignOutButton } from "./sign-out-button";
import { initials } from "./types";
import { Dialog } from "./ui";
import { withBasePath } from "../../../site/site-origin";

/**
 * The frame every CMS panel shares: the sidebar with its sections, the top bar
 * with the page's name, search and action, and the command palette behind
 * Ctrl/⌘ K. The Kazakhstan CMS and the country editors use the same pieces.
 */

export type NavItem = { id: string; label: string; icon: LucideIcon; badge?: number; badgeTone?: "accent" | "warning" };

const noSubscription = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * The sidebar: the logo with the bell beside it, the sections, and at the
 * bottom the editor — whose menu holds the site link, the theme and signing
 * out. The bell opens the notifications over the whole sidebar.
 */
export function Sidebar({ brand = "kz", items, active, onSelect, mobileOpen, onCloseMobile, attention, displayName, siteHref, top }: {
  brand?: "kz" | "group";
  items: readonly NavItem[];
  active: string;
  onSelect: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  attention?: readonly AttentionItem[];
  displayName: string;
  siteHref: string;
  /** Above the menu: the language of a country editor. */
  top?: ReactNode;
}) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const bell = useRef<HTMLButtonElement>(null);
  const pending = (attention ?? []).filter((item) => item.count > 0);
  const closeNotifications = useCallback((returnFocus: boolean) => {
    setNotificationsOpen(false);
    if (returnFocus) bell.current?.focus();
  }, []);

  // A phone's drawer closes on Escape like any dialog.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onCloseMobile(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      <button type="button" className={`cms-drawer-backdrop${mobileOpen ? " is-open" : ""}`} onClick={onCloseMobile} aria-label="Закрыть меню" tabIndex={-1} />
      <aside className={`cms-sidebar${mobileOpen ? " is-open" : ""}${notificationsOpen ? " has-notifications" : ""}`} aria-label="Меню CMS">
        <div className="cms-sidebar__brand">
          <span className={`brand cms-brand${brand === "group" ? " cms-brand--group" : ""}`}><BrandMark variant={brand} /></span>
          <div className="cms-sidebar__tools">
            {attention && (
              <button ref={bell} type="button" className="cms-icon-button cms-icon-button--ghost" onClick={() => setNotificationsOpen((open) => !open)} aria-expanded={notificationsOpen} aria-controls="cms-notifications" aria-label={pending.length ? `Уведомления: ${pending.length}` : "Уведомления"} title="Уведомления">
                <Bell size={18} strokeWidth={2} />{pending.length > 0 && <i className="cms-dot" aria-hidden="true" />}
              </button>
            )}
            <button type="button" className="cms-icon-button cms-icon-button--ghost cms-sidebar__close" onClick={onCloseMobile} aria-label="Закрыть меню"><X size={18} strokeWidth={2} /></button>
          </div>
        </div>
        {top}
        <nav className="cms-nav">
          {items.map((item) => {
            const Icon = item.icon;
            const current = item.id === active;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={current ? "active" : ""}
                aria-current={current ? "page" : undefined}
                onClick={(event) => { event.preventDefault(); onSelect(item.id); onCloseMobile(); }}
              >
                <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge ? <b className={item.badgeTone === "warning" ? "is-warning" : ""} aria-label={`${item.badge} новых`}>{item.badge}</b> : null}
              </a>
            );
          })}
        </nav>
        <div className="cms-sidebar-footer">
          <Popover
            label="Профиль"
            className="cms-profile"
            button={({ open, toggle }) => (
              <button type="button" className="cms-user" onClick={toggle} aria-expanded={open} aria-label={`Профиль: ${displayName}`} title={displayName}>
                <span aria-hidden="true">{initials(displayName)}</span><small>{displayName}</small><ChevronsUpDown size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          >
            {() => (
              <div role="menu" aria-label="Профиль">
                <div className="cms-profile__who"><span className="cms-avatar" aria-hidden="true">{initials(displayName)}</span><div><b>Редактор</b><small>{displayName}</small></div></div>
                <a className="cms-menu__item" role="menuitem" href={withBasePath(siteHref)} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} strokeWidth={2} />Открыть сайт</a>
                <CmsThemeToggle withLabel />
                <SignOutButton withLabel />
              </div>
            )}
          </Popover>
        </div>
        {notificationsOpen && <NotificationsPanel pending={pending} bell={bell} onClose={closeNotifications} onNavigate={onCloseMobile} />}
      </aside>
    </>
  );
}

/** A small panel by its button: the editor's menu. */
function Popover({ button, label, children, className = "" }: { button: (props: { open: boolean; toggle: () => void }) => ReactNode; label: string; children: (close: () => void) => ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div className={`cms-popover ${className}`.trim()} ref={root}>
      {button({ open, toggle: () => setOpen((current) => !current) })}
      {open && <div className="cms-popover__panel" role="dialog" aria-label={label}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

/** One thing waiting for the editor: what it is, where it is, how many. */
export type AttentionItem = {
  id: string;
  /** What it is — «Новые заявки». */
  title: string;
  /** Where or why — «ждут ответа». */
  hint: string;
  icon: LucideIcon;
  count: number;
  tone: "warning" | "accent";
  onSelect: () => void;
};

/**
 * What waits for the editor, over the whole sidebar: one row a place — new
 * requests, forgotten drafts, unsaved texts — each leading where it is.
 * A row is laid out like a menu item under it — the icon on the menu's icons,
 * the count on the menu's counts — so the panel reads as the same column.
 * Closes on its cross, on Escape, on a click outside and once a row is chosen.
 */
function NotificationsPanel({ pending, bell, onClose, onNavigate }: {
  pending: readonly AttentionItem[];
  bell: RefObject<HTMLButtonElement | null>;
  /** `true` when the focus should go back to the bell. */
  onClose: (returnFocus: boolean) => void;
  onNavigate: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    // Captured on the window, so Escape closes this panel and not the phone's drawer under it.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !bell.current?.contains(target)) onClose(false);
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer);
    return () => { window.removeEventListener("keydown", onKey, true); document.removeEventListener("pointerdown", onPointer); };
  }, [bell, onClose]);

  return (
    <section ref={panel} id="cms-notifications" className="cms-notifications" role="dialog" aria-label="Уведомления">
      <header className="cms-notifications__head">
        <h2>Уведомления</h2>
        <button type="button" className="cms-icon-button cms-icon-button--ghost" onClick={() => onClose(true)} aria-label="Закрыть уведомления" title="Закрыть"><X size={18} strokeWidth={2} /></button>
      </header>
      {pending.length ? (
        <ul className="cms-notifications__list">
          {pending.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <button type="button" className={`cms-notification is-${item.tone}`} onClick={() => { onClose(false); onNavigate(); item.onSelect(); }} aria-label={`${item.title}: ${item.count}. ${item.hint}`}>
                  <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                  <span><b>{item.title}</b><small>{item.hint}</small></span>
                  <em aria-hidden="true">{item.count}</em>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="cms-notifications__empty">
          <span aria-hidden="true"><BellOff size={22} strokeWidth={1.8} /></span>
          <b>Всё в порядке</b>
          <p>Новых заявок, забытых черновиков и несохранённых правок нет.</p>
        </div>
      )}
    </section>
  );
}

export function Topbar({ title, onOpenMenu, onOpenSearch, searchHint, action }: {
  title: string;
  onOpenMenu: () => void;
  onOpenSearch?: () => void;
  searchHint?: string;
  action?: ReactNode;
}) {
  const mac = useSyncExternalStore(noSubscription, isApple, () => false);
  return (
    <header className="cms-topbar">
      <button type="button" className="cms-icon-button cms-topbar__menu" onClick={onOpenMenu} aria-label="Открыть меню"><Menu size={20} strokeWidth={2} /></button>
      <div className="cms-topbar__title">
        <h1>{title}</h1>
      </div>
      {onOpenSearch && (
        <button type="button" className="cms-topbar__search" onClick={onOpenSearch} aria-label="Поиск" aria-keyshortcuts="Control+K Meta+K">
          <Search size={17} strokeWidth={2} aria-hidden="true" />
          <span>{searchHint ?? "Поиск…"}</span>
          <kbd>{mac ? "⌘" : "Ctrl"} K</kbd>
        </button>
      )}
      {(onOpenSearch || action) && (
        <div className="cms-topbar__actions">
          {onOpenSearch && <button type="button" className="cms-icon-button cms-topbar__search-icon" onClick={onOpenSearch} aria-label="Поиск"><Search size={18} strokeWidth={2} /></button>}
          {action}
        </div>
      )}
    </header>
  );
}

export type PaletteItem = { id: string; label: string; hint?: string; icon: LucideIcon; keywords?: string; onSelect: () => void };
export type PaletteGroup = { title: string; items: readonly PaletteItem[] };

const normalise = (value: string) => value.toLowerCase().replace(/ё/g, "е").trim();

/**
 * Search over what the panel has loaded: sections, materials, requests and
 * files. Nothing is sent anywhere — it filters the same data the views show.
 */
export function CommandPalette({ groups, onClose, placeholder }: { groups: readonly PaletteGroup[]; onClose: () => void; placeholder: string }) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const results = useMemo(() => {
    const words = normalise(query).split(/\s+/).filter(Boolean);
    return groups
      .map((group) => ({
        title: group.title,
        items: group.items.filter((item) => {
          if (!words.length) return true;
          const haystack = normalise(`${item.label} ${item.hint ?? ""} ${item.keywords ?? ""}`);
          return words.every((word) => haystack.includes(word));
        }).slice(0, words.length ? 8 : 5),
      }))
      .filter((group) => group.items.length);
  }, [groups, query]);
  const flat = results.flatMap((group) => group.items);
  const current = Math.min(cursor, Math.max(0, flat.length - 1));

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  const choose = (item: PaletteItem | undefined) => { if (!item) return; onClose(); item.onSelect(); };
  let index = -1;

  return (
    <Dialog label="Поиск по CMS" onClose={onClose} size="md" className="cms-palette">
      <div className="cms-palette__input">
        <Search size={18} strokeWidth={2} aria-hidden="true" />
        <input
          data-autofocus
          value={query}
          onChange={(event) => { setQuery(event.target.value); setCursor(0); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); setCursor((value) => Math.min(flat.length - 1, value + 1)); }
            else if (event.key === "ArrowUp") { event.preventDefault(); setCursor((value) => Math.max(0, value - 1)); }
            else if (event.key === "Enter") { event.preventDefault(); choose(flat[current]); }
          }}
          placeholder={placeholder}
          aria-label="Что найти"
          role="combobox"
          aria-expanded="true"
          aria-controls="cms-palette-results"
          aria-activedescendant={flat.length ? `cms-palette-${current}` : undefined}
        />
        <kbd>Esc</kbd>
      </div>
      <div className="cms-palette__results" id="cms-palette-results" role="listbox" ref={list}>
        {results.length ? results.map((group) => (
          <div key={group.title} role="group" aria-label={group.title}>
            <p>{group.title}</p>
            {group.items.map((item) => {
              index += 1;
              const position = index;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  id={`cms-palette-${position}`}
                  type="button"
                  role="option"
                  aria-selected={position === current}
                  data-index={position}
                  className={position === current ? "active" : ""}
                  onPointerMove={() => setCursor(position)}
                  onClick={() => choose(item)}
                >
                  <Icon size={16} strokeWidth={2} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.hint && <small>{item.hint}</small>}
                </button>
              );
            })}
          </div>
        )) : <p className="cms-palette__empty">Ничего не нашлось по запросу «{query}»</p>}
      </div>
    </Dialog>
  );
}
