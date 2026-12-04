"use client";

import { ChevronDown, ChevronUp, ExternalLink, FileText, ImagePlus, Languages, LayoutDashboard, LayoutList, Monitor, Package, Pencil, Plus, RotateCcw, Settings, Smartphone, Tablet, Trash2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isValidSlug, slugify } from "../../../site/sections/slug";
import { localeRegistry } from "../../../site/components/section/locale";
import { blockTitle, fieldLabel, groupTitle, isServiceField } from "./field-labels";
import { freeColumns, fullWidthFields } from "./grid";
import { IMAGE_ACCEPT } from "../../../site/lib/media-types";
import { errorText, uploadMedia } from "./api";
import { useCmsThemeScope } from "./cms-theme";
import { PREVIEW_DRAFT, PREVIEW_FOCUS, PREVIEW_READY } from "../../(site)/admin/preview/messages";
import { CommandPalette, Sidebar, Topbar, type AttentionItem, type NavItem, type PaletteGroup } from "./shell";
import { plural, type SectionBrand } from "./types";
import { CloseButton, CmsProviders, Dialog, Segmented, Skeleton, StatusBadge, useConfirm, useToast } from "./ui";
import "./cms.css";
import "./section-editor.css";
import { withBasePath } from "../../../site/site-origin";

type Field = {
  path: string;
  original: string;
  value: string;
  edited: boolean;
  /** Length in the language where this text is longest; see the shape rules. */
  longest: number;
  page: string;
  block: string;
  blockLabel: string;
  /** Position of the entry in its list, or −1 for a part of the page. */
  blockIndex: number;
  /** The entry or panel inside the block — one principle, one question — or "". */
  group: string;
  groupLabel: string;
  groupIndex: number;
  prefix: string;
};
type Page = { id: string; label: string; href: string };
type CollectionItem = { slug: string; name: string; custom: boolean; lines: Record<string, number> | null; image: string; ownImage: boolean };
/** A list the editor may add to, reorder and remove from — not just retype. */
type Collection = {
  page: string;
  prefix: string;
  noun: string;
  lists: readonly { id: string; label: string }[];
  card: { eyebrow: string; title: string; text: string };
  items: CollectionItem[];
  hidden: { slug: string; name: string }[];
};
type Block = { key: string; label: string; index: number; fields: Field[] };
/** A run of fields in the block form: the block's own texts, or one of its entries. */
type BlockPart = { key: string; title: string; fields: Field[]; labels?: string[] };
/** A place on a page that shows a picture outside the catalogue; see the registry. */
type Picture = { id: string; page: string; block: string; group: string; label: string; fallback: string; url: string };
type Payload = { locale: string; locales: string[]; pages: Page[]; collection: Collection | null; pictures: Picture[]; fields: Field[] };

export type { SectionBrand };

/** «Русский · RU»: the native name, with the code the site's own switcher shows. */
const languageName = (code: string) => {
  const entry = localeRegistry[code as keyof typeof localeRegistry];
  return entry ? `${entry.name} · ${entry.label}` : code.toUpperCase();
};

const pageIcon = (id: string) => (id === "home" ? LayoutDashboard : id === "common" ? Settings : FileText);

/**
 * The picture of a block, in the form that edits the block: what the page
 * shows now, and the controls to put another one there or take it back.
 * The same frame the card dialog shows a card's picture in.
 */
function PictureField({ picture, busy, onUpload, onReset }: {
  picture: Picture;
  busy: boolean;
  onUpload: (file: File) => void;
  onReset: () => void;
}) {
  const own = Boolean(picture.url);
  return (
    <div className="section-editor__image">
      <figure className="section-editor__image-frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={withBasePath(picture.url || picture.fallback)} alt="" />
      </figure>
      <div className="section-editor__image-actions">
        <span className="section-editor__image-label">{picture.label}</span>
        <label className={`btn btn--small${busy ? " is-busy" : ""}`}>
          <ImagePlus size={15} strokeWidth={2} />{own ? "Заменить" : "Загрузить свою"}
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onUpload(file);
            }}
          />
        </label>
        {own && <button type="button" className="btn btn--small" disabled={busy} onClick={onReset}>Вернуть исходную</button>}
        <small>
          {own
            ? "Своя картинка. Одна на все языки; появится на сайте сразу."
            : "Сейчас на сайте исходная картинка. Загрузите свою — JPG, PNG, WebP или AVIF, до 12 МБ."}
        </small>
      </div>
    </div>
  );
}

/** The texts that read as a block's heading, so its row can quote it; a list caption only failing that. */
const HEADINGS = [/\.(title|lines|statement|question)(\.\d+)?$/, /\.listTitle$/];

/**
 * The block form, part by part, in the order the page prints them: the
 * block's own texts, then each entry under its name.
 *
 * An entry of a single text — a menu item, a line of a list — is not worth a
 * heading of its own; a run of them is laid out as one form, each field named
 * after its entry.
 */
function partsOf(block: Block, withPictures: ReadonlySet<string> = new Set()): BlockPart[] {
  const grouped = new Map<string, Field[]>();
  for (const field of block.fields) {
    const list = grouped.get(field.group);
    if (list) list.push(field);
    else grouped.set(field.group, [field]);
  }
  const parts: BlockPart[] = [];
  for (const [key, fields] of grouped) {
    const first = fields[0];
    const title = key ? groupTitle({ key, index: first.groupIndex, label: first.groupLabel }) : "";
    // An entry with a picture keeps its own heading, where the picture is shown.
    if (key && fields.length === 1 && !withPictures.has(key)) {
      const last = parts.at(-1);
      if (last?.labels) { last.fields.push(first); last.labels.push(title); }
      else parts.push({ key, title: "", fields: [first], labels: [title] });
      continue;
    }
    parts.push({ key: key || "own", title, fields });
  }
  return parts;
}

