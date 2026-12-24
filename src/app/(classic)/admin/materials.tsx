"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Briefcase, Compass, ExternalLink, Eye, EyeOff, FileText, Newspaper, Package, Pencil, Plus, Send, Trash2, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { parseBody } from "../../../site/cms-body";
import { insightRubrics, type InsightRubric } from "../../../site/insight-rubrics";
import { normaliseSlug } from "../../../site/lib/entry-slug";
import { ImageDrop, Thumb } from "./media";
import {
  collectionLabels, collectionPaths, formatNumber, formatWhen, pictureCollections, plural, publicHref,
  type CmsEntry, type MediaAsset,
} from "./types";
import { CloseButton, Dialog, EmptyState, EntryStatus, RowMenu, SearchField, Segmented, SkeletonRows, useConfirm } from "./ui";
import { withBasePath } from "../../../site/site-origin";

export const collectionIcons: Record<string, LucideIcon> = { direction: Compass, solution: Package, insight: Newspaper, career: Briefcase, page: FileText };

/** What a row's menu can do; the owner of the entries decides how. */
export type EntryActions = {
  edit: (entry: CmsEntry) => void;
  toggle: (entry: CmsEntry) => void;
  remove: (entry: CmsEntry) => void;
};

export type SortKey = "title" | "status" | "createdAt" | "updatedAt";
export type Sort = { key: SortKey; direction: "asc" | "desc" };

/** A list carries the card picture on its own; a whole material keeps it in its body. */
const entryImage = (entry: CmsEntry) => entry.image ?? (entry.body ? parseBody(entry.body).image : undefined);

function SortHeader({ label, column, sort, onSort }: { label: string; column: SortKey; sort?: Sort; onSort?: (key: SortKey) => void }) {
  if (!onSort) return <th scope="col">{label}</th>;
  const active = sort?.key === column;
  const Icon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className={`cms-sort${active ? " active" : ""}`} onClick={() => onSort(column)}>{label}<Icon size={13} strokeWidth={2} aria-hidden="true" /></button>
    </th>
  );
}

/**
 * Materials as rows: a picture or the collection's icon, the title, the
 * status and the dates, and a menu with what can be done to the row now — a
 * draft has no page to open, a published entry is unpublished rather than
 * published again.
 */
