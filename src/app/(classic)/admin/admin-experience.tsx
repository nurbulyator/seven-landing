"use client";

import { BarChart3, Boxes, Briefcase, Compass, FilePenLine, FilePlus2, House, ImageUp, Images, Inbox, LayoutDashboard, Newspaper, Package, Plus, Settings } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnalyticsView } from "./analytics";
import { api, errorText } from "./api";
import { useCmsThemeScope } from "./cms-theme";
import { Dashboard, type LoadState } from "./dashboard";
import { collectionIcons, MaterialEditor, MaterialsView, type EntryActions, type EntryDraft, type SaveIntent } from "./materials";
import { IMAGE_ACCEPT } from "../../../site/lib/media-types";
import { MediaLibrary } from "./media";
import { RequestsView } from "./requests";
import { SectionAdminShell } from "./section-editor";
import { isSettingsTab, SettingsView, settingsTabs, type SettingsTab } from "./settings";
import { CommandPalette, Sidebar, Topbar, type AttentionItem, type NavItem, type PaletteGroup } from "./shell";
import {
  collectionLabels, formatWhen, isMaterialCollection, pictureCollections, requestStatusLabels,
  type Analytics, type CmsEntry, type CmsRequest, type CmsSite, type HomeEditor, type Integrations, type MediaAsset, type Overview, type Period, type SectionId,
} from "./types";
import { CmsProviders, useConfirm, useToast } from "./ui";
import "./cms.css";
import { withBasePath } from "../../../site/site-origin";

export type { CmsEntry } from "./types";

type Props = { displayName: string; initialEntries: CmsEntry[]; initialOverview: Overview; homeEditor: HomeEditor; productsEditor: HomeEditor; sites: readonly CmsSite[] };

/** The menu item that opens the homepage editor. */
const HOME = "Главная страница";
/** The menu item that opens the editor of the catalogue's product and service pages. */
const PRODUCTS = "Продукты и услуги";

/** Sections that are the section editor, embedded: they fill the window and stay mounted. */
const pageEditors = new Set<SectionId>(["home", "products"]);

/** The sections of the panel, in the order of the menu. */
const menu: readonly { id: SectionId; label: string; icon: typeof LayoutDashboard; description: string }[] = [
  { id: "overview", label: "Обзор", icon: LayoutDashboard, description: "Управление сайтом" },
  { id: "home", label: HOME, icon: House, description: "Тексты и картинки главной 7hills.kz" },
  { id: "products", label: PRODUCTS, icon: Boxes, description: "Страницы каталога: тексты, фото, документы и контакты" },
  { id: "direction", label: "Направления", icon: Compass, description: "Каталог направлений на сайте" },
  { id: "solution", label: "Решения", icon: Package, description: "Архив: на сайте не выводятся, каталог — в «Продукты и услуги»" },
  { id: "insight", label: "Инсайты", icon: Newspaper, description: "Новости и статьи" },
  { id: "career", label: "Вакансии", icon: Briefcase, description: "Открытые вакансии на странице «Карьера»" },
  { id: "requests", label: "Заявки", icon: Inbox, description: "Обращения из форм сайтов" },
  { id: "media", label: "Медиа", icon: Images, description: "Изображения в объектном хранилище S3" },
  { id: "analytics", label: "Аналитика", icon: BarChart3, description: "Посещаемость, обращения и контент" },
  { id: "settings", label: "Настройки", icon: Settings, description: "Контакты, интеграции и параметры сайта" },
];
const sectionIds = new Set<string>(menu.map((item) => item.id));
const isSection = (value: string): value is SectionId => sectionIds.has(value);

/** Opening a section with something already chosen: a filter, a tab, an item. */
type Intent = { section: SectionId; filter?: string; at: number };

/**
 * The open section lives in the address (`/admin#requests`), so a reload, a
 * bookmark and Back all land where the editor was. The server knows no hash
 * and renders the overview.
 */
const sectionEvent = "seven-hills-cms-section";
function subscribeSection(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(sectionEvent, onChange);
  return () => { window.removeEventListener("popstate", onChange); window.removeEventListener(sectionEvent, onChange); };
}
function readSection(): SectionId {
  const id = window.location.hash.slice(1);
  return isSection(id) ? id : "overview";
}

