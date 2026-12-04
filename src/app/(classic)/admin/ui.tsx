"use client";

import { AlertTriangle, CheckCircle2, Info, MoreHorizontal, Search, X, XCircle, type LucideIcon } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { withBasePath } from "../../../site/site-origin";

/**
 * The CMS's own building blocks: dialogs and drawers, confirmations, toasts,
 * status badges, empty and loading states, a row menu. Plain components over
 * the tokens in cms.css — the panel has no UI library, and needs none.
 */

/* --- dialogs and drawers ------------------------------------------- */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** How many dialogs are open: the page under them stops scrolling while any is. */
let openDialogs = 0;

/**
 * A modal dialog or a side drawer. It takes the focus when it opens and gives
 * it back when it closes, keeps Tab inside, closes on Escape and on the
 * backdrop, and stops the page behind it from scrolling.
 */
export function Dialog({ label, onClose, children, size = "md", variant = "dialog", className = "", initialFocus = true }: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "dialog" | "drawer";
  className?: string;
  /** Off for a dialog that puts the focus somewhere itself (an autofocus field). */
  initialFocus?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = panel.current;
    if (initialFocus && node && !node.contains(document.activeElement)) {
      const first = node.querySelector<HTMLElement>("[data-autofocus]") ?? node.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? node).focus({ preventScroll: true });
    }
    openDialogs += 1;
    document.documentElement.classList.add("cms-scroll-lock");
    const onKey = (event: KeyboardEvent) => {
      if (!node) return;
      // Only the topmost dialog answers: a confirmation over an editor closes alone.
      const dialogs = document.querySelectorAll(".cms-dialog__panel");
      if (dialogs[dialogs.length - 1] !== node) return;
      if (event.key === "Escape") { event.preventDefault(); close.current(); return; }
      if (event.key !== "Tab") return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((item) => item.offsetParent !== null);
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      openDialogs -= 1;
      if (!openDialogs) document.documentElement.classList.remove("cms-scroll-lock");
      previous?.focus({ preventScroll: true });
    };
  }, [initialFocus]);

  return (
    <div className={`cms-dialog cms-dialog--${variant} cms-dialog--${size} ${className}`.trim()}>
      <button type="button" className="cms-dialog-backdrop" onClick={onClose} aria-label="Закрыть" tabIndex={-1} />
      <div ref={panel} className="cms-dialog__panel" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}

/** The round close button in the corner of a dialog or a drawer. */
export function CloseButton({ onClick, label = "Закрыть" }: { onClick: () => void; label?: string }) {
  return <button type="button" className="cms-close" onClick={onClick} aria-label={label} title={label}><X size={18} strokeWidth={2} /></button>;
}

/* --- confirmation -------------------------------------------------- */

type ConfirmOptions = { title: string; message?: ReactNode; confirmLabel: string; tone?: "danger" | "default" };
type ConfirmRequest = ConfirmOptions & { resolve: (value: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

/** Asks before a destructive action. Resolves to whether the editor agreed. */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm needs a CmsProviders above it");
  return confirm;
}

function ConfirmDialog({ request, onDone }: { request: ConfirmRequest; onDone: (value: boolean) => void }) {
  const titleId = useId();
  return (
    <Dialog label={request.title} onClose={() => onDone(false)} size="sm" className="cms-confirm">
      <div className="cms-confirm__body">
        <span className={`cms-confirm__icon${request.tone === "danger" ? " is-danger" : ""}`} aria-hidden="true"><AlertTriangle size={20} strokeWidth={2} /></span>
        <div>
          <h2 id={titleId}>{request.title}</h2>
          {request.message && <p>{request.message}</p>}
        </div>
      </div>
      <div className="cms-confirm__actions">
        <button type="button" className="btn" onClick={() => onDone(false)} data-autofocus>Отмена</button>
        <button type="button" className={`btn ${request.tone === "danger" ? "btn--danger" : "btn--lime"}`} onClick={() => onDone(true)}>{request.confirmLabel}</button>
      </div>
    </Dialog>
  );
}

/* --- toasts -------------------------------------------------------- */

export type ToastTone = "success" | "error" | "info";
type ToastItem = { id: number; message: string; tone: ToastTone };

const ToastContext = createContext<((message: string, tone?: ToastTone) => void) | null>(null);

/** Shows a short message: saved, published, failed. Errors stay longer. */
export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error("useToast needs a CmsProviders above it");
  return toast;
}

const toastIcons: Record<ToastTone, LucideIcon> = { success: CheckCircle2, error: XCircle, info: Info };

