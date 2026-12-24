/**
 * Field and block names for the country-section editor, in the words the page
 * uses rather than the words the dictionary uses.
 *
 * Kept apart from the component so the naming can be exercised on its own —
 * every string an editor reads goes through here.
 */

export type LabelledField = { path: string; block: string; group?: string; prefix: string };

/** Names of the dictionary branches, as a page would call them. */
const branchLabels: Record<string, string> = {
  meta: "Мета‑теги страницы",
  site: "Реквизиты компании",
  company: "Название компании",
  nav: "Пункты меню",
  ui: "Подписи кнопок и меню",
  legal: "Ссылки на документы",
  footerTagline: "Подпись в подвале",
  contact: "Форма обращения",
  hero: "Первый экран",
  indicators: "Цифры под первым экраном",
  stats: "Цифры под первым экраном",
  products: "Блок продуктов",
  solutions: "Блок решений",
  approach: "Принципы работы",
  about: "Блок о компании",
  platforms: "Блок платформ",
  highlights: "Избранные платформы",
  partners: "Блок партнёров",
  cta: "Призыв к действию",
  // The Kazakhstan homepage, and the shared texts of the UAE and Czech sites
  // laid out by place (`sections/page-blocks.ts`).
  header: "Шапка и меню",
  process: "Как работаем",
  reel: "Промо-ролик",
  directions: "Наши направления",
  trust: "Почему нам доверяют",
  cases: "Проектный опыт",
  countries: "Международное присутствие",
  footer: "Подвал",
  captions: "Подписи на страницах",
  // Parts of an inner page below its heading.
  figures: "Цифры",
  benefits: "Преимущества",
  vendors: "Вендоры",
  items: "Вопросы и ответы",
  closing: "Завершающий блок",
  nextStep: "Следующий шаг",
  block: "Текстовый блок",
  helpful: "Что полезно указать",
  // A product or service page of the catalogue (section «Продукты и услуги»).
  cover: "Картинка первого экрана",
  // A page of a direction.
  more: "Дополнительный раздел",
  docs: "Документы для скачивания",
  contacts: "Контакты в «Следующем шаге»",
  // The main block of an inner page: its eyebrow, heading and lead.
  "pages.aboutUs": "Заголовок и подводка страницы",
  "pages.products": "Заголовок и подводка страницы",
  "pages.services": "Заголовок и подводка страницы",
  "pages.platforms": "Заголовок и подводка страницы",
  "pages.partners": "Заголовок и подводка страницы",
  "pages.faq": "Заголовок и подводка страницы",
  "pages.request": "Заголовок и подводка страницы",
  "pages.about": "Заголовок и подводка страницы",
  "pages.contact": "Заголовок и подводка страницы",
};

/**
 * Field names, in the words the page uses rather than the words the dictionary
 * uses. Everything an editor sees is named here; a key without an entry falls
 * back to itself, which is the signal that this table needs a line.
 */
const fieldLabels: Record<string, string> = {
  action: "Кнопка",
  alt: "Описание фото для незрячих",
  heading: "Заголовок",
  primary: "Основная кнопка",
  scroll: "Подсказка «Листайте»",
  play: "Кнопка «Смотреть»",
  pause: "Кнопка «Пауза»",
  left: "Надпись слева от знака",
  right: "Надпись справа от знака",
  navTitle: "Заголовок меню в подвале",
  contactsTitle: "Заголовок контактов в подвале",
  top: "Ссылка «Наверх»",
  address: "Адрес",
  answer: "Ответ",
  badge: "Врезка с числом",
  badgeText: "Текст под числом",
  badgeValue: "Крупное число",
  benefitsLabel: "Подпись на карточках преимуществ",
  block: "Блок",
  caption: "Подпись у края экрана",
  city: "Город",
  country: "Страна",
  cta: "Кнопка «Направить запрос»",
  filterLabel: "Подпись над фильтрами",
  filters: "Фильтр",
  nav: "Пункт меню",
  shownLabel: "Подсказка для экранного диктора",
  submit: "Кнопка отправки",
  support: "Подпись ссылки на поддержку",
  tagline: "Подпись",
  company: "Название компании",
  closing: "Завершающий блок",
  consent: "Согласие на обработку данных",
  contactLabel: "Подпись поля «Контакт»",
  contactPlaceholder: "Подсказка в поле «Контакт»",
  contactHint: "Пояснение под полем «Контакт»",
  requiredNote: "Пояснение об обязательных полях",
  copyright: "Копирайт",
  description: "Описание для поисковиков",
  error: "Сообщение об ошибке отправки",
  eyebrow: "Надзаголовок",
  figures: "Цифра",
  helpful: "Пункт «что полезно указать»",
  helpfulTitle: "Заголовок «что полезно указать»",
  href: "Ссылка",
  id: "Номер карточки",
  image: "Картинка",
  intro: "Вводный текст",
  keyFeatures: "Возможность",
  kicker: "Над заголовком",
  label: "Подпись",
  lead: "Подводка",
  legalName: "Юридическое название",
  lines: "Заголовок",
  list: "Пункт списка",
  listText: "Текст рядом со списком",
  listTitle: "Заголовок списка",
  messageLabel: "Подпись поля «Сообщение»",
  messagePlaceholder: "Подсказка в поле «Сообщение»",
  meta: "Формат и размер файла",
  metric: "Пояснение к числу",
  name: "Название",
  nameLabel: "Подпись поля «Имя»",
  namePlaceholder: "Подсказка в поле «Имя»",
  names: "Название вендора",
  nextStep: "Блок «Следующий шаг»",
  note: "Текст врезки",
  overview: "Описание",
  panel: "Врезка",
  paragraphs: "Текст",
  parts: "Колонка",
  points: "Пункт",
  question: "Вопрос",
  questionsTitle: "Заголовок списка вопросов",
  result: "Крупная подпись",
  resultTitle: "Заголовок блока «Результат»",
  scene: "Название сцены (служебное)",
  scope: "Пункт «Что входит»",
  secondary: "Вторая ссылка",
  sector: "Категория",
  shortDescription: "Краткое описание",
  shortTitle: "Подзаголовок",
  slogan: "Слоган",
  statement: "Заголовок",
  successEyebrow: "Надзаголовок после отправки",
  successText: "Текст после отправки",
  successTitle: "Заголовок после отправки",
  tags: "Тег",
  text: "Текст",
  title: "Заголовок",
  useCases: "Сценарий применения",
  value: "Число",
  values: "Значение",
  vendors: "Врезка «вендоров в портфеле»",
  wordmark: "Бегущая строка",
  yearText: "Текст под числом",
  yearValue: "Крупное число",
};