/**
 * The shape of a field, from the longest translation of its text rather than
 * from the one on screen — so the form keeps its layout in every language.
 *
 * Up to a line's worth it shares a row with a neighbour; beyond that it takes
 * the row to itself; a text of several sentences gets a box.
 */
const ROW_THRESHOLD = 90;
const BOX_THRESHOLD = 120;
/** A text written over several lines keeps its line breaks, which only a box can hold. */
const multiline = (field: Field) => field.original.includes("\n");
const needsBox = (field: Field) => field.longest > BOX_THRESHOLD || multiline(field);
const widthsOf = (fields: readonly Field[]) =>
  fullWidthFields(fields.map((field) => ({ path: field.path, long: field.longest > ROW_THRESHOLD || multiline(field) })));

/**
 * One text of the dictionary, named the way the page names it.
 *
 * A text long enough to need a box of its own also needs the full width; the
 * short ones pair up two to a row, which is what keeps the form from turning
 * into a column of nearly empty fields.
 */
function FieldRow({ field, value, wide, label, onChange, onReset }: {
  field: Field;
  value: string;
  /** Decided for the block as a whole; see `fullWidthFields`. */
  wide: boolean;
  /** For a field that is an entry on its own: the entry's name. */
  label?: string;
  onChange: (next: string) => void;
  onReset: () => void;
}) {
  const edited = value !== field.original;
  const long = needsBox(field);
  return (
    <label className={`${edited ? "is-edited" : ""}${wide ? " is-wide" : ""}`}>
      <span>
        {label ?? fieldLabel(field)}
        {edited && <button type="button" title="Вернуть исходный текст" aria-label="Вернуть исходный текст" onClick={onReset}><RotateCcw size={12} strokeWidth={2} /></button>}
      </span>
      {long
        ? <textarea value={value} rows={multiline(field) && field.longest <= BOX_THRESHOLD ? 2 : undefined} className={multiline(field) && field.longest <= BOX_THRESHOLD ? "is-lines" : undefined} onChange={(event) => onChange(event.target.value)} />
        : <input value={value} onChange={(event) => onChange(event.target.value)} />}
    </label>
  );
}

type Device = "desktop" | "tablet" | "mobile";
const deviceWidths: Record<Device, number> = { desktop: 1440, tablet: 768, mobile: 390 };

/**
 * The page beside its blocks: a frame that renders the draft, at the width of
 * a desktop, a tablet or a phone, scaled to fit the panel. Nothing is saved to
 * show it — the frame takes the unsaved texts from this window.
 */
function PreviewPanel({ src, href, values, pictures, focus, unsaved, device, onDevice }: {
  src: string;
  href: string;
  values: Record<string, string>;
  pictures: Record<string, string>;
  focus: { block: string; text: string; at: number } | null;
  unsaved: number;
  /** Kept by the editor: the panel is remounted to reload the page, and the width must survive that. */
  device: Device;
  onDevice: (device: Device) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && (event.data as { type?: string } | null)?.type === PREVIEW_READY) setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // The draft follows the typing, a moment behind it.
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => frame.current?.contentWindow?.postMessage({ type: PREVIEW_DRAFT, values, pictures }, window.location.origin), 200);
    return () => clearTimeout(timer);
  }, [ready, values, pictures]);

  useEffect(() => {
    if (ready && focus) frame.current?.contentWindow?.postMessage({ type: PREVIEW_FOCUS, block: focus.block, text: focus.text }, window.location.origin);
  }, [ready, focus]);

  const width = deviceWidths[device];
  const scale = box.width ? Math.min(1, box.width / width) : 1;
  return (
    <section className="section-preview" aria-label="Предпросмотр страницы">
      <div className="section-preview__bar">
        <Segmented
          label="Ширина предпросмотра"
          options={[
            { value: "desktop" as Device, label: <Monitor size={16} strokeWidth={2} aria-label="Компьютер" />, title: "Компьютер, 1440 px" },
            { value: "tablet" as Device, label: <Tablet size={16} strokeWidth={2} aria-label="Планшет" />, title: "Планшет, 768 px" },
            { value: "mobile" as Device, label: <Smartphone size={16} strokeWidth={2} aria-label="Телефон" />, title: "Телефон, 390 px" },
          ]}
          value={device}
          onChange={onDevice}
        />
        <span className="section-preview__note">{unsaved ? <StatusBadge tone="warning">Черновик · не на сайте</StatusBadge> : <StatusBadge tone="success">Как на сайте</StatusBadge>}</span>
        <a className="cms-icon-button" href={withBasePath(href)} target="_blank" rel="noopener noreferrer" aria-label="Открыть страницу на сайте" title="Открыть страницу на сайте"><ExternalLink size={16} strokeWidth={2} /></a>
      </div>
      <div className="section-preview__stage" ref={stage}>
        {!ready && <div className="section-preview__loading"><Skeleton height="100%" radius={0} /></div>}
        <iframe
          ref={frame}
          src={withBasePath(src)}
          title="Предпросмотр страницы с несохранёнными правками"
          loading="lazy"
          style={{ width, height: box.height ? box.height / scale : "100%", transform: `scale(${scale})`, left: scale < 1 ? 0 : `calc(50% - ${width / 2}px)` }}
        />
      </div>
    </section>
  );
}