/** One request to Metrika's report; a 502 still says what happened. */
async function fetchAnalytics(days: Period): Promise<{ data: Analytics | null; ok: boolean }> {
  try {
    const response = await fetch(withBasePath(`/api/admin/analytics?days=${days}`));
    const data = await response.json().catch(() => null) as Analytics | null;
    return data && "configured" in data ? { data, ok: response.ok } : { data: null, ok: false };
  } catch {
    return { data: null, ok: false };
  }
}

export function AdminExperience(props: Props) {
  return <CmsProviders><Admin {...props} /></CmsProviders>;
}

function Admin({ displayName, initialEntries, initialOverview, homeEditor, productsEditor, sites }: Props) {
  useCmsThemeScope();
  const toast = useToast();
  const confirm = useConfirm();
  const active = useSyncExternalStore(subscribeSection, readSection, () => "overview" as SectionId);
  const [intent, setIntent] = useState<Intent>({ section: "overview", at: 0 });
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [entries, setEntries] = useState(initialEntries);
  const [entriesState, setEntriesState] = useState<LoadState>("ready");
  const [requests, setRequests] = useState<CmsRequest[]>([]);
  const [requestCounts, setRequestCounts] = useState<Record<string, number> | null>(null);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [assetsState, setAssetsState] = useState<LoadState>("loading");
  // The settings form shows stored values only. Rendered before they arrive, its
  // fields would hold the defaults, and saving would write those over the real ones.
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [integrations, setIntegrations] = useState<Integrations | null>(null);
  const [settingsState, setSettingsState] = useState<LoadState>("loading");
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("general");
  const [period, setPeriod] = useState<Period>(30);
  const [overview, setOverview] = useState<Overview | null>(initialOverview);
  const [overviewState, setOverviewState] = useState<LoadState>("ready");
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [analyticsState, setAnalyticsState] = useState<LoadState>("loading");
  // Mounted on first open and kept: an unsaved draft of the homepage survives a
  // look at the requests or the media library in between.
  const [homeOpened, setHomeOpened] = useState(false);
  const [homeUnsaved, setHomeUnsaved] = useState(0);
  const [productsOpened, setProductsOpened] = useState(false);
  const [productsUnsaved, setProductsUnsaved] = useState(0);
  const [editor, setEditor] = useState<{ entry: CmsEntry | null; collection: string; locked: boolean } | null>(null);

  /* --- loading -------------------------------------------------------- */

  const reloadEntries = useCallback(async () => {
    try {
      const payload = await api<{ entries: CmsEntry[] }>("/api/admin/content?limit=500&fields=list");
      setEntries(payload.entries ?? []);
      setEntriesState("ready");
    } catch (error) { setEntriesState("error"); toast(errorText(error, "Не удалось обновить материалы"), "error"); }
  }, [toast]);
  // Results are applied in callbacks, so these can start from an effect.
  // The latest requests for the search, and the counts of all of them for the badges.
  const reloadRequests = useCallback(() => api<{ requests: CmsRequest[]; counts: Record<string, number> }>("/api/admin/requests?limit=200").then(
    (payload) => { setRequests(payload.requests ?? []); setRequestCounts(payload.counts ?? null); },
    () => setRequestCounts(null),
  ), []);
  const reloadAssets = useCallback(() => api<{ assets: MediaAsset[] }>("/api/admin/media").then(
    (payload) => { setAssets(payload.assets ?? []); setAssetsState("ready"); },
    () => setAssetsState("error"),
  ), []);
  const reloadSettings = useCallback(() => api<{ settings: Record<string, string>; integrations: Integrations }>("/api/admin/settings").then(
    (payload) => { setSettings(payload.settings ?? {}); setIntegrations(payload.integrations ?? null); setSettingsState("ready"); },
    () => setSettingsState("error"),
  ), []);
  // A quick switch of the period sends several requests; only the latest may land,
  // or a slower answer for the old period would show under the new one.
  const overviewRequest = useRef(0);
  const analyticsRequest = useRef(0);
  const reloadOverview = useCallback(async (days: Period) => {
    const request = ++overviewRequest.current;
    setOverviewState("loading");
    try {
      const next = await api<Overview>(`/api/admin/overview?days=${days}`);
      if (request !== overviewRequest.current) return;
      setOverview(next);
      setOverviewState("ready");
    } catch { if (request === overviewRequest.current) setOverviewState("error"); }
  }, []);
  const applyAnalytics = useCallback(({ data, ok }: { data: Analytics | null; ok: boolean }) => {
    if (data) setAnalytics(data);
    setAnalyticsState(ok ? "ready" : "error");
  }, []);
  const reloadAnalytics = useCallback(async (days: Period) => {
    const request = ++analyticsRequest.current;
    setAnalyticsState("loading");
    const result = await fetchAnalytics(days);
    if (request === analyticsRequest.current) applyAnalytics(result);
  }, [applyAnalytics]);

  // Each source on its own: one that fails leaves the others standing.
  useEffect(() => {
    void reloadRequests();
    void reloadAssets();
    void reloadSettings();
  }, [reloadRequests, reloadAssets, reloadSettings]);
  // The first report; a change of period asks again from its handler.
  useEffect(() => {
    const request = ++analyticsRequest.current;
    void fetchAnalytics(30).then((result) => { if (request === analyticsRequest.current) applyAnalytics(result); });
    // Unmounted or remounted: a newer request number makes this answer stale.
    return () => { analyticsRequest.current += 1; };
  }, [applyAnalytics]);
  const changePeriod = (days: Period) => {
    setPeriod(days);
    void reloadOverview(days);
    void reloadAnalytics(days);
  };
  const refreshAfterChange = () => { void reloadEntries(); void reloadOverview(period); };

  /* --- navigation ------------------------------------------------------ */

  /** Opens a section, remembered in the address so a reload or Back lands there. */
  const go = useCallback((section: string, options?: { filter?: string }) => {
    if (!isSection(section)) return;
    setIntent((current) => ({ section, filter: options?.filter, at: current.at + 1 }));
    if (section === "settings" && options?.filter && isSettingsTab(options.filter)) setSettingsTab(options.filter);
    if (window.location.hash !== `#${section}`) window.history.pushState(null, "", `#${section}`);
    window.dispatchEvent(new Event(sectionEvent));
    window.scrollTo({ top: 0 });
  }, []);

  /**
   * «Загрузить» anywhere in the panel — the top bar, the overview, the search —
   * opens the file picker at once and brings the library up; what is chosen is
   * uploaded there. The picker has to open inside the click itself, or the
   * browser refuses it, so it lives here rather than in the library.
   */
  const uploadInput = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<File[] | null>(null);
  const pickUploads = useCallback(() => {
    go("media");
    uploadInput.current?.click();
  }, [go]);
  // The homepage editor stays mounted once opened, however it was reached.
  if (active === "home" && !homeOpened) setHomeOpened(true);
  if (active === "products" && !productsOpened) setProductsOpened(true);

  // Ctrl/⌘ K opens the search from anywhere in the panel.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* --- materials -------------------------------------------------------- */

  const openEditor = (entry: CmsEntry | null = null, collection?: string) => {
    const fromSection = isMaterialCollection(active) ? active : undefined;
    if (!entry || entry.body !== undefined) {
      setEditor({ entry, collection: entry?.collection ?? collection ?? fromSection ?? "direction", locked: Boolean(!entry && fromSection) });
      return;
    }
    // A list carries no main text: the material is read whole before its editor opens.
    void api<{ entry: CmsEntry }>(`/api/admin/content?id=${entry.id}`, undefined, "Не удалось открыть материал").then(
      ({ entry: whole }) => setEditor({ entry: whole, collection: whole.collection, locked: false }),
      (error) => toast(errorText(error, "Не удалось открыть материал"), "error"),
    );
  };

  /** Resolves to an error message, or null once saved. */
  const saveEntry = async (draft: EntryDraft, status: SaveIntent): Promise<string | null> => {
    const editing = editor?.entry ?? null;
    const payload = {
      id: editing?.id,
      collection: draft.collection,
      slug: draft.slug,
      title: draft.title,
      summary: draft.summary,
      body: {
        content: draft.content,
        ...(pictureCollections.has(draft.collection) && draft.image ? { image: draft.image } : {}),
        ...(draft.collection === "insight" && draft.rubric ? { rubric: draft.rubric } : {}),
      },
      status,
    };
    try {
      await api("/api/admin/content", { method: editing ? "PATCH" : "POST", json: payload }, "Не удалось сохранить материал");
      setEditor(null);
      refreshAfterChange();
      const wasPublished = editing?.status === "published";
      toast(status === "published" ? (wasPublished ? "Изменения опубликованы" : "Материал опубликован") : wasPublished ? "Материал снят с публикации" : "Черновик сохранён");
      return null;
    } catch (error) {
      return errorText(error, "Не удалось сохранить материал");
    }
  };

  const setEntryStatus = async (entry: CmsEntry) => {
    const status = entry.status === "published" ? "draft" : "published";
    if (status === "draft" && !(await confirm({ title: `Снять «${entry.title}» с публикации?`, message: "Материал пропадёт с сайта и останется черновиком в CMS.", confirmLabel: "Снять с публикации", tone: "danger" }))) return;
    try {
      await api("/api/admin/content", { method: "PATCH", json: { ...entry, status } }, "Не удалось изменить статус");
      refreshAfterChange();
      toast(status === "published" ? "Материал опубликован" : "Материал снят с публикации");
    } catch (error) { toast(errorText(error, "Не удалось изменить статус"), "error"); }
  };

  const deleteEntry = async (entry: CmsEntry) => {
    if (!(await confirm({ title: `Удалить «${entry.title}»?`, message: entry.status === "published" ? "Материал опубликован — его страница перестанет открываться. Это действие нельзя отменить." : "Это действие нельзя отменить.", confirmLabel: "Удалить", tone: "danger" }))) return;
    try {
      await api("/api/admin/content", { method: "DELETE", json: { id: entry.id } }, "Не удалось удалить материал");
      setEditor((current) => (current?.entry?.id === entry.id ? null : current));
      refreshAfterChange();
      toast("Материал удалён");
    } catch (error) { toast(errorText(error, "Не удалось удалить материал"), "error"); }
  };

  const actions: EntryActions = { edit: (entry) => openEditor(entry), toggle: (entry) => void setEntryStatus(entry), remove: (entry) => void deleteEntry(entry) };

  /* --- requests --------------------------------------------------------- */

  const updateRequestStatus = async (id: number, status: string) => {
    try {
      await api("/api/admin/requests", { method: "PATCH", json: { id, status } }, "Не удалось обновить заявку");
      setRequests((current) => current.map((request) => (request.id === id ? { ...request, status } : request)));
      void reloadRequests();
      void reloadOverview(period);
      toast(`Заявка №${id}: ${requestStatusLabels[status]?.toLowerCase() ?? status}`);
      return true;
    } catch (error) { toast(errorText(error, "Не удалось обновить заявку"), "error"); return false; }
  };

  /* --- what the frame shows --------------------------------------------- */

  const openRequests = requestCounts ? requestCounts.new ?? 0 : overview?.stats.requests.open ?? 0;
  // Drafts of the sections in the menu, counted by the database — so the figure
  // and the list «Открыть» leads to agree, however many materials there are.
  const draftsByCollection = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [collection, count] of Object.entries(overview?.stats.materials.byCollection ?? {})) {
      if (isMaterialCollection(collection) && count.draft) counts[collection] = count.draft;
    }
    return counts;
  }, [overview]);
  const openDrafts = () => {
    const [collection] = Object.entries(draftsByCollection).sort((a, b) => b[1] - a[1])[0] ?? [];
    go(collection ?? "direction", { filter: "draft" });
  };
  const draftCount = Object.values(draftsByCollection).reduce((sum, count) => sum + count, 0);
  const attention: AttentionItem[] = [
    { id: "requests", title: "Новые заявки", hint: "ждут ответа", icon: Inbox, count: openRequests, tone: "accent", onSelect: () => go("requests", { filter: "new" }) },
    { id: "drafts", title: "Черновики", hint: "не опубликованы, посетители их не видят", icon: FilePenLine, count: draftCount, tone: "warning", onSelect: openDrafts },
    { id: "home", title: "Несохранённые правки", hint: "главная страница", icon: House, count: homeUnsaved, tone: "warning", onSelect: () => go("home") },
    { id: "products", title: "Несохранённые правки", hint: "продукты и услуги", icon: Boxes, count: productsUnsaved, tone: "warning", onSelect: () => go("products") },
  ];

  const navItems: NavItem[] = menu.map((item) => ({
    id: item.id,
    label: item.label,
    icon: item.icon,
    badge: item.id === "requests" ? openRequests || undefined : item.id === "home" ? homeUnsaved || undefined : item.id === "products" ? productsUnsaved || undefined : undefined,
    badgeTone: pageEditors.has(item.id) ? "warning" : "accent",
  }));
  const current = menu.find((item) => item.id === active) ?? menu[0];
  const collectionEntries = useMemo(() => (isMaterialCollection(active) ? entries.filter((entry) => entry.collection === active) : []), [active, entries]);
  const canCreate = active === "overview" || isMaterialCollection(active);
  const primaryAction = canCreate
    ? <button type="button" className="btn btn--lime cms-add" onClick={() => openEditor()}><Plus size={17} strokeWidth={2.2} /><span>{isMaterialCollection(active) ? `Добавить: ${collectionLabels[active].toLowerCase()}` : "Добавить материал"}</span></button>
    : active === "media" ? <button type="button" className="btn btn--lime cms-add" onClick={pickUploads}><ImageUp size={17} strokeWidth={2} /><span>Загрузить</span></button>
      : null;

  const paletteGroups: PaletteGroup[] = [
    {
      title: "Разделы",
      items: [
        ...menu.map((item) => ({ id: `section-${item.id}`, label: item.label, hint: item.description, icon: item.icon, onSelect: () => go(item.id) })),
        ...settingsTabs.map((tab) => ({ id: `settings-${tab.id}`, label: `Настройки: ${tab.label}`, icon: tab.icon, keywords: "настройки", onSelect: () => go("settings", { filter: tab.id }) })),
      ],
    },
    {
      title: "Действия",
      items: [
        { id: "action-create", label: "Создать материал", icon: FilePlus2, keywords: "добавить новый", onSelect: () => openEditor() },
        { id: "action-upload", label: "Загрузить изображение", icon: ImageUp, keywords: "медиа файл", onSelect: pickUploads },
      ],
    },
    {
      title: "Материалы",
      items: entries.map((entry) => ({ id: `entry-${entry.id}`, label: entry.title, hint: `${collectionLabels[entry.collection] ?? entry.collection} · ${entry.status === "published" ? "опубликован" : "черновик"}`, icon: collectionIcons[entry.collection] ?? FilePlus2, keywords: `${entry.slug} ${entry.summary}`, onSelect: () => openEditor(entry) })),
    },
    {
      title: "Заявки",
      items: requests.map((request) => ({ id: `request-${request.id}`, label: `${request.name} · №${request.id}`, hint: `${requestStatusLabels[request.status] ?? request.status} · ${formatWhen(request.createdAt)}`, icon: Inbox, keywords: `${request.contact} ${request.message} ${request.id}`, onSelect: () => go("requests", { filter: `open:${request.id}` }) })),
    },
    {
      title: "Медиа",
      items: assets.map((asset) => ({ id: `asset-${asset.id}`, label: asset.filename, hint: asset.altText || "без описания", icon: Images, keywords: asset.altText, onSelect: () => go("media", { filter: `open:${asset.id}` }) })),
    },
  ];

  const filter = intent.section === active ? intent.filter : undefined;
  const openId = filter?.startsWith("open:") ? Number(filter.slice(5)) : undefined;

  const renderWorkspace = () => {
    if (active === "overview") return <Dashboard overview={overview} overviewState={overviewState} analytics={analytics} analyticsState={analyticsState} period={period} onPeriod={changePeriod} onRetryAnalytics={() => void reloadAnalytics(period)} entries={entries} entriesReady={entriesState !== "loading"} actions={actions} go={go} onCreate={() => openEditor()} onUpload={pickUploads} drafts={draftCount} onOpenDrafts={openDrafts} />;
    if (isMaterialCollection(active)) return <MaterialsView key={`${active}-${intent.at}`} collection={active} entries={collectionEntries} loading={entriesState === "loading"} actions={actions} onCreate={() => openEditor()} initialStatus={filter === "draft" ? "draft" : undefined} />;
    if (active === "requests") return <RequestsView key={intent.at} onStatus={updateRequestStatus} initialFilter={filter === "new" ? "new" : undefined} initialOpen={openId ? requests.find((request) => request.id === openId) : undefined} />;
    if (active === "media") return <MediaLibrary key={intent.at} assets={assets} state={assetsState} reload={reloadAssets} setAssets={setAssets} incoming={incoming} onIncomingTaken={() => setIncoming(null)} initialOpen={openId} />;
    if (active === "analytics") return <AnalyticsView analytics={analytics} analyticsState={analyticsState} overview={overview} overviewState={overviewState} period={period} onPeriod={changePeriod} onRetry={() => void reloadAnalytics(period)} onConnect={() => go("settings", { filter: "integrations" })} />;
    if (active === "settings") return <SettingsView settings={settings} integrations={integrations} state={settingsState} onSaved={(values) => setSettings((stored) => ({ ...stored, ...values }))} tab={settingsTab} onTab={setSettingsTab} sites={sites} onRetry={() => { setSettingsState("loading"); void reloadSettings(); }} />;
    return null;
  };

  return (
    // The page editors fill the window and scroll inside; see `.cms-shell.is-fit`.
    <main className={`cms-shell${pageEditors.has(active) ? " is-fit" : ""}`}>
      <div className="cms-layout">
        <Sidebar
          items={navItems}
          active={active}
          onSelect={(id) => go(id)}
          mobileOpen={menuOpen}
          onCloseMobile={() => setMenuOpen(false)}
          attention={attention}
          displayName={displayName}
          siteHref="/"
        />
        <div className="cms-main">
          <Topbar
            title={current.label}
            onOpenMenu={() => setMenuOpen(true)}
            onOpenSearch={() => setPaletteOpen(true)}
            searchHint="Поиск по материалам, заявкам, файлам…"
            action={primaryAction}
          />
          <div className="cms-content">
            {!pageEditors.has(active) && renderWorkspace()}
            {homeOpened && <div className="cms-content__fill" hidden={active !== "home"}><SectionAdminShell embedded section="kz" site={homeEditor.site} pages={homeEditor.pages} locales={homeEditor.locales} previewSrc="/admin/preview?page={page}" onUnsavedChange={setHomeUnsaved} /></div>}
            {productsOpened && <div className="cms-content__fill" hidden={active !== "products"}><SectionAdminShell embedded section="products" site={productsEditor.site} pages={productsEditor.pages} locales={productsEditor.locales} previewSrc="/admin/preview/products?page={page}" onUnsavedChange={setProductsUnsaved} /></div>}
          </div>
        </div>
      </div>
      {editor && (
        <MaterialEditor
          key={editor.entry?.id ?? `new-${editor.collection}`}
          entry={editor.entry}
          collection={editor.collection}
          lockCollection={editor.locked}
          assets={assets}
          onClose={() => setEditor(null)}
          onSave={saveEntry}
          onReloadAssets={reloadAssets}
          onDelete={(entry) => void deleteEntry(entry)}
        />
      )}
      <input ref={uploadInput} type="file" accept={IMAGE_ACCEPT} multiple hidden onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; if (files.length) setIncoming(files); }} />
      {paletteOpen && <CommandPalette groups={paletteGroups} onClose={() => setPaletteOpen(false)} placeholder="Раздел, материал, заявка или файл" />}
    </main>
  );
}