/** The same keys mean captions, not content, inside the `ui` and `meta` branches. */
const captionLabels: Record<string, string> = {
  allProducts: "Кнопка «Все продукты»",
  backAll: "Кнопка «Ко всем продуктам»",
  backToSite: "Кнопка «Вернуться на сайт»",
  close: "Подпись «Закрыть»",
  closeForm: "Подпись «Закрыть форму»",
  closeMenu: "Подпись «Закрыть меню»",
  contacts: "Заголовок «Контакты» в подвале",
  darkTheme: "Подпись «Тёмная тема»",
  home: "Подпись «На главную»",
  keyFeatures: "Заголовок «Ключевые возможности»",
  keyFigures: "Подпись блока с цифрами",
  language: "Подпись «Язык»",
  learnMore: "Кнопка «Подробнее»",
  lightTheme: "Подпись «Светлая тема»",
  mainNav: "Подпись навигации",
  navigation: "Заголовок «Навигация» в подвале",
  openMenu: "Подпись «Открыть меню»",
  openPlatform: "Кнопка «Открыть платформу»",
  overview: "Заголовок «Описание»",
  readMore: "Кнопка «Подробнее»",
  requestDemo: "Кнопка «Запросить демо»",
  sendRequest: "Кнопка «Направить запрос»",
  sending: "Подпись «Отправляем…»",
  switchTheme: "Подпись «Переключить тему»",
  useCases: "Заголовок «Сценарии применения»",
  vendor: "Подпись «Вендор»",
  officialSite: "Кнопка «Официальный сайт»",
  partnerPage: "Кнопка «Страница партнёра»",
  title: "Заголовок вкладки браузера",
  description: "Описание для поисковиков",
};

/**
 * Blocks that are a tuple of strings rather than an object: the position is
 * the meaning, so each slot gets its own name.
 */
const tupleLabels: Record<string, readonly string[]> = {
  pillars: ["Номер", "Заголовок", "Текст"],
  stages: ["Номер", "Заголовок", "Текст"],
  benefits: ["Заголовок", "Текст"],
  vendors: ["Название (пустое — партнёр скрыт)", "Описание", "Официальный сайт, https://…", "Страница партнёра, https://…"],
  footerTagline: ["Подпись в подвале, строка 1", "Подпись в подвале, строка 2"],
};

/** Two-part headings: the first half is plain, the second one is the accent. */
const twoPartHeadings = new Set(["title", "successTitle", "lines"]);
/** Arrays of paragraphs, and arrays of display lines. */
const paragraphKeys = new Set(["text", "answer", "paragraphs"]);
const lineKeys = new Set(["kicker", "statement", "footerTagline", "lead", "heading", "tagline"]);

export function keyLabel(key: string, caption: boolean) {
  return (caption ? captionLabels[key] : undefined) ?? fieldLabels[key] ?? captionLabels[key] ?? key;
}

