"use client";

import { Check, ChevronDown, ChevronLeft, ChevronRight, Copy, ExternalLink, Eye, FileWarning, ImageOff, ImagePlus, Images, LayoutGrid, List, Pencil, Trash2, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { IMAGE_ACCEPT, isImageType } from "../../../site/lib/media-types";
import { api, errorText, uploadMedia } from "./api";
import { formatSize, formatType, formatWhen, plural, type MediaAsset } from "./types";
import { CloseButton, Dialog, EmptyState, RowMenu, SearchField, Segmented, Skeleton, useConfirm, useToast } from "./ui";
import { withBasePath } from "../../../site/site-origin";

const MAX_BYTES = 12 * 1024 * 1024;

/** The absolute address of a file, for pasting elsewhere. */
const absolute = (url: string) => new URL(withBasePath(url), window.location.href).href;

/**
 * A picture of the library. A file whose object is gone from storage, or
 * which storage cannot serve right now, shows a marked placeholder instead of
 * an empty frame — the editor sees which file is broken.
 */
export function Thumb({ asset, eager = false }: { asset: Pick<MediaAsset, "url" | "altText" | "filename">; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="cms-thumb-missing" title="Файл недоступен в хранилище"><ImageOff size={20} strokeWidth={1.75} /><small>Файл недоступен</small></span>;
  return (
    // Served by /api/media from object storage; the optimiser would only proxy it again.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={withBasePath(asset.url)} alt={asset.altText || ""} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />
  );
}

/** Checks a file before it is sent, with the same rules as the server. */
function fileProblem(file: File) {
  if (!isImageType(file.type)) return `«${file.name}»: допустимы JPG, PNG, WebP и AVIF`;
  if (file.size > MAX_BYTES) return `«${file.name}» больше 12 МБ`;
  return "";
}

function useCopy() {
  const toast = useToast();
  const [copied, setCopied] = useState<number | null>(null);
  const copy = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(absolute(asset.url));
      setCopied(asset.id);
      setTimeout(() => setCopied((current) => (current === asset.id ? null : current)), 1600);
      toast("Ссылка скопирована", "info");
    } catch {
      toast("Браузер не дал скопировать ссылку — выделите её в карточке файла", "error");
    }
  };
  return [copied, copy] as const;
}

/** Drag-and-drop and the file picker, for one or several pictures. */
function Dropzone({ onFiles, busy, compact = false }: { onFiles: (files: File[]) => void; busy: string; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const drop = (event: DragEvent) => {
    event.preventDefault();
    // The library around it takes drops too; one upload per drop.
    event.stopPropagation();
    setOver(false);
    const files = [...event.dataTransfer.files];
    if (files.length) onFiles(files);
  };
  return (
    <div
      className={`cms-dropzone${over ? " is-over" : ""}${compact ? " is-compact" : ""}${busy ? " is-busy" : ""}`}
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <span aria-hidden="true"><Upload size={20} strokeWidth={1.9} /></span>
      <div>
        {/* Dragging is for a mouse; a phone only picks files. */}
        <b>{busy || <><span className="cms-dropzone__drag">Перетащите изображения сюда</span><span className="cms-dropzone__pick">Загрузите изображения</span></>}</b>
        <small>JPG, PNG, WebP или AVIF, до 12 МБ каждое</small>
      </div>
      <button type="button" className="btn btn--small" disabled={Boolean(busy)} onClick={() => input.current?.click()}>Выбрать файлы</button>
      <input ref={input} type="file" accept={IMAGE_ACCEPT} multiple hidden onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; if (files.length) onFiles(files); }} />
    </div>
  );
}

/** Uploads one by one, so a bad file stops neither the others nor the report. */
function useUploader(onDone: () => Promise<void>) {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const upload = async (files: File[]) => {
    const problems = files.map(fileProblem).filter(Boolean);
    const valid = files.filter((file) => !fileProblem(file));
    if (problems.length) toast(problems.join("; "), "error");
    let done = 0;
    for (const [index, file] of valid.entries()) {
      setBusy(valid.length > 1 ? `Загружаем ${index + 1} из ${valid.length}…` : `Загружаем «${file.name}»…`);
      try { await uploadMedia(file); done += 1; }
      catch (error) { toast(`«${file.name}»: ${errorText(error, "не удалось загрузить")}`, "error"); }
    }
    setBusy("");
    if (done) {
      await onDone();
      toast(done === 1 ? "Изображение загружено" : `Загружено: ${plural(done, "файл", "файла", "файлов")}`);
    }
  };
  return [busy, upload] as const;
}