function ToastStack({ items, onDismiss }: { items: ToastItem[]; onDismiss: (id: number) => void }) {
  return (
    <div className="cms-toasts" aria-live="polite" aria-relevant="additions">
      {items.map((item) => {
        const Icon = toastIcons[item.tone];
        return (
          <div key={item.id} className={`cms-toast cms-toast--${item.tone}`} role={item.tone === "error" ? "alert" : "status"}>
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
            <span>{item.message}</span>
            <button type="button" onClick={() => onDismiss(item.id)} aria-label="Скрыть уведомление"><X size={16} strokeWidth={2} /></button>
          </div>
        );
      })}
    </div>
  );
}

/** Confirmations and toasts for everything inside; each panel is wrapped once. */
export function CmsProviders({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const next = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);
  const toast = useCallback((message: string, tone: ToastTone = "success") => {
    next.current += 1;
    const id = next.current;
    // The same message twice in a row replaces itself rather than stacking.
    setToasts((current) => [...current.filter((item) => item.message !== message), { id, message, tone }].slice(-3));
    timers.current.set(id, setTimeout(() => dismiss(id), tone === "error" ? 9000 : 4500));
  }, [dismiss]);
  useEffect(() => {
    const pending = timers.current;
    return () => { for (const timer of pending.values()) clearTimeout(timer); };
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => setRequest({ ...options, resolve })), []);
  const finish = (value: boolean) => { request?.resolve(value); setRequest(null); };

  return (
    <ToastContext.Provider value={toast}>
      <ConfirmContext.Provider value={confirm}>
        {children}
        {/* Outside the shell's <main>, so the tokens come with this layer. */}
        <div className="cms-layer">
          {request && <ConfirmDialog request={request} onDone={finish} />}
          <ToastStack items={toasts} onDismiss={dismiss} />
        </div>
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}

/* --- small pieces -------------------------------------------------- */

export type BadgeTone = "success" | "accent" | "warning" | "danger" | "neutral";

/** A status as a chip: the dot carries the colour, the label carries the meaning. */
export function StatusBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return <span className={`cms-badge cms-badge--${tone}`}>{children}</span>;
}

export function EntryStatus({ status }: { status: string }) {
  return status === "published" ? <StatusBadge tone="success">Опубликовано</StatusBadge> : <StatusBadge tone="neutral">Черновик</StatusBadge>;
}

export function EmptyState({ icon: Icon, title, children, action, compact = false }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`cms-empty-state${compact ? " is-compact" : ""}`}>
      <span aria-hidden="true"><Icon size={compact ? 20 : 24} strokeWidth={1.75} /></span>
      <b>{title}</b>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ width = "100%", height = 14, radius = 6, className = "" }: { width?: number | string; height?: number | string; radius?: number; className?: string }) {
  return <span className={`cms-skeleton ${className}`.trim()} style={{ width, height, borderRadius: radius }} aria-hidden="true" />;
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="cms-skeleton-rows" role="status" aria-label="Загрузка">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index}><Skeleton width={44} height={44} radius={10} /><div><Skeleton width="42%" /><Skeleton width="68%" height={12} /></div><Skeleton width={96} height={26} radius={999} /></div>
      ))}
    </div>
  );
}