type EditorProps = {
  section: string;
  site: SectionBrand;
  displayName?: string;
  /** Rendered before the texts arrive, so the sidebar is never empty. */
  pages: readonly Page[];
  locales: readonly string[];
  /**
   * Inside another panel — the Kazakhstan CMS edits its homepage with this —
   * rather than as a panel of its own: no sidebar, no top bar, only the page's
   * toolbar, its blocks and the dialogs.
   */
  embedded?: boolean;
  /**
   * The page that renders a draft, beside the blocks. `{page}` and `{locale}`
   * in it stand for the open page and the language of the texts.
   */
  previewSrc?: string;
  /** How many texts are unsaved, for the menu of the panel around it. */
  onUnsavedChange?: (count: number) => void;
};

/**
 * The editor of one country section, and of the Kazakhstan homepage.
 *
 * On its own address it is a panel with the CMS shell: the pages of the site in
 * the sidebar, the language above them. Embedded, it is only the workspace.
 */
export function SectionAdminShell(props: EditorProps) {
  return props.embedded ? <SectionEditor {...props} /> : <CmsProviders><SectionEditor {...props} /></CmsProviders>;
}

/**
 * The workspace lists the blocks of whichever page is open, one row per part
 * of the page; a row opens into its form in place, and the page beside it —
 * where there is a preview — scrolls to that block and shows the draft.
 * Saving stores only what differs from the text in the repository.
 *
 * A page that owns a catalogue is shown as the catalogue itself: the same grid
 * of cards the site prints, so what an editor sees here is what a visitor sees
 * there. A card opens in a dialog for editing, and a new one is created in a
 * dialog of its own. Those buttons act at once, because the structure of the
 * list is shared by every language, while the texts around them stay a draft
 * until Save. A structural change therefore keeps the unsaved text: entries are
 * addressed by their slug, so moving or adding a card does not move anyone
 * else's words.
 *
 * The order of the blocks is the order of the page's code, so it is shown, not
 * changed: a reordered list here would not reorder the site.
 */