/**
 * The picture's details and its alternative text, in a side panel. The arrows
 * step to the file before and after it in the library as it is shown — the
 * quick way through the pictures that still lack a description.
 */
function AssetDrawer({ asset, position, onClose, onSaved, onDelete, onStep, focusAlt }: {
  asset: MediaAsset;
  /** Where it stands among the files shown, for the arrows; null when it is filtered out. */
  position: { index: number; total: number } | null;
  onClose: () => void;
  onSaved: (alt: string) => void;
  onDelete: () => void;
  onStep: (delta: -1 | 1) => void;
  /** Opened to describe it: the cursor goes straight to the description. */
  focusAlt: boolean;
}) {
  const toast = useToast();
  const [alt, setAlt] = useState(asset.altText);
  const [saving, setSaving] = useState(false);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [, copy] = useCopy();
  const dirty = alt.trim() !== asset.altText;
  // A step away would drop the description being typed, so it waits for Save.
  const stepTitle = dirty ? "Сначала сохраните описание" : undefined;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Arrows inside a field move the cursor, not the file.
      if (dirty || (event.target instanceof Element && event.target.closest("input, textarea, select"))) return;
      if (event.key === "ArrowLeft") onStep(-1);
      else if (event.key === "ArrowRight") onStep(1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dirty, onStep]);
  const save = async () => {
    setSaving(true);
    try {
      const data = await api<{ altText: string }>("/api/admin/media", { method: "PATCH", json: { id: asset.id, alt } }, "Не удалось сохранить описание");
      onSaved(data.altText);
      toast("Описание сохранено");
    } catch (error) { toast(errorText(error, "Не удалось сохранить описание"), "error"); }
    finally { setSaving(false); }
  };
  return (
    <Dialog label={`Файл ${asset.filename}`} onClose={onClose} variant="drawer" size="md">
      <header className="cms-drawer__head">
        <div><p className="cms-eyebrow">Медиатека{position ? ` · ${position.index + 1} из ${position.total}` : ""}</p><h2 title={asset.filename}>{asset.filename}</h2></div>
        {position && position.total > 1 && (
          <div className="cms-drawer__steps">
            <button type="button" className="cms-icon-button cms-icon-button--ghost" onClick={() => onStep(-1)} disabled={dirty || position.index === 0} aria-label="Предыдущий файл" title={stepTitle ?? "Предыдущий файл (←)"}><ChevronLeft size={18} strokeWidth={2} /></button>
            <button type="button" className="cms-icon-button cms-icon-button--ghost" onClick={() => onStep(1)} disabled={dirty || position.index === position.total - 1} aria-label="Следующий файл" title={stepTitle ?? "Следующий файл (→)"}><ChevronRight size={18} strokeWidth={2} /></button>
          </div>
        )}
        <CloseButton onClick={onClose} />
      </header>
      <div className="cms-drawer__body">
        <figure className="cms-asset-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBasePath(asset.url)} alt={asset.altText || ""} onLoad={(event) => setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })} />
        </figure>
        <dl className="cms-meta-list">
          <div><dt>Формат</dt><dd>{formatType(asset.contentType)}</dd></div>
          <div><dt>Размер</dt><dd>{formatSize(asset.sizeBytes)}{size ? ` · ${size.width}×${size.height}` : ""}</dd></div>
          <div><dt>Загружен</dt><dd>{formatWhen(asset.createdAt)}</dd></div>
          {asset.createdBy && <div><dt>Кем</dt><dd>{asset.createdBy}</dd></div>}
          <div className="is-wide"><dt>Ссылка</dt><dd><code>{asset.url}</code><button type="button" className="cms-icon-button cms-icon-button--ghost" onClick={() => void copy(asset)} aria-label="Копировать ссылку" title="Копировать ссылку"><Copy size={15} strokeWidth={2} /></button></dd></div>
        </dl>
        <div className="cms-field">
          <label htmlFor={`alt-${asset.id}`}>Описание для доступности (alt)</label>
          <textarea id={`alt-${asset.id}`} data-autofocus={focusAlt || undefined} rows={3} maxLength={300} value={alt} onChange={(event) => setAlt(event.target.value)} placeholder="Что изображено — для незрячих посетителей и поисковиков" />
          <small>{alt.length}/300. Пустое описание — для чисто декоративных картинок.</small>
        </div>
      </div>
      <footer className="cms-drawer__actions">
        <button type="button" className="btn btn--danger-ghost" onClick={onDelete}><Trash2 size={16} strokeWidth={2} />Удалить</button>
        <a className="btn" href={withBasePath(asset.url)} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} strokeWidth={2} />Оригинал</a>
        <button type="button" className="btn btn--lime" disabled={!dirty || saving} onClick={() => void save()}>{saving ? "Сохраняем…" : "Сохранить"}</button>
      </footer>
    </Dialog>
  );
}