/**
 * The name of a field, as the page would call it: `pages.faq.items.2.answer.1`
 * inside the block of question 3 becomes «Ответ, абзац 2».
 */
export function fieldLabel(field: LabelledField) {
  const caption = field.prefix === "ui" || field.prefix === "meta";
  // A caption of two short lines, not a run of paragraphs.
  const lined = field.prefix === "indicators" || field.prefix === "stats";
  // Named from the closest thing that holds it: its entry, its block, its page.
  // A caption kept with the list it heads (`helpfulTitle` in the checklist
  // block) is not under that block's path, so it falls through to the page.
  const base = [field.group, field.block, field.prefix].find((candidate) => candidate && (field.path === candidate || field.path.startsWith(`${candidate}.`))) ?? field.prefix;
  const rest = field.path.slice(base.length).split(".").filter(Boolean);
  if (!rest.length) return keyLabel(base.split(".").at(-1) ?? field.path, caption);

  // The entry is an array of strings: name the slot by its position.
  if (rest.length === 1 && /^\d+$/.test(rest[0])) {
    const arrayKey = base.split(".").filter((segment) => !/^\d+$/.test(segment)).at(-1) ?? "";
    const names = tupleLabels[arrayKey];
    return names?.[Number(rest[0])] ?? `Часть ${Number(rest[0]) + 1}`;
  }

  const parts: string[] = [];
  rest.forEach((segment, position) => {
    if (!/^\d+$/.test(segment)) {
      parts.push(keyLabel(segment, caption));
      return;
    }
    const index = Number(segment) + 1;
    const key = rest[position - 1] ?? "";
    const last = parts.length - 1;
    if (twoPartHeadings.has(key)) parts[last] += index === 1 ? ", начало" : ", акцент";
    else if (paragraphKeys.has(key)) parts[last] += lined ? `, строка ${index}` : `, абзац ${index}`;
    else if (lineKeys.has(key)) parts[last] += `, строка ${index}`;
    else parts[last] += ` ${index}`;
  });
  return parts.join(" · ");
}

export function branchLabel(prefix: string) {
  const last = prefix.split(".").at(-1) ?? prefix;
  // The heading block of a product page, `pages.<slug>`: its name, lead and key points.
  if (!branchLabels[prefix] && /^pages\.[^.]+$/.test(prefix)) return "Заголовок, подводка и ключевые возможности";
  return branchLabels[prefix] ?? branchLabels[last] ?? last;
}

/** What one entry of a list is, by the list's key in the dictionary. */
const itemNouns: Record<string, string> = {
  benefits: "Преимущество",
  blocks: "Раздел",
  cards: "Направление",
  channels: "Контакт",
  docs: "Документ",
  facts: "Факт",
  images: "Снимок экрана",
  items: "Вопрос",
  legal: "Документ",
  lists: "Список",
  metrics: "Цифра",
  models: "Модель",
  nav: "Пункт меню",
  offers: "Карточка",
  pillars: "Принцип",
  products: "Продукт",
  rows: "Строка",
  sites: "Страна",
  stages: "Этап",
  stories: "Кейс",
  takes: "Платформа",
  vendors: "Вендор",
};

/**
 * A branch whose name depends on the page that owns it: `company` is the
 * company's details site-wide, but the "about the company" block on the UAE
 * homepage.
 */
const pageBranchLabels: Record<string, Record<string, string>> = {
  home: { company: "Блок о компании" },
};

/** Texts the site never prints — markup hooks only — so the form leaves them out. */
const serviceKeys = new Set(["scene"]);

export function isServiceField(path: string) {
  return serviceKeys.has(path.split(".").at(-1) ?? "");
}

/** One entry of a list: what it is, its number and its name — «Принцип 3 — Уважение». */
function entryTitle(key: string, index: number, label: string) {
  const noun = itemNouns[key.split(".").at(-2) ?? ""] ?? "Пункт";
  return label ? `${noun} ${index + 1} — ${label}` : `${noun} ${index + 1}`;
}

/**
 * The name of a block of the page: the page's own name for a part of it, or,
 * for a section that is one entry of a list, the entry's — «Раздел 2 —
 * Безопасность» rather than a bare «Security».
 */
export function blockTitle(block: { key: string; index: number; label: string; page: string }) {
  if (block.index < 0) return pageBranchLabels[block.page]?.[block.key] ?? branchLabel(block.key);
  return entryTitle(block.key, block.index, block.label);
}

/**
 * The name of a group inside a block: an entry of a list is numbered and named
 * — «Цифра 1 — 1,5» rather than a bare «1,5» — and a nested panel is named by
 * what it is on the page.
 */
export function groupTitle(group: { key: string; index: number; label: string }) {
  if (group.index < 0) return keyLabel(group.key.split(".").at(-1) ?? group.key, false);
  return entryTitle(group.key, group.index, group.label);
}