/** A choice of a few, as one strip of buttons: the period of a chart, a view. */
export function Segmented<T extends string | number>({ label, options, value, onChange, disabled = false }: {
  label: string;
  options: readonly { value: T; label: ReactNode; title?: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className="cms-segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          title={option.title}
          className={option.value === value ? "active" : ""}
          disabled={disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SearchField({ value, onChange, placeholder, label }: { value: string; onChange: (value: string) => void; placeholder: string; label: string }) {
  return (
    <label className="cms-search-field">
      <Search size={16} strokeWidth={2} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
      {value && <button type="button" onClick={() => onChange("")} aria-label="Очистить поиск"><X size={14} strokeWidth={2} /></button>}
    </label>
  );
}

/* --- row menu ------------------------------------------------------ */

export type MenuItem = { label: string; icon: LucideIcon; onSelect?: () => void; href?: string; external?: boolean; tone?: "danger"; disabled?: boolean };

/** Where an open menu stands in the window: beside its button, and inside the window. */
type MenuPlace = { top?: number; bottom?: number; left?: number; right?: number; maxHeight: number };

const MENU_GAP = 4;
const MENU_EDGE = 8;
const MENU_WIDTH = 220;

/**
 * The «⋯» of a table row or a card. Opens under its button — over it near the
 * bottom of the window — moves with the arrow keys, closes on Escape, on a
 * click outside, after a choice and when the page under it scrolls.
 *
 * The list is fixed to the window rather than to the row, so a card or a table
 * that clips its content (rounded corners, a sideways scroll) cannot cut it off.
 */
export function RowMenu({ label, items }: { label: string; items: readonly (MenuItem | false | null | undefined)[] }) {
  const [place, setPlace] = useState<MenuPlace | null>(null);
  const open = place !== null;
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const visible = useMemo(() => items.filter((item): item is MenuItem => Boolean(item)), [items]);

  useEffect(() => {
    if (!open) return;
    const close = () => setPlace(null);
    const onPointer = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) close(); };
    const onKey = (event: KeyboardEvent) => {
      const options = [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [])];
      const index = options.indexOf(document.activeElement as HTMLElement);
      if (event.key === "Escape") { event.preventDefault(); close(); button.current?.focus(); }
      else if (event.key === "ArrowDown") { event.preventDefault(); options[(index + 1) % options.length]?.focus(); }
      else if (event.key === "ArrowUp") { event.preventDefault(); options[(index - 1 + options.length) % options.length]?.focus(); }
      else if (event.key === "Tab") close();
    };
    // Fixed to the window, the list would stay behind when the row moves; it closes instead.
    const onScroll = (event: Event) => { if (!list.current?.contains(event.target as Node)) close(); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    list.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  if (!visible.length) return null;
  const toggle = () => {
    const rect = button.current?.getBoundingClientRect();
    if (open || !rect) { setPlace(null); return; }
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    // Under the button if it fits, otherwise over it — whichever side has more room.
    const needed = 42 * visible.length + 14;
    const below = height - rect.bottom - MENU_GAP - MENU_EDGE;
    const over = rect.top - MENU_GAP - MENU_EDGE;
    const down = below >= needed || below >= over;
    // Its right edge on the button's, unless that would push it off the left of the window.
    const horizontal = rect.right - MENU_WIDTH < MENU_EDGE ? { left: Math.max(rect.left, MENU_EDGE) } : { right: Math.max(width - rect.right, MENU_EDGE) };
    setPlace({
      ...horizontal,
      ...(down ? { top: rect.bottom + MENU_GAP } : { bottom: height - rect.top + MENU_GAP }),
      maxHeight: Math.max(down ? below : over, 120),
    });
  };
  const choose = (item: MenuItem) => { setPlace(null); item.onSelect?.(); };

  return (
    <div className="cms-menu" ref={root} onClick={(event) => event.stopPropagation()}>
      <button ref={button} type="button" className="cms-icon-button cms-icon-button--ghost" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
        <MoreHorizontal size={18} strokeWidth={2} />
      </button>
      {place && (
        <div ref={list} className="cms-menu__list" role="menu" aria-label={label} style={place}>
          {visible.map((item) => {
            const Icon = item.icon;
            const className = `cms-menu__item${item.tone === "danger" ? " is-danger" : ""}`;
            return item.href
              ? <a key={item.label} role="menuitem" className={className} href={withBasePath(item.href)} target={item.external ? "_blank" : undefined} rel={item.external ? "noopener noreferrer" : undefined} onClick={() => setPlace(null)}><Icon size={16} strokeWidth={2} />{item.label}</a>
              : <button key={item.label} type="button" role="menuitem" className={className} aria-disabled={item.disabled || undefined} disabled={item.disabled} onClick={() => choose(item)}><Icon size={16} strokeWidth={2} />{item.label}</button>;
          })}
        </div>
      )}
    </div>
  );
}

/** A card of the workspace with an optional head: title, note, actions. */
export function Card({ title, description, actions, children, className = "", bodyClassName = "" }: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`cms-card ${className}`.trim()}>
      {(title || actions) && (
        <header className="cms-card__head">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions && <div className="cms-card__actions">{actions}</div>}
        </header>
      )}
      <div className={`cms-card__body ${bodyClassName}`.trim()}>{children}</div>
    </section>
  );
}

/** A labelled field with a hint or an error under it. */
export function Field({ label, hint, error, children, wide = false, htmlFor }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; wide?: boolean; htmlFor?: string }) {
  return (
    <div className={`cms-field${error ? " has-error" : ""}${wide ? " is-wide" : ""}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <small className="cms-field__error" role="alert">{error}</small> : hint ? <small>{hint}</small> : null}
    </div>
  );
}