type View = "grid" | "list";
const VIEW_KEY = "seven-hills-cms-media-view";

type Sort = "new" | "old" | "name" | "size";
const sortLabels: Record<Sort, string> = { new: "Сначала новые", old: "Сначала старые", name: "По имени", size: "Сначала крупные" };
const byName = new Intl.Collator("ru", { numeric: true, sensitivity: "base" });
const sorters: Record<Sort, (a: MediaAsset, b: MediaAsset) => number> = {
  new: (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id,
  old: (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id,
  name: (a, b) => byName.compare(a.filename, b.filename),
  size: (a, b) => b.sizeBytes - a.sizeBytes,
};

export function MediaLibrary({ assets, state, reload, setAssets, incoming, onIncomingTaken, initialOpen }: {
  assets: MediaAsset[];
  state: "loading" | "ready" | "error";
  reload: () => Promise<void>;
  setAssets: (update: (current: MediaAsset[]) => MediaAsset[]) => void;
  /** Pictures chosen with «Загрузить» outside the library, waiting to be uploaded here. */
  incoming: File[] | null;
  onIncomingTaken: () => void;
  /** A file to open at once, chosen in the search. */
  initialOpen?: number;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  // Only ever rendered in the browser (the panel opens on the overview), so storage can be read at once.
  const [view, setView] = useState<View>(() => {
    try { return window.localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid"; } catch { return "grid"; }
  });
  const [sort, setSort] = useState<Sort>("new");
  const [noAlt, setNoAlt] = useState(false);
  const [open, setOpen] = useState<number | null>(initialOpen ?? null);
  const [describing, setDescribing] = useState(false);
  const show = (id: number, describe = false) => { setOpen(id); setDescribing(describe); };
  const [copied, copy] = useCopy();
  const [busy, upload] = useUploader(reload);
  // Taken once: the same choice must not upload twice, on a re-render or in Strict Mode.
  const taken = useRef<File[] | null>(null);
  useEffect(() => {
    if (!incoming || taken.current === incoming) return;
    taken.current = incoming;
    onIncomingTaken();
    void upload(incoming);
  }, [incoming, onIncomingTaken, upload]);

  const changeView = (next: View) => {
    setView(next);
    try { window.localStorage.setItem(VIEW_KEY, next); } catch { /* not remembered */ }
  };

  const types = useMemo(() => [...new Set(assets.map((asset) => formatType(asset.contentType)))].sort(), [assets]);
  const missingAlt = useMemo(() => assets.filter((asset) => !asset.altText).length, [assets]);
  // Once the last file is described the filter has nothing left to show, so it lets go.
  const onlyNoAlt = noAlt && missingAlt > 0;
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return assets.filter((asset) => (type === "all" || formatType(asset.contentType) === type)
      // The open file stays while it is being described, so the arrows still lead on from it.
      && (!onlyNoAlt || !asset.altText || asset.id === open)
      && (!needle || asset.filename.toLowerCase().includes(needle) || asset.altText.toLowerCase().includes(needle)))
      .sort(sorters[sort]);
  }, [assets, query, type, onlyNoAlt, sort, open]);
  const shownBytes = useMemo(() => shown.reduce((sum, asset) => sum + asset.sizeBytes, 0), [shown]);
  const opened = open === null ? null : assets.find((asset) => asset.id === open) ?? null;
  const openedIndex = opened ? shown.findIndex((asset) => asset.id === opened.id) : -1;
  const step = (delta: -1 | 1) => {
    const next = shown[openedIndex + delta];
    if (openedIndex >= 0 && next) show(next.id, describing);
  };

  const remove = async (asset: MediaAsset) => {
    const agreed = await confirm({ title: `Удалить «${asset.filename}»?`, message: "Файл удалится из хранилища. Если он стоит на странице сайта, CMS не даст его удалить и подскажет где.", confirmLabel: "Удалить", tone: "danger" });
    if (!agreed) return;
    try {
      await api("/api/admin/media", { method: "DELETE", json: { id: asset.id } }, "Не удалось удалить файл");
      setOpen(null);
      setAssets((current) => current.filter((item) => item.id !== asset.id));
      toast("Файл удалён");
    } catch (error) { toast(errorText(error, "Не удалось удалить файл"), "error"); }
  };

  const menu = (asset: MediaAsset) => (
    <RowMenu label={`Действия с файлом ${asset.filename}`} items={[
      { label: "Подробнее", icon: Eye, onSelect: () => show(asset.id) },
      { label: asset.altText ? "Изменить описание" : "Добавить описание", icon: Pencil, onSelect: () => show(asset.id, true) },
      { label: "Копировать ссылку", icon: Copy, onSelect: () => void copy(asset) },
      { label: "Открыть оригинал", icon: ExternalLink, href: asset.url, external: true },
      { label: "Удалить", icon: Trash2, tone: "danger", onSelect: () => void remove(asset) },
    ]} />
  );

  const viewOptions: { value: View; label: React.ReactNode; title: string }[] = [
    { value: "grid", label: <LayoutGrid size={16} strokeWidth={2} aria-label="Сеткой" />, title: "Сеткой" },
    { value: "list", label: <List size={16} strokeWidth={2} aria-label="Списком" />, title: "Списком" },
  ];
  const AltMark = ({ asset }: { asset: MediaAsset }) => (asset.altText ? null : <span className="cms-alt-missing" title="Нет описания для доступности"><FileWarning size={13} strokeWidth={2} />без описания</span>);

  return (
    <div className="cms-stack cms-fill">
      <section className="cms-card cms-card--fill cms-media" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const files = [...event.dataTransfer.files]; if (files.length) void upload(files); }}>
        <div className="cms-toolbar cms-media-toolbar">
          <SearchField value={query} onChange={setQuery} placeholder="Поиск по имени или описанию" label="Поиск файлов" />
          {types.length > 1 && <Segmented label="Формат" options={[{ value: "all", label: "Все" }, ...types.map((value) => ({ value, label: value }))]} value={type} onChange={setType} />}
          {missingAlt > 0 && (
            <button type="button" className={`btn btn--small cms-media-toolbar__noalt${onlyNoAlt ? " is-active" : ""}`} aria-pressed={onlyNoAlt} onClick={() => setNoAlt((value) => !value)} title="Файлы без описания для доступности">
              <FileWarning size={15} strokeWidth={2} />Без описания <b>{missingAlt}</b>
            </button>
          )}
          <span className="cms-toolbar__spacer" />
          <span className="cms-muted cms-media-toolbar__count">{plural(shown.length, "файл", "файла", "файлов")} · {formatSize(shownBytes)}</span>
          <label className="cms-select" title="Порядок файлов">
            <span className="sr-only">Порядок файлов</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
              {(Object.keys(sortLabels) as Sort[]).map((value) => <option key={value} value={value}>{sortLabels[value]}</option>)}
            </select>
            <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
          </label>
          <Segmented label="Вид" options={viewOptions} value={view} onChange={changeView} />
        </div>
        <Dropzone onFiles={(files) => void upload(files)} busy={busy} compact={assets.length > 0} />

        {state === "loading" && !assets.length ? (
          <div className="cms-media-grid">{Array.from({ length: 8 }, (_, index) => <div key={index} className="cms-media-card"><Skeleton height="100%" radius={0} className="cms-media-card__skeleton" /></div>)}</div>
        ) : state === "error" && !assets.length ? (
          <EmptyState icon={ImageOff} title="Медиатека недоступна" action={<button type="button" className="btn btn--small" onClick={() => void reload()}>Повторить</button>}>Не удалось получить список файлов. Проверьте соединение с базой.</EmptyState>
        ) : !assets.length ? (
          <EmptyState icon={Images} title="Медиатека пуста">Загрузите первое изображение — его можно будет поставить на карточку направления или на главную.</EmptyState>
        ) : !shown.length ? (
          <EmptyState icon={Images} title="Ничего не найдено" compact action={<button type="button" className="btn btn--small" onClick={() => { setQuery(""); setType("all"); setNoAlt(false); }}>Сбросить фильтры</button>} />
        ) : view === "grid" ? (
          <ul className="cms-media-grid">
            {shown.map((asset) => (
              <li key={asset.id} className="cms-media-card">
                <button type="button" className="cms-media-card__open" onClick={() => show(asset.id)} aria-label={`Открыть ${asset.filename}`}>
                  <Thumb asset={asset} />
                </button>
                <div className="cms-media-card__meta">
                  <b title={asset.filename}>{asset.filename}</b>
                  <small>{formatType(asset.contentType)} · {formatSize(asset.sizeBytes)}<AltMark asset={asset} /></small>
                </div>
                <div className="cms-media-card__actions">
                  <button type="button" className="cms-icon-button cms-icon-button--ghost" onClick={() => void copy(asset)} aria-label="Копировать ссылку" title="Копировать ссылку">{copied === asset.id ? <Check size={16} strokeWidth={2} /> : <Copy size={16} strokeWidth={2} />}</button>
                  {menu(asset)}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="cms-table-wrap">
            <table className="cms-table cms-table--media">
              <thead><tr><th scope="col">Файл</th><th scope="col">Формат</th><th scope="col">Размер</th><th scope="col">Описание</th><th scope="col">Загружен</th><th scope="col"><span className="sr-only">Действия</span></th></tr></thead>
              <tbody>
                {shown.map((asset) => (
                  <tr key={asset.id} onClick={() => show(asset.id)}>
                    <td><div className="cms-cell-title"><span className="cms-row-thumb"><Thumb asset={asset} /></span><div><button type="button" className="cms-row-link" onClick={(event) => { event.stopPropagation(); show(asset.id); }}>{asset.filename}</button></div></div></td>
                    <td data-label="Формат">{formatType(asset.contentType)}</td>
                    <td data-label="Размер">{formatSize(asset.sizeBytes)}</td>
                    <td data-label="Описание" className="cms-cell-muted">{asset.altText || <AltMark asset={asset} />}</td>
                    <td data-label="Загружен">{formatWhen(asset.createdAt)}</td>
                    <td className="cms-cell-actions">{menu(asset)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {opened && (
        <AssetDrawer
          key={opened.id}
          asset={opened}
          position={openedIndex >= 0 ? { index: openedIndex, total: shown.length } : null}
          focusAlt={describing}
          onStep={step}
          onClose={() => setOpen(null)}
          onSaved={(alt) => setAssets((current) => current.map((item) => (item.id === opened.id ? { ...item, altText: alt } : item)))}
          onDelete={() => void remove(opened)}
        />
      )}
    </div>
  );
}

/**
 * Choosing a picture for a material: the library as a grid to pick from, and
 * an upload that lands in the library and is picked at once.
 */
export function MediaPicker({ assets, value, onPick, onUploaded, uploadAlt, allowUpload = true }: {
  assets: readonly MediaAsset[];
  value: string;
  onPick: (url: string) => void;
  onUploaded: () => Promise<void>;
  uploadAlt: string;
  /** Off where the place beside it already takes uploads. */
  allowUpload?: boolean;
}) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const shown = assets.filter((asset) => !query || asset.filename.toLowerCase().includes(query.toLowerCase()) || asset.altText.toLowerCase().includes(query.toLowerCase()));
  const upload = async (file: File) => {
    const problem = fileProblem(file);
    if (problem) { toast(problem, "error"); return; }
    setBusy(true);
    try {
      const { url } = await uploadMedia(file, uploadAlt);
      onPick(url);
      await onUploaded();
      toast("Изображение загружено и выбрано");
    } catch (error) { toast(errorText(error, "Не удалось загрузить изображение"), "error"); }
    finally { setBusy(false); }
  };
  return (
    <div className="cms-picker">
      <div className="cms-picker__bar">
        <SearchField value={query} onChange={setQuery} placeholder="Найти в медиатеке" label="Поиск в медиатеке" />
        {allowUpload && <button type="button" className="btn btn--small" disabled={busy} onClick={() => input.current?.click()}><Upload size={15} strokeWidth={2} />{busy ? "Загружаем…" : "Загрузить"}</button>}
        <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void upload(file); }} />
      </div>
      {shown.length ? (
        <div className="cms-picker__grid" role="listbox" aria-label="Изображения медиатеки">
          {shown.map((asset) => (
            <button type="button" role="option" aria-selected={asset.url === value} key={asset.id} className={asset.url === value ? "active" : ""} onClick={() => onPick(asset.url)} title={asset.filename}>
              <Thumb asset={asset} />
              {asset.url === value && <span className="cms-picker__check" aria-hidden="true"><Check size={14} strokeWidth={2.5} /></span>}
            </button>
          ))}
        </div>
      ) : <p className="cms-muted">{assets.length ? "Ничего не найдено." : "Медиатека пока пуста — загрузите изображение кнопкой выше."}</p>}
    </div>
  );
}

/**
 * The picture of a material, chosen in place: the area itself is the control.
 * A click opens the file picker, a dropped picture is uploaded to the library
 * and put here at once; with a picture in place, either replaces it. A picture
 * already in the library is picked from the list under the area.
 */
export function ImageDrop({ assets, value, onPick, onUploaded, uploadAlt }: {
  assets: readonly MediaAsset[];
  value: string;
  onPick: (url: string) => void;
  onUploaded: () => Promise<void>;
  /** The description an uploaded picture gets: the material's title. */
  uploadAlt: string;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [library, setLibrary] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file || busy) return;
    const problem = fileProblem(file);
    if (problem) { toast(problem, "error"); return; }
    setBusy(true);
    try {
      const { url } = await uploadMedia(file, uploadAlt);
      onPick(url);
      setLibrary(false);
      await onUploaded();
      toast("Изображение загружено и поставлено на карточку");
    } catch (error) { toast(errorText(error, "Не удалось загрузить изображение"), "error"); }
    finally { setBusy(false); }
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void upload(event.dataTransfer.files[0]);
  };

  return (
    <div className="cms-image-drop">
      <div className={`cms-cover${value ? " has-image" : ""}${over ? " is-over" : ""}${busy ? " is-busy" : ""}`}>
        <button
          type="button"
          className="cms-cover__target"
          disabled={busy}
          onClick={() => input.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
          aria-label={value ? "Заменить изображение карточки: выберите файл или перетащите его сюда" : "Изображение карточки: выберите файл или перетащите его сюда"}
        >
          {value && <Thumb asset={{ url: value, altText: "", filename: uploadAlt }} />}
          <span className="cms-cover__hint">
            <ImagePlus size={22} strokeWidth={1.6} aria-hidden="true" />
            <b>{busy ? "Загружаем…" : value ? "Заменить изображение" : "Добавить изображение"}</b>
            {!busy && <small>Нажмите или перетащите файл · JPG, PNG, WebP, AVIF до 12 МБ</small>}
          </span>
        </button>
        {value && !busy && <button type="button" className="cms-icon-button cms-cover__remove" onClick={() => onPick("")} aria-label="Убрать изображение" title="Убрать изображение"><X size={16} strokeWidth={2} /></button>}
        <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void upload(file); }} />
      </div>
      {assets.length > 0 && <button type="button" className="cms-link" onClick={() => setLibrary((open) => !open)} aria-expanded={library}><Images size={14} strokeWidth={2} />{library ? "Скрыть медиатеку" : "Выбрать из медиатеки"}</button>}
      {library && <MediaPicker assets={assets} value={value} onPick={(url) => { onPick(url); setLibrary(false); }} onUploaded={onUploaded} uploadAlt={uploadAlt} allowUpload={false} />}
    </div>
  );
}