export function ContentTable({ entries, loading, actions, showSection = false, compact = false, sort, onSort, emptyText }: {
  entries: readonly CmsEntry[];
  loading?: boolean;
  actions: EntryActions;
  showSection?: boolean;
  compact?: boolean;
  sort?: Sort;
  onSort?: (key: SortKey) => void;
  emptyText?: string;
}) {
  if (loading && !entries.length) return <SkeletonRows rows={compact ? 4 : 6} />;
  if (!entries.length) return <p className="cms-muted cms-table-empty">{emptyText ?? "Материалов нет."}</p>;
  return (
    <div className="cms-table-wrap">
      <table className={`cms-table${compact ? " cms-table--compact" : ""}`}>
        <thead>
          <tr>
            <SortHeader label="Материал" column="title" sort={sort} onSort={onSort} />
            {showSection ? <th scope="col">Раздел</th> : <th scope="col" className="cms-col-slug">Адрес</th>}
            <SortHeader label="Статус" column="status" sort={sort} onSort={onSort} />
            {!compact && <SortHeader label="Создан" column="createdAt" sort={sort} onSort={onSort} />}
            <SortHeader label="Обновлён" column="updatedAt" sort={sort} onSort={onSort} />
            <th scope="col"><span className="sr-only">Действия</span></th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const Icon = collectionIcons[entry.collection] ?? FileText;
            const image = entryImage(entry);
            const href = publicHref(entry);
            return (
              <tr key={entry.id} onClick={() => actions.edit(entry)}>
                <td>
                  <div className="cms-cell-title">
                    <span className="cms-row-thumb">{image ? <Thumb asset={{ url: image, altText: "", filename: entry.title }} /> : <Icon size={18} strokeWidth={1.8} aria-hidden="true" />}</span>
                    <div>
                      <button type="button" className="cms-row-link" onClick={(event) => { event.stopPropagation(); actions.edit(entry); }}>{entry.title}</button>
                      <small>{entry.summary || "Без краткого описания"}</small>
                    </div>
                  </div>
                </td>
                {showSection
                  ? <td data-label="Раздел"><span className="cms-section-chip"><Icon size={15} strokeWidth={1.9} aria-hidden="true" />{collectionLabels[entry.collection] ?? entry.collection}</span></td>
                  : <td data-label="Адрес" className="cms-col-slug"><code>/{entry.slug}</code></td>}
                <td data-label="Статус"><EntryStatus status={entry.status} /></td>
                {!compact && <td data-label="Создан" className="cms-cell-muted">{formatWhen(entry.createdAt, false)}</td>}
                <td data-label="Обновлён" className="cms-cell-muted">{formatWhen(entry.updatedAt)}</td>
                <td className="cms-cell-actions">
                  <RowMenu label={`Действия: ${entry.title}`} items={[
                    { label: "Редактировать", icon: Pencil, onSelect: () => actions.edit(entry) },
                    href ? { label: "Открыть на сайте", icon: ExternalLink, href, external: true } : null,
                    entry.status === "published"
                      ? { label: "Снять с публикации", icon: EyeOff, onSelect: () => actions.toggle(entry) }
                      : { label: "Опубликовать", icon: Send, onSelect: () => actions.toggle(entry) },
                    { label: "Удалить", icon: Trash2, tone: "danger", onSelect: () => actions.remove(entry) },
                  ]} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const PAGE_SIZE = 20;
type StatusFilter = "all" | "published" | "draft";

const compare = (sort: Sort) => (a: CmsEntry, b: CmsEntry) => {
  const value = (entry: CmsEntry) => (sort.key === "title" ? entry.title.toLowerCase() : String(entry[sort.key] ?? ""));
  const result = value(a).localeCompare(value(b), "ru");
  return sort.direction === "asc" ? result : -result;
};

/** One collection's page: its materials with search, a status filter, sorting and pages. */
export function MaterialsView({ collection, entries, loading, actions, onCreate, initialStatus }: {
  collection: string;
  entries: readonly CmsEntry[];
  loading: boolean;
  actions: EntryActions;
  onCreate: () => void;
  initialStatus?: StatusFilter;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>(initialStatus ?? "all");
  const [sort, setSort] = useState<Sort>({ key: "updatedAt", direction: "desc" });
  const [page, setPage] = useState(0);
  const counts = useMemo(() => ({
    all: entries.length,
    published: entries.filter((entry) => entry.status === "published").length,
    draft: entries.filter((entry) => entry.status !== "published").length,
  }), [entries]);
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries
      .filter((entry) => status === "all" || (status === "published" ? entry.status === "published" : entry.status !== "published"))
      .filter((entry) => !needle || `${entry.title} ${entry.slug} ${entry.summary}`.toLowerCase().includes(needle))
      .sort(compare(sort));
  }, [entries, query, status, sort]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = shown.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);
  const label = collectionLabels[collection] ?? "Материал";
  const Icon = collectionIcons[collection] ?? FileText;
  const onSort = (key: SortKey) => setSort((previous) => ({ key, direction: previous.key === key && previous.direction === "desc" ? "asc" : key === "title" ? "asc" : "desc" }));
  const resetPage = <T,>(set: (value: T) => void) => (value: T) => { set(value); setPage(0); };

  return (
    <section className="cms-card cms-card--fill">
      <div className="cms-toolbar">
        <SearchField value={query} onChange={resetPage(setQuery)} placeholder="Поиск по названию, адресу, описанию" label="Поиск материалов" />
        <Segmented
          label="Статус"
          options={[
            { value: "all" as StatusFilter, label: <>Все <small>{formatNumber(counts.all)}</small></> },
            { value: "published" as StatusFilter, label: <>Опубликованные <small>{formatNumber(counts.published)}</small></> },
            { value: "draft" as StatusFilter, label: <>Черновики <small>{formatNumber(counts.draft)}</small></> },
          ]}
          value={status}
          onChange={resetPage(setStatus)}
        />
      </div>
      {!loading && !entries.length ? (
        <EmptyState icon={Icon} title="В разделе пока нет материалов" action={<button type="button" className="btn btn--lime btn--small" onClick={onCreate}><Plus size={16} strokeWidth={2} />Добавить: {label.toLowerCase()}</button>}>
          Черновик не виден посетителям, пока вы его не опубликуете.
        </EmptyState>
      ) : !loading && !shown.length ? (
        <EmptyState icon={Icon} title="Ничего не найдено" compact action={<button type="button" className="btn btn--small" onClick={() => { setQuery(""); setStatus("all"); }}><X size={15} strokeWidth={2} />Сбросить фильтры</button>} />
      ) : (
        <ContentTable entries={visible} loading={loading} actions={actions} sort={sort} onSort={onSort} />
      )}
      {pages > 1 && (
        <nav className="cms-pagination" aria-label="Страницы списка">
          <span className="cms-muted">{current * PAGE_SIZE + 1}–{Math.min(shown.length, (current + 1) * PAGE_SIZE)} из {formatNumber(shown.length)}</span>
          <button type="button" className="btn btn--small" disabled={current === 0} onClick={() => setPage(current - 1)}>Назад</button>
          <button type="button" className="btn btn--small" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Дальше</button>
        </nav>
      )}
    </section>
  );
}

/* --- the editor ---------------------------------------------------- */

export type EntryDraft = { collection: string; title: string; slug: string; summary: string; content: string; image: string; rubric: InsightRubric | "" };
export type SaveIntent = "draft" | "published";

const SUMMARY_MAX = 700;
const TITLE_MAX = 180;

function draftOf(entry: CmsEntry | null, collection: string): EntryDraft {
  const body = parseBody(entry?.body || {});
  return { collection: entry?.collection ?? collection, title: entry?.title ?? "", slug: entry?.slug ?? "", summary: entry?.summary ?? "", content: body.content, image: body.image ?? "", rubric: body.rubric ?? "" };
}

/** The text as the site prints it: a blank line starts a paragraph. */
function BodyPreview({ text }: { text: string }) {
  const paragraphs = text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  if (!paragraphs.length) return <p className="cms-muted">Основной текст пока пуст.</p>;
  return <div className="cms-body-preview">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>;
}

/**
 * A material in one form: its text in the main column; its section, address,
 * picture and search snippet beside it. Saving a draft and publishing are two
 * buttons, so publishing is never a side effect of a status left selected.
 */
export function MaterialEditor({ entry, collection, assets, onClose, onSave, onReloadAssets, onDelete, lockCollection }: {
  entry: CmsEntry | null;
  collection: string;
  assets: readonly MediaAsset[];
  onClose: () => void;
  /** Resolves to an error message, or null when it saved. */
  onSave: (draft: EntryDraft, intent: SaveIntent) => Promise<string | null>;
  onReloadAssets: () => Promise<void>;
  onDelete: (entry: CmsEntry) => void;
  /** Opened from a collection's page: the material belongs to it. */
  lockCollection: boolean;
}) {
  const confirm = useConfirm();
  const [initial] = useState(() => draftOf(entry, collection));
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState<SaveIntent | null>(null);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);
  const [tab, setTab] = useState<"text" | "preview">("text");
  const dirty = (Object.keys(initial) as (keyof EntryDraft)[]).some((key) => initial[key] !== draft[key]);
  const published = entry?.status === "published";
  const titleError = touched && !draft.title.trim() ? "Укажите заголовок" : "";
  const slug = normaliseSlug(draft.slug || draft.title);
  const path = collectionPaths[draft.collection];
  const hasPage = ["direction", "insight"].includes(draft.collection);
  const address = path ? (hasPage ? `${path}/${slug}` : path) : `/${slug}`;
  const set = <K extends keyof EntryDraft>(key: K, value: EntryDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  // Closing the tab or reloading drops what was typed, so the browser asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const close = async () => {
    if (saving) return;
    if (dirty && !(await confirm({ title: "Закрыть без сохранения?", message: "Изменения в этом материале пропадут.", confirmLabel: "Закрыть", tone: "danger" }))) return;
    onClose();
  };
  const save = async (intent: SaveIntent) => {
    setTouched(true);
    if (!draft.title.trim()) { setError("Укажите заголовок — без него материал не сохранится."); return; }
    if (published && intent === "draft" && !(await confirm({ title: "Снять с публикации?", message: "Материал пропадёт с сайта и останется черновиком в CMS.", confirmLabel: "Снять с публикации", tone: "danger" }))) return;
    setSaving(intent);
    setError("");
    const problem = await onSave(draft, intent);
    setSaving(null);
    if (problem) setError(problem);
  };
  const busy = saving !== null;

  return (
    <Dialog label={entry ? `Редактирование: ${entry.title}` : "Новый материал"} onClose={() => void close()} size="xl" className="cms-editor" initialFocus={false}>
      <form className="cms-editor__form" onSubmit={(event) => { event.preventDefault(); void save(published ? "published" : "draft"); }} noValidate>
        <header className="cms-editor__head">
          <div>
            <p className="cms-eyebrow">{entry ? "Редактирование" : "Новый материал"} · {collectionLabels[draft.collection] ?? draft.collection}</p>
            <h2>{draft.title.trim() || "Без названия"}</h2>
          </div>
          <EntryStatus status={entry?.status ?? "draft"} />
          <CloseButton onClick={() => void close()} />
        </header>

        <div className="cms-editor__body">
          <div className="cms-editor__main">
            <div className={`cms-field${titleError ? " has-error" : ""}`}>
              <label htmlFor="entry-title">Заголовок <span aria-hidden="true">*</span></label>
              <input id="entry-title" autoFocus value={draft.title} maxLength={TITLE_MAX} onChange={(event) => set("title", event.target.value)} onBlur={() => setTouched(true)} aria-invalid={Boolean(titleError)} aria-describedby="entry-title-note" />
              <small id="entry-title-note" className={titleError ? "cms-field__error" : ""}>{titleError || `${draft.title.length}/${TITLE_MAX} · заголовок страницы и карточки`}</small>
            </div>
            <div className="cms-field">
              <label htmlFor="entry-summary">Краткое описание</label>
              <textarea id="entry-summary" rows={3} value={draft.summary} maxLength={SUMMARY_MAX} onChange={(event) => set("summary", event.target.value)} />
              <small>{draft.summary.length}/{SUMMARY_MAX} · текст карточки и описание для поисковиков</small>
            </div>
            <div className="cms-field cms-field--body">
              <div className="cms-field__head">
                <label htmlFor="entry-body">Основной текст</label>
                <Segmented label="Режим" options={[{ value: "text" as const, label: "Текст" }, { value: "preview" as const, label: <><Eye size={14} strokeWidth={2} aria-hidden="true" />Просмотр</> }]} value={tab} onChange={setTab} />
              </div>
              {tab === "text"
                ? <textarea id="entry-body" value={draft.content} onChange={(event) => set("content", event.target.value)} placeholder="Пустая строка начинает новый абзац." />
                : <BodyPreview text={draft.content} />}
              <small>{plural(draft.content.split(/\n\s*\n/).filter((part) => part.trim()).length, "абзац", "абзаца", "абзацев")} · {formatNumber(draft.content.length)} знаков</small>
            </div>
          </div>

          <aside className="cms-editor__side">
            <div className="cms-field">
              <label htmlFor="entry-collection">Раздел</label>
              <select id="entry-collection" value={draft.collection} disabled={lockCollection} onChange={(event) => set("collection", event.target.value)}>
                <option value="direction">Направления</option>
                <option value="solution">Решения</option>
                <option value="insight">Инсайты</option>
                <option value="career">Вакансии</option>
                <option value="page">Страница</option>
              </select>
            </div>
            <div className="cms-field">
              <label htmlFor="entry-slug">Адрес страницы</label>
              <input id="entry-slug" value={draft.slug} onChange={(event) => set("slug", event.target.value)} placeholder={normaliseSlug(draft.title) || "заполнится из заголовка"} spellCheck={false} />
              <small>На сайте: <code>{address}</code>{published && draft.slug !== initial.slug ? " · старые ссылки перестанут работать" : ""}</small>
            </div>

            {draft.collection === "insight" && (
              <div className="cms-field">
                <label htmlFor="entry-rubric">Рубрика</label>
                <select id="entry-rubric" value={draft.rubric} onChange={(event) => set("rubric", event.target.value as EntryDraft["rubric"])}>
                  <option value="">Без рубрики</option>
                  {Object.entries(insightRubrics).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <small>Видна на карточке. Фильтр на странице «Новости» появляется, когда есть публикации в двух рубриках.</small>
              </div>
            )}

            {pictureCollections.has(draft.collection) && (
              <div className="cms-field">
                <span className="cms-field__label">Изображение карточки</span>
                <ImageDrop assets={assets} value={draft.image} onPick={(url) => set("image", url)} onUploaded={onReloadAssets} uploadAlt={draft.title} />
                {!draft.image && <small>Без изображения карточка выйдет без фото.</small>}
              </div>
            )}

            <div className="cms-field">
              <span className="cms-field__label">Так материал увидит поисковик</span>
              <div className="cms-snippet" aria-label="Предпросмотр в поиске">
                <small>7hills.kz{address}</small>
                <b>{draft.title.trim() || "Заголовок материала"}</b>
                <p>{draft.summary.trim() || "Краткое описание станет описанием страницы в поиске."}</p>
              </div>
            </div>

            {entry && (
              <dl className="cms-meta-list">
                <div><dt>Создан</dt><dd>{formatWhen(entry.createdAt)}</dd></div>
                <div><dt>Обновлён</dt><dd>{formatWhen(entry.updatedAt)}</dd></div>
                {entry.publishedAt && <div><dt>Опубликован</dt><dd>{formatWhen(entry.publishedAt)}</dd></div>}
              </dl>
            )}
          </aside>
        </div>

        <footer className="cms-dialog-actions">
          {error && <p className="cms-form-error" role="alert">{error}</p>}
          {entry && <button type="button" className="btn btn--danger-ghost" disabled={busy} onClick={() => onDelete(entry)}><Trash2 size={16} strokeWidth={2} />Удалить</button>}
          <span className="cms-dialog-actions__spacer" />
          {published && <a className="btn" href={withBasePath(publicHref(entry) ?? "/")} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} strokeWidth={2} />На сайте</a>}
          {published
            ? <button type="button" className="btn" disabled={busy} onClick={() => void save("draft")}>{saving === "draft" ? "Снимаем…" : "Снять с публикации"}</button>
            : <button type="button" className="btn" disabled={busy} onClick={() => void save("draft")}>{saving === "draft" ? "Сохраняем…" : "Сохранить черновик"}</button>}
          <button type="button" className="btn btn--lime" disabled={busy || (published && !dirty)} onClick={() => void save("published")}>
            {saving === "published" ? (published ? "Сохраняем…" : "Публикуем…") : published ? "Сохранить" : "Опубликовать"}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