function SectionEditor({ section, site, displayName = "", pages, locales, embedded = false, previewSrc, onUnsavedChange }: EditorProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const [payload, setPayload] = useState<Payload | null>(null);
  const [locale, setLocale] = useState(locales[0] ?? "");
  const [activePage, setActivePage] = useState(pages[0]?.id ?? "");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  /** The block of the page open in place, by key. */
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ block: string; text: string; at: number } | null>(null);
  /** Counts the changes to the page's structure — a card, its order, a picture — so the preview reloads. */
  const [structure, setStructure] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  /** On a narrow screen the blocks and the preview take turns; see `.section-editor__panes`. */
  const [pane, setPane] = useState<"blocks" | "preview">("blocks");

  const fetchLocale = useCallback(async (target: string): Promise<Payload> => {
    const query = target ? `?section=${section}&locale=${target}` : `?section=${section}`;
    const response = await fetch(withBasePath(`/api/admin/sections${query}`));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }, [section]);

  /** `keepDraft` is for reloads that follow a structural change, not a language switch. */
  const apply = useCallback((data: Payload, keepDraft = false) => {
    setPayload(data);
    setLocale(data.locale);
    setDraft((current) => {
      const next = Object.fromEntries(data.fields.map((field) => [field.path, field.value]));
      if (!keepDraft) return next;
      for (const [path, value] of Object.entries(current)) if (path in next) next[path] = value;
      return next;
    });
    setActivePage((current) => (data.pages.some((page) => page.id === current) ? current : data.pages[0]?.id ?? ""));
  }, []);

  /** Used by the language select and after a save; the first load has its own. */
  const load = useCallback(async (target: string, keepDraft = false) => {
    setLoading(true);
    try { apply(await fetchLocale(target), keepDraft); setFailed(false); }
    catch { toast("Не удалось загрузить тексты раздела", "error"); }
    finally { setLoading(false); }
  }, [apply, fetchLocale, toast]);

  useEffect(() => {
    let current = true;
    void (async () => {
      try {
        const data = await fetchLocale("");
        if (current) apply(data);
      } catch {
        if (current) setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    })();
    return () => { current = false; };
  }, [apply, fetchLocale]);

  /**
   * Unsaved edits, counted against what is stored rather than against the text
   * in the repository: a saved override is not pending work. (Whether a field
   * differs from the repository is shown on the field itself.)
   */
  const unsaved = useCallback((field: Field) => (draft[field.path] ?? field.value) !== field.value, [draft]);
  const changedByPage = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const field of payload?.fields ?? []) {
      if (unsaved(field)) counts[field.page] = (counts[field.page] ?? 0) + 1;
    }
    return counts;
  }, [payload, unsaved]);

  /**
   * The blocks of the open page, in the order they first appear.
   *
   * A block need not be contiguous in the dictionary — a caption kept with its
   * list may stand anywhere on the page. Collecting into a map rather than
   * appending to the last block keeps one block one row — and keeps React's
   * keys unique.
   */
  const blocks = useMemo(() => {
    const grouped = new Map<string, Block>();
    for (const field of payload?.fields ?? []) {
      if (field.page !== activePage || isServiceField(field.path)) continue;
      const existing = grouped.get(field.block);
      if (existing) existing.fields.push(field);
      else grouped.set(field.block, { key: field.block, label: field.blockLabel, index: field.blockIndex, fields: [field] });
    }
    return [...grouped.values()];
  }, [payload, activePage]);

  const save = async () => {
    setSaving(true);
    try {
      const response = await fetch(withBasePath("/api/admin/sections"), {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ section, locale, values: draft }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Не удалось сохранить тексты");
      await load(locale);
      toast(data.changed ? `Сохранено и опубликовано. Изменённых текстов: ${data.changed}` : "Тексты возвращены к исходным");
      return true;
    } catch (error) {
      toast(error instanceof Error ? error.message : "Не удалось сохранить тексты", "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  /** Adding, removing, reordering: one language-neutral change, applied at once. */
  const changeList = async (body: Record<string, unknown>, done: string) => {
    setBusy(true);
    try {
      const response = await fetch(withBasePath("/api/admin/sections/catalogue"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ section, ...body }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Не удалось изменить список");
      await load(locale, true);
      setStructure((value) => value + 1);
      toast(done);
      return true;
    } catch (error) {
      toast(error instanceof Error ? error.message : "Не удалось изменить список", "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const page = (payload?.pages ?? pages).find((item) => item.id === activePage);
  const totalChanged = Object.values(changedByPage).reduce((sum, count) => sum + count, 0);

  useEffect(() => { onUnsavedChange?.(totalChanged); }, [onUnsavedChange, totalChanged]);

  // Leaving the page drops the draft, so the browser asks first.
  useEffect(() => {
    if (!totalChanged) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [totalChanged]);

  /** Texts are per language, so switching drops the draft of this one — after asking. */
  const switchLocale = async (target: string) => {
    if (target === locale) return;
    if (totalChanged && !(await confirm({ title: "Переключить язык?", message: `Несохранённые изменения (${totalChanged}) на языке ${locale.toUpperCase()} пропадут.`, confirmLabel: "Переключить", tone: "danger" }))) return;
    void load(target);
  };
  const discard = async () => {
    if (!(await confirm({ title: "Отменить несохранённые правки?", message: `Изменений: ${totalChanged}. Тексты вернутся к сохранённым.`, confirmLabel: "Отменить правки", tone: "danger" }))) return;
    setDraft(Object.fromEntries((payload?.fields ?? []).map((field) => [field.path, field.value])));
  };
  const collection = payload?.collection && payload.collection.page === activePage ? payload.collection : null;
  const slugValue = slugTouched ? newSlug : slugify(newName);
  const slugReady = isValidSlug(slugValue);

  const blockOf = (slug: string) => blocks.find((block) => block.key === `${collection?.prefix}.${slug}`);

  /**
   * The page as the editor reads it: its blocks in order, with the card grid
   * standing where the cards themselves stand on the page rather than at the
   * top. On a page that is nothing but a catalogue this is simply the grid.
   */
  const runs = useMemo(() => {
    const result: ({ kind: "grid" } | { kind: "rows"; blocks: Block[] })[] = [];
    let placed = false;
    for (const block of blocks) {
      if (collection && block.key.startsWith(`${collection.prefix}.`)) {
        if (!placed) { result.push({ kind: "grid" }); placed = true; }
        continue;
      }
      const last = result.at(-1);
      if (last?.kind === "rows") last.blocks.push(block);
      else result.push({ kind: "rows", blocks: [block] });
    }
    if (collection && !placed) result.push({ kind: "grid" });
    return result;
  }, [blocks, collection]);
  const titleOf = (block: Block) => blockTitle({ key: block.key, index: block.index, label: block.label, page: activePage });
  /** The block's heading as it reads now, draft included — what its row quotes. */
  const previewOf = (block: Block) => {
    const valueOf = (field: Field) => draft[field.path] ?? field.value;
    const heading = HEADINGS.map((pattern) => block.fields.find((field) => pattern.test(field.path))).find(Boolean);
    const family = heading?.path.replace(/\.\d+$/, "");
    const quoted = heading
      ? block.fields.filter((field) => field.path === family || field.path.replace(/\.\d+$/, "") === family)
      : block.fields.slice(0, 1);
    return quoted.map(valueOf).join(" ").trim();
  };
  /** The pictures of a block — of the block itself, or of one entry of it with `group`. */
  const picturesOf = (block: string, group?: string) => (payload?.pictures ?? []).filter(
    (picture) => picture.page === activePage && picture.block === block && (group === undefined || picture.group === group),
  );
  /** Applied at once and in every language, as a card's picture is. */
  const pictureField = (picture: Picture) => (
    <PictureField
      key={picture.id}
      picture={picture}
      busy={busy}
      onUpload={(file) => void uploadImage(file, picture.label, (url) => changeList({ action: "picture", picture: picture.id, url }, "Картинка обновлена"))}
      onReset={() => void changeList({ action: "picture", picture: picture.id, url: "" }, "Вернули исходную картинку")}
    />
  );

  /** What the card prints, live from the draft, so edits show up behind the dialog. */
  const cardText = (slug: string, field: string) => {
    const path = `${collection?.prefix}.${slug}.${field}`;
    return draft[path] ?? payload?.fields.find((item) => item.path === path)?.value ?? "";
  };
  const changesIn = (slug: string) => (blockOf(slug)?.fields ?? []).filter(unsaved).length;

  const closeNew = () => {
    setAdding(false);
    setNewName("");
    setNewSlug("");
    setSlugTouched(false);
  };

  const submitNew = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!collection || !slugReady || !newName.trim()) return;
    const created = await changeList(
      { action: "add", name: newName.trim(), slug: slugValue },
      `Карточка добавлена. Заполните её тексты — на каждом из языков: ${(payload?.locales ?? locales).join(", ").toUpperCase()}`,
    );
    if (!created) return;
    closeNew();
    // Straight into the card that was just made: it is empty and needs writing.
    setEditing(slugValue);
  };

  /** Into the CMS media store, then onto the card. */
  const uploadImage = async (file: File, alt: string, place: (url: string) => Promise<boolean>) => {
    setBusy(true);
    try {
      const { url } = await uploadMedia(file, alt);
      await place(url);
    } catch (error) {
      toast(errorText(error, "Не удалось загрузить изображение"), "error");
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (item: CollectionItem) => {
    const agreed = await confirm(item.custom
      ? { title: `Удалить «${item.name}»?`, message: "Карточка была создана здесь, вернуть её будет нельзя.", confirmLabel: "Удалить", tone: "danger" }
      : { title: `Убрать «${item.name}» с сайта?`, message: "Карточка есть в коде, поэтому её можно будет вернуть.", confirmLabel: "Скрыть", tone: "danger" });
    if (!agreed) return;
    const done = await changeList({ action: "remove", slug: item.slug }, item.custom ? "Карточка удалена" : "Карточка скрыта с сайта");
    if (done) setEditing((current) => (current === item.slug ? null : current));
  };

  const editField = (path: string, value: string) => setDraft((current) => ({ ...current, [path]: value }));
  const editingItem = editing ? collection?.items.find((item) => item.slug === editing) ?? null : null;
  const editingBlock = editing ? blockOf(editing) : undefined;
  const toggleBlock = (key: string) => {
    setOpenBlock((current) => (current === key ? null : key));
    const block = blocks.find((item) => item.key === key);
    // A counter, not a clock: the same block asked twice still scrolls the preview again.
    setFocus((current) => ({ block: key, text: block ? previewOf(block) : "", at: (current?.at ?? 0) + 1 }));
  };

  /** The fields of a block, part by part, with the pictures where they stand. */
  const blockForm = (block: Block) => (
    <>
      {picturesOf(block.key, "").map(pictureField)}
      {partsOf(block, new Set(picturesOf(block.key).map((picture) => picture.group).filter(Boolean))).map((part) => {
        const fields = (
          <div className="section-editor__dialog-fields">
            {widthsOf(part.fields).map((wide, index) => {
              const field = part.fields[index];
              return (
                <FieldRow
                  key={field.path}
                  field={field}
                  value={draft[field.path] ?? field.value}
                  wide={wide}
                  label={part.labels?.[index]}
                  onChange={(next) => editField(field.path, next)}
                  onReset={() => editField(field.path, field.original)}
                />
              );
            })}
          </div>
        );
        return part.title
          ? <fieldset className="section-editor__group" key={part.key}><legend>{part.title}</legend>{picturesOf(block.key, part.key).map(pictureField)}{fields}</fieldset>
          : <div key={part.key}>{fields}</div>;
      })}
    </>
  );

  /** The cards of the page's list, as the site prints them. */
  const cardGrid = collection && (
    <>
      {collection.hidden.length > 0 && (
        <div className="section-editor__hidden">
          <span>Скрыты:</span>
          {collection.hidden.map((item) => (
            <button key={item.slug} type="button" disabled={busy} onClick={() => void changeList({ action: "restore", slug: item.slug }, "Карточка снова на сайте")}>
              <Undo2 size={13} strokeWidth={2} />{item.name}
            </button>
          ))}
        </div>
      )}

      <div className="catalog-grid section-editor__grid">
        {collection.items.map((item, index) => {
          const changes = changesIn(item.slug);
          return (
            <article
              key={item.slug}
              className="catalog-card section-editor__card"
              onClick={() => setEditing(item.slug)}
              aria-label={`Редактировать карточку ${item.name}`}
              /* The camera's autofocus box locks onto what the
                 pointer aims at. A card is clickable, so it is a
                 subject; without this it only locks onto the small
                 buttons inside and drifts across the card itself. */
              data-focus-lock
            >
              <figure className="section-editor__thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={withBasePath(item.image)} alt="" />
              </figure>
              <span>{String(index + 1).padStart(2, "0")}{item.custom && <em> · добавлена здесь</em>}</span>
              <i>{cardText(item.slug, collection.card.eyebrow) || "подзаголовок не заполнен"}</i>
              <h2>{cardText(item.slug, collection.card.title) || item.name}</h2>
              <p>{cardText(item.slug, collection.card.text) || "Описание не заполнено."}</p>
              {changes > 0 && <u>{changes} несохранённых</u>}
              <div className="section-editor__card-bar" onClick={(event) => event.stopPropagation()}>
                <button type="button" title="Переместить выше" aria-label="Переместить выше" disabled={busy || index === 0} onClick={() => void changeList({ action: "move", slug: item.slug, delta: -1 }, "Порядок изменён")}>
                  <ChevronUp size={15} strokeWidth={2} />
                </button>
                <button type="button" title="Переместить ниже" aria-label="Переместить ниже" disabled={busy || index === collection.items.length - 1} onClick={() => void changeList({ action: "move", slug: item.slug, delta: 1 }, "Порядок изменён")}>
                  <ChevronDown size={15} strokeWidth={2} />
                </button>
                <button type="button" className="section-editor__edit" onClick={() => setEditing(item.slug)}>
                  <Pencil size={13} strokeWidth={2} />Редактировать
                </button>
                <button type="button" className="section-editor__remove" title={item.custom ? "Удалить" : "Скрыть с сайта"} aria-label={item.custom ? "Удалить" : "Скрыть с сайта"} disabled={busy} onClick={() => void removeItem(item)}>
                  <Trash2 size={14} strokeWidth={2} />
                </button>
              </div>
            </article>
          );
        })}
        <button
          type="button"
          // The tile takes whatever is left of the last row, so the
          // grid never ends on a gap.
          className={`catalog-card section-editor__new-card section-editor__new-card--${freeColumns(collection.items.length)}`}
          onClick={() => setAdding(true)}
          disabled={busy}
        >
          <Plus size={22} strokeWidth={1.5} />
          <b>Добавить {collection.noun}</b>
          <small>Появится на всех языках сразу</small>
        </button>
      </div>
    </>
  );

  /** A select, as on the section sites themselves; it sets the language of every page. */
  const languageSelect = (
    <label className="section-editor__locales">
      <span className="sr-only">Язык текстов</span>
      <select value={locale} onChange={(event) => void switchLocale(event.target.value)} disabled={saving || busy}>
        {(payload?.locales ?? locales).map((option) => (
          <option key={option} value={option}>{languageName(option)}</option>
        ))}
      </select>
      <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
    </label>
  );

  /**
   * Embedded in the main panel there is no page menu of the section's own, so a
   * section of several pages — the product pages — picks its page here. A page
   * with unsaved edits says so in its option.
   */
  const pageOptions = payload?.pages ?? pages;
  const pageSelect = embedded && pageOptions.length > 1 && (
    <label className="section-editor__locales section-editor__pages">
      <span className="sr-only">Страница</span>
      <select value={activePage} onChange={(event) => { setActivePage(event.target.value); setOpenBlock(null); }} disabled={saving}>
        {pageOptions.map((option) => (
          <option key={option.id} value={option.id}>{changedByPage[option.id] ? `${option.label} · не сохранено: ${changedByPage[option.id]}` : option.label}</option>
        ))}
      </select>
      <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
    </label>
  );

  const multilingual = (payload?.locales ?? locales).length > 1;
  const preview = Boolean(previewSrc && page);
  const previewUrl = previewSrc && page ? previewSrc.replace("{page}", encodeURIComponent(page.id)).replace("{locale}", encodeURIComponent(locale)) : "";
  const previewPictures = useMemo(
    () => Object.fromEntries((payload?.pictures ?? []).filter((picture) => picture.url).map((picture) => [picture.id, picture.url])),
    [payload],
  );

  /**
   * The page's toolbar and its blocks: what both the panel and an embedding show.
   *
   * It fills the height its shell gives it and does not scroll as a whole: the
   * toolbar stays put, the blocks scroll in their column and the preview takes
   * the rest of the height. On a narrow screen the two take turns.
   */
  const editorBody = (
    <div className={`section-editor is-${pane}`}>
      <div className="section-editor__head">
        <div className="section-editor__summary">
          {preview && (
            <span className="section-editor__panes">
              <Segmented label="Что показать" options={[{ value: "blocks" as const, label: "Блоки" }, { value: "preview" as const, label: "Предпросмотр" }]} value={pane} onChange={setPane} />
            </span>
          )}
          {pageSelect}
          {multilingual && languageSelect}
          <span className="cms-muted">
            {payload ? plural(blocks.length, "блок", "блока", "блоков") : "Загружаем…"}
            {multilingual ? "" : " · тексты сайта"}
          </span>
          {totalChanged > 0 && <StatusBadge tone="warning">Не сохранено: {totalChanged}</StatusBadge>}
        </div>
        <div className="section-editor__actions">
          {page && !preview && (
            <a className="btn btn--small" href={withBasePath(page.href)} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={15} strokeWidth={2} />Открыть страницу
            </a>
          )}
          {totalChanged > 0 && <button type="button" className="btn" onClick={() => void discard()} disabled={saving}>Отменить правки</button>}
          <button type="button" className="btn btn--lime" onClick={() => void save()} disabled={saving || loading || busy || !payload || !totalChanged} title="Изменения появятся на сайте сразу после сохранения">
            {saving ? "Сохраняем…" : "Сохранить и опубликовать"}
          </button>
        </div>
      </div>

      {!payload
        ? <section className="cms-card">{loading ? <div className="section-editor__skeleton">{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} height={64} radius={12} />)}</div> : <p className="cms-muted">{failed ? "Тексты раздела недоступны. Обновите страницу позже." : "Тексты раздела недоступны."}</p>}</section>
        : (
          <div className={`section-editor__workspace${preview ? " has-preview" : ""}`}>
            <div className="section-editor__page">
              {runs.map((run) => run.kind === "grid"
                ? <section className="cms-card section-editor__cards" key="cards">{cardGrid}</section>
                : (
                  <section className="section-editor__rows" key={run.blocks[0].key} aria-label="Блоки страницы">
                    {run.blocks.map((block, position) => {
                      const pending = block.fields.filter(unsaved).length;
                      const pictures = picturesOf(block.key);
                      const ownPictures = pictures.filter((picture) => picture.url).length;
                      const changed = ownPictures > 0 || block.fields.some((field) => field.value !== field.original);
                      const entries = new Set(block.fields.map((field) => field.group).filter(Boolean)).size;
                      const open = openBlock === block.key;
                      const thumb = pictures[0];
                      return (
                        <article key={block.key} className={`section-block${open ? " is-open" : ""}${pending ? " is-pending" : ""}`}>
                          <button type="button" className="section-block__head" aria-expanded={open} aria-controls={`block-${block.key}`} onClick={() => toggleBlock(block.key)}>
                            <span className="section-block__index" aria-hidden="true">{String(position + 1).padStart(2, "0")}</span>
                            {thumb && (
                              <span className="section-block__thumb" aria-hidden="true">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={withBasePath(thumb.url || thumb.fallback)} alt="" loading="lazy" />
                              </span>
                            )}
                            <span className="section-block__text">
                              <b>{titleOf(block)}</b>
                              <small>{previewOf(block) || "Текст не заполнен"}</small>
                              <em>{plural(block.fields.length, "текст", "текста", "текстов")}{entries > 1 ? ` · ${plural(entries, "пункт", "пункта", "пунктов")}` : ""}{pictures.length ? ` · ${plural(pictures.length, "картинка", "картинки", "картинок")}${ownPictures ? `, своих: ${ownPictures}` : ""}` : ""}</em>
                            </span>
                            <StatusBadge tone={pending ? "warning" : changed ? "accent" : "neutral"}>
                              {pending ? `Не сохранено: ${pending}` : changed ? "Изменён в CMS" : "Исходный текст"}
                            </StatusBadge>
                            <ChevronDown className="section-block__chevron" size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                          {open && (
                            <div className="section-block__form" id={`block-${block.key}`}>
                              {blockForm(block)}
                              <div className="section-block__actions">
                                <button type="button" className="btn btn--small" onClick={() => setOpenBlock(null)}>Свернуть</button>
                                <button type="button" className="btn btn--lime btn--small" onClick={() => void save()} disabled={saving || busy || !totalChanged}>{saving ? "Сохраняем…" : "Сохранить и опубликовать"}</button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </section>
                ))}
            </div>
            {preview && page && <PreviewPanel key={`${previewUrl}#${structure}`} src={previewUrl} href={page.href} values={draft} pictures={previewPictures} focus={focus} unsaved={totalChanged} device={device} onDevice={setDevice} />}
          </div>
        )}
    </div>
  );

  /** The two dialogs of the catalogue: a new card, and a card's texts. */
  const editorOverlays = (
    <>
      {adding && collection && (
        <Dialog label={`Новый ${collection.noun}`} onClose={closeNew} size="md" className="section-editor__dialog" initialFocus={false}>
          <form onSubmit={submitNew} className="section-editor__new">
            <header className="cms-drawer__head">
              <div><p className="cms-eyebrow">Новая карточка</p><h2>Добавить {collection.noun}</h2></div>
              <CloseButton onClick={closeNew} />
            </header>
            <div className="cms-form-grid">
              <label className="cms-field"><span className="cms-field__label">Название</span><input autoFocus value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="Например, ALTAIR" /></label>
              <label className="cms-field">
                <span className="cms-field__label">Адрес страницы</span>
                <input value={slugValue} onChange={(event) => { setSlugTouched(true); setNewSlug(event.target.value); }} placeholder="altair" />
              </label>
            </div>
            <p className="section-editor__hint">
              {slugReady || !slugValue
                ? <>Страница откроется по адресу {page?.href}/{slugValue || "…"}</>
                : <>Адрес — латиница, цифры и дефисы, начиная с буквы.</>}
            </p>
            <div className="cms-drawer__actions">
              <button className="btn" type="button" onClick={closeNew}>Отмена</button>
              <button className="btn btn--lime" type="submit" disabled={busy || !slugReady || !newName.trim()}>
                {busy ? "Создаём…" : "Создать карточку"}
              </button>
            </div>
          </form>
        </Dialog>
      )}

      {editing && editingBlock && collection && (
        <Dialog label={`Карточка ${editingItem?.name ?? ""}`} onClose={() => setEditing(null)} size="xl" className="section-editor__dialog section-editor__dialog--card">
          <form onSubmit={(event) => { event.preventDefault(); void save().then((done) => { if (done) setEditing(null); }); }}>
            <div className="section-editor__dialog-head">
              <p className="cms-eyebrow">Карточка · язык {locale.toUpperCase()}</p>
              <h2>{cardText(editing, collection.card.title) || editingItem?.name}</h2>
              <CloseButton onClick={() => setEditing(null)} />
            </div>

            <div className="section-editor__dialog-body">
              <div className="section-editor__image">
                <figure className="section-editor__image-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {editingItem && <img src={withBasePath(editingItem.image)} alt="" />}
                </figure>
                <div className="section-editor__image-actions">
                  <label className={`btn btn--small${busy ? " is-busy" : ""}`}>
                    <ImagePlus size={15} strokeWidth={2} />{editingItem?.ownImage ? "Заменить" : "Загрузить свою"}
                    <input
                      type="file"
                      accept={IMAGE_ACCEPT}
                      disabled={busy}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) void uploadImage(file, editingItem?.name ?? editing, (url) => changeList({ action: "image", slug: editing, url }, "Изображение обновлено"));
                      }}
                    />
                  </label>
                  {editingItem?.ownImage && (
                    <button type="button" className="btn btn--small" disabled={busy} onClick={() => void changeList({ action: "image", slug: editing, url: "" }, "Вернули общую картинку")}>
                      Вернуть общую
                    </button>
                  )}
                  <small>
                    {editingItem?.ownImage
                      ? "Своя картинка. Одна на все языки; показывается в сетке продуктов на главной."
                      : "Сейчас берётся из общей библиотеки раздела. Загрузите свою — JPG, PNG, WebP или AVIF, до 12 МБ."}
                  </small>
                </div>
              </div>

              {editingItem?.custom && (
                <div className="section-editor__bullets-bar">
                  {collection.lists.map((list) => (
                    <span className="section-editor__bullets" key={list.id}>
                      {list.label}
                      <button type="button" title="Убрать пункт" aria-label={`${list.label}: убрать пункт`} disabled={busy || (editingItem.lines?.[list.id] ?? 0) === 0} onClick={() => void changeList({ action: "bullets", slug: editing, list: list.id, delta: -1 }, "Пункт убран")}>−</button>
                      <b>{editingItem.lines?.[list.id] ?? 0}</b>
                      <button type="button" title="Добавить пункт" aria-label={`${list.label}: добавить пункт`} disabled={busy} onClick={() => void changeList({ action: "bullets", slug: editing, list: list.id, delta: 1 }, "Пункт добавлен")}>+</button>
                    </span>
                  ))}
                </div>
              )}

              <div className="section-editor__dialog-fields">
                {widthsOf(editingBlock.fields).map((wide, index) => {
                  const field = editingBlock.fields[index];
                  return (
                    <FieldRow
                      key={field.path}
                      field={field}
                      value={draft[field.path] ?? field.value}
                      wide={wide}
                      onChange={(next) => editField(field.path, next)}
                      onReset={() => editField(field.path, field.original)}
                    />
                  );
                })}
              </div>
            </div>

            <div className="section-editor__dialog-actions">
              <button type="button" className="btn btn--danger-ghost" disabled={busy} onClick={() => editingItem && void removeItem(editingItem)}>
                <Trash2 size={14} strokeWidth={2} />{editingItem?.custom ? "Удалить карточку" : "Скрыть с сайта"}
              </button>
              <span className="cms-dialog-actions__spacer" />
              <button className="btn" type="button" onClick={() => setEditing(null)}>Закрыть</button>
              <button className="btn btn--lime" type="submit" disabled={saving || busy}>{saving ? "Сохраняем…" : "Сохранить и опубликовать"}</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );

  if (embedded) return <div className="section-editor--embedded">{editorBody}{editorOverlays}</div>;

  /** Search in the panel: the pages, every block of them, the cards and the languages. */
  const paletteGroups: PaletteGroup[] = (() => {
    const allPages = payload?.pages ?? pages;
    const pageLabel = (id: string) => allPages.find((item) => item.id === id)?.label ?? id;
    const seen = new Map<string, { page: string; block: string; label: string; index: number; text: string }>();
    for (const field of payload?.fields ?? []) {
      if (isServiceField(field.path)) continue;
      const key = `${field.page}|${field.block}`;
      const known = seen.get(key);
      if (known) { if (known.text.length < 80) known.text = `${known.text} ${draft[field.path] ?? field.value}`; continue; }
      seen.set(key, { page: field.page, block: field.block, label: field.blockLabel, index: field.blockIndex, text: draft[field.path] ?? field.value });
    }
    const cardPrefix = payload?.collection ? `${payload.collection.prefix}.` : null;
    const blockItems = [...seen.values()].filter((item) => !cardPrefix || !item.block.startsWith(cardPrefix)).map((item) => ({
      id: `block-${item.page}-${item.block}`,
      label: blockTitle({ key: item.block, index: item.index, label: item.label, page: item.page }),
      hint: pageLabel(item.page),
      icon: LayoutList,
      keywords: item.text,
      onSelect: () => {
        setActivePage(item.page);
        setOpenBlock(item.block);
        setFocus((current) => ({ block: item.block, text: item.text, at: (current?.at ?? 0) + 1 }));
      },
    }));
    const cardItems = (payload?.collection?.items ?? []).map((item) => ({
      id: `card-${item.slug}`,
      label: item.name,
      hint: `Карточка · ${pageLabel(payload?.collection?.page ?? "")}`,
      icon: Package,
      keywords: item.slug,
      onSelect: () => { setActivePage(payload?.collection?.page ?? activePage); setEditing(item.slug); },
    }));
    return [
      { title: "Страницы", items: allPages.map((item) => ({ id: `page-${item.id}`, label: item.label, hint: changedByPage[item.id] ? `не сохранено: ${changedByPage[item.id]}` : undefined, icon: pageIcon(item.id), onSelect: () => { setActivePage(item.id); setOpenBlock(null); } })) },
      { title: "Блоки", items: blockItems },
      { title: "Карточки", items: cardItems },
      { title: "Язык текстов", items: (payload?.locales ?? locales).filter((code) => code !== locale).map((code) => ({ id: `locale-${code}`, label: languageName(code), hint: "переключить язык", icon: Languages, onSelect: () => void switchLocale(code) })) },
    ];
  })();
  const attention: AttentionItem[] = (payload?.pages ?? pages)
    .filter((item) => changedByPage[item.id])
    .map((item) => ({ id: item.id, title: "Несохранённые правки", hint: item.label, icon: pageIcon(item.id), count: changedByPage[item.id], tone: "warning", onSelect: () => setActivePage(item.id) }));

  return <StandaloneShell
    palette={paletteGroups}
    paletteOpen={paletteOpen}
    onPalette={setPaletteOpen}
    attention={attention}
    site={site}
    displayName={displayName}
    pages={payload?.pages ?? pages}
    activePage={activePage}
    onPage={(id) => { setActivePage(id); setOpenBlock(null); }}
    changedByPage={changedByPage}
    menuOpen={menuOpen}
    onMenu={setMenuOpen}
    title={page?.label ?? site.brand}
  >
    {editorBody}
    {editorOverlays}
  </StandaloneShell>;
}

/** The panel at `/ae/admin` and `/cz/admin`: the CMS shell around the editor. */
function StandaloneShell({ palette, paletteOpen, onPalette, attention, site, displayName, pages, activePage, onPage, changedByPage, menuOpen, onMenu, title, children }: {
  palette: readonly PaletteGroup[];
  paletteOpen: boolean;
  onPalette: (open: boolean) => void;
  attention: readonly AttentionItem[];
  site: SectionBrand;
  displayName: string;
  pages: readonly Page[];
  activePage: string;
  onPage: (id: string) => void;
  changedByPage: Record<string, number>;
  menuOpen: boolean;
  onMenu: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
}) {
  useCmsThemeScope();
  // Ctrl/⌘ K opens the search from anywhere in the panel, as in the Kazakhstan CMS.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); onPalette(!paletteOpen); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onPalette, paletteOpen]);
  const items: NavItem[] = pages.map((item) => ({ id: item.id, label: item.label, icon: pageIcon(item.id), badge: changedByPage[item.id] || undefined, badgeTone: "warning" }));
  return (
    <main className="cms-shell is-fit">
      <div className="cms-layout">
        <Sidebar
          brand="group"
          items={items}
          active={activePage}
          onSelect={onPage}
          mobileOpen={menuOpen}
          onCloseMobile={() => onMenu(false)}
          attention={attention}
          displayName={displayName}
          siteHref={site.home}
        />
        <div className="cms-main">
          <Topbar
            title={title}
            onOpenMenu={() => onMenu(true)}
            onOpenSearch={() => onPalette(true)}
            searchHint="Поиск по страницам, блокам и карточкам…"
          />
          <div className="cms-content">{children}</div>
        </div>
      </div>
      {paletteOpen && <CommandPalette groups={palette} onClose={() => onPalette(false)} placeholder="Страница, блок, карточка или язык" />}
    </main>
  );
}
