/**
 * The words of the Kazakhstan homepage, in the order the page shows them.
 *
 * The copy lives here as the default, and the CMS keeps only what an editor
 * changed — addressed by path (`hero.lead`, `directions.cards.1.title`),
 * exactly like the UAE and Czech sections.
 *
 * What stays in code is structure: links, the order and number of the cards
 * (the ribbon of the page is routed through them), coordinates on the globes,
 * the pictures that ship with the page and the partner logos.
 *
 * A line break in a heading is written as `\n`; the page prints it as a break
 * and the editor shows such a text in a box, where Enter adds one.
 */
import { solutions } from "../site-content.ts";

/**
 * Where an editor may put a picture of their own in place of the shipped one,
 * by the key it is stored under (the section's layout row, `pictures`). The
 * CMS registry declares the same places for the editor.
 */
export const homePictureIds = {
  /** One per direction card, by its position. */
  direction: (index: number) => `direction-${index + 1}`,
} as const;

type Pair = readonly [string, string];

/** The page of one direction, `/directions/<slug>`. */
export type DirectionPageContent = {
  title: string;
  lead: string;
  /** «Что входит»; an empty point is not shown, so the spare ones wait for the editor. */
  scope: readonly string[];
  resultTitle: string;
  result: string;
  /** A section of its own under the list; not shown while the text is empty. A blank line starts a paragraph. */
  more: { title: string; text: string };
};

export type HomeContent = {
  /**
   * Pictures the editor put in place of the shipped ones, by `homePictureIds`.
   * Attached by the live content, never by the dictionary.
   */
  pictures?: Readonly<Record<string, string>>;
  header: {
    /** Menu, in the order of the links in the header; where each leads is in code. */
    nav: readonly [string, string, string, string, string];
    cta: string;
  };
  hero: {
    eyebrow: string;
    /** Two display lines. */
    heading: Pair;
    lead: string;
    primary: string;
    secondary: string;
    scroll: string;
    /** The products that take turns above the globe; one with an empty name is left out. */
    products: readonly { name: string; text: string }[];
  };
  reel: {
    label: string;
    caption: string;
    play: string;
    pause: string;
    /** The two halves of the wordmark the film opens between. */
    left: string;
    right: string;
  };
  about: {
    title: string;
    text: string;
    /** Five figures; a value of digits under 1000 counts up to them: `250+`. */
    metrics: readonly { value: string; text: string }[];
  };
  directions: {
    title: string;
    lead: string;
    /** Six cards; their pictures and links are in code. */
    cards: readonly { label: string; title: string; text: string; tags: readonly string[]; alt: string }[];
    action: string;
  };
  trust: {
    title: string;
    lead: string;
    facts: readonly { value: string; text: string }[];
    wordmark: string;
  };
  countries: {
    eyebrow: string;
    title: Pair;
    lead: string;
    /** In the order of the countries on the globe; codes, links and coordinates are in code. */
    sites: readonly { city: string; country: string; name: string; text: string; note: string }[];
  };
  cta: { eyebrow: string; title: Pair; text: string; action: string };
  contact: {
    eyebrow: string;
    title: string;
    intro: string;
    nameLabel: string;
    namePlaceholder: string;
    contactLabel: string;
    contactPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    /** Above the fields: what the asterisk means. */
    requiredNote: string;
    /** Under the contact field. */
    contactHint: string;
    /** The sentence, then the words that link to the privacy policy. */
    consent: Pair;
    submit: string;
    sending: string;
    /** Shown when sending fails; the main email address follows it. */
    error: string;
    successEyebrow: string;
    successTitle: string;
    successText: string;
    backToSite: string;
  };
  footer: {
    tagline: Pair;
    navTitle: string;
    contactsTitle: string;
    support: string;
    copyright: string;
    top: string;
  };
  /** By the slug of the direction. */
  pages: Readonly<Record<string, DirectionPageContent>>;
};

/** Sections that some of the directions already have. */
const directionMore: Readonly<Record<string, DirectionPageContent["more"]>> = {
  security: {
    title: "Оперативный центр информационной безопасности",
    text: "ОЦИБ объединяет наблюдение за событиями информационной безопасности, выявление инцидентов и координацию реагирования.\n\nСостав работ и порядок взаимодействия согласуем с учётом вашей задачи.",
  },
};

export const homeContent: HomeContent = {
  header: {
    nav: ["Направления", "Продукты", "Компания", "Новости", "Контакты"],
    cta: "Связаться",
  },
  hero: {
    eyebrow: "Системный интегратор · с 2005 года",
    heading: ["Инфраструктура,", "которая работает."],
    lead: "Проектируем, поставляем и сопровождаем информационные системы для государства и бизнеса — от серверной до отчётности.",
    primary: "Обсудить задачу",
    secondary: "Что мы делаем",
    scroll: "Листайте",
    products: [
      { name: "1С:Бухгалтерия", text: "Бухгалтерский учёт на 1С: единая база всех подразделений и регламентированная отчётность." },
      { name: "Консолидация", text: "Консолидация финансовой отчётности: сбор и проверка отчётов подведомственных организаций." },
      { name: "Smart Batyr", text: "Smart Batyr Endpoint Security — антивирус корпоративного уровня для рабочих станций и серверов." },
      { name: "SmartCommand", text: "Мониторинг компьютеров в локальной сети." },
      { name: "RFID Control", text: "Контроль вноса и выноса носителей информации." },
      { name: "SH300", text: "Компьютеры SEVEN HILLS SH300: офисные машины и графические станции QCT и QBT." },
      { name: "Серверы SH", text: "Серверы и системы хранения данных SEVEN HILLS серии SH." },
    ],
  },
  reel: {
    label: "Промо-ролик Seven Hills of Kazakhstan",
    caption: "С 2005 года мы строим ИТ-инфраструктуру, внедряем аналитику и защищаем данные. Каждый год с нами работают более 250 организаций по всему Казахстану.",
    play: "Смотреть",
    pause: "Пауза",
    left: "SEVEN",
    right: "HILLS",
  },
  about: {
    title: "О компании",
    text: "Seven Hills of Kazakhstan – системный интегратор, предоставляющий весь спектр услуг и решений для создания, модернизации и сопровождения корпоративных информационных систем.",
    metrics: [
      { value: "2005", text: "На рынке информационных технологий с 2005 года." },
      { value: "20", text: "Областей Казахстана, где есть наши представительства." },
      { value: "250+", text: "Государственных и частных учреждений ежегодно." },
      { value: "150+", text: "Сотрудников по всему Казахстану." },
      { value: "24/7", text: "Техническая поддержка без выходных." },
    ],
  },
  directions: {
    title: "Наши направления",
    lead: "Одна команда объединяет продукты, данные, безопасность, инфраструктуру и сопровождение.",
    cards: [
      {
        label: "1С и бизнес-автоматизация",
        title: "Системы, в которых бизнес работает точно.",
        text: "1С, ERP и отраслевые системы: внедрение, интеграция и сопровождение.",
        tags: ["1С", "ERP", "BI"],
        alt: "Работа с учётной системой, финансовыми таблицами и документами",
      },
      {
        label: "Веб-системы и цифровые продукты",
        title: "Сервисы, которые становятся частью работы.",
        text: "Личные кабинеты, порталы и внутренние платформы, связанные с вашими системами.",
        tags: ["Web", "Интеграции", "UX"],
        alt: "Разработчики создают веб-интерфейс и обсуждают прототип продукта",
      },
      {
        label: "AI-системы и данные",
        title: "Данные, которые помогают действовать быстрее.",
        text: "Аналитика и AI-инструменты для рабочих процессов организации.",
        tags: ["AI", "Data", "Аналитика"],
        alt: "Аналитик изучает графики и прогнозы на рабочем экране",
      },
      {
        label: "Информационная безопасность",
        title: "Защита, встроенная в архитектуру.",
        text: "Аудит, управление доступом и защита данных в критических системах.",
        tags: ["SOC / SIEM", "IAM", "Аудит ИБ"],
        alt: "Специалисты контролируют сеть и события в центре информационной безопасности",
      },
      {
        label: "Инфраструктура и ЦОД",
        title: "Надёжная основа для критических сервисов.",
        text: "Сети, ЦОД и отказоустойчивые платформы для критических сервисов.",
        tags: ["ЦОД", "Сети", "Облака"],
        alt: "Инженер проверяет серверную стойку и сетевые подключения",
      },
      {
        label: "Поставка оборудования и ПО",
        title: "Комплектуем технологии под задачу.",
        text: "Оборудование, лицензии и инженерные решения: от подбора до ввода в работу.",
        tags: ["Hardware", "Software", "Лицензии"],
        alt: "Проверка и упаковка серверного и сетевого оборудования перед поставкой",
      },
    ],
    action: "Подробнее о направлении",
  },
  trust: {
    title: "Почему нам доверяют",
    lead: "Договариваемся о качестве заранее. Отвечаем за результат.",
    facts: [
      { value: "SLA", text: "Параметры качества фиксируем в договоре заранее — и отвечаем за них." },
      { value: "ISO", text: "Сертифицированы по СТ РК ISO 9001-2016 и СТ РК ИСО 14001-2006." },
      { value: "5+", text: "Мировых вендоров: Cisco, HPE, Dell EMC, VMware, NetApp — подбираем без привязки к одному." },
      { value: "В срок", text: "Чётко соблюдаем сроки и берёмся за нестандартные задачи." },
    ],
    wordmark: "SEVEN HILLS OF KAZAKHSTAN",
  },
  countries: {
    eyebrow: "Seven Hills · Международное присутствие",
    title: ["Три страны.", "Своя экспертиза в каждой."],
    lead: "Выберите команду и познакомьтесь с её направлениями, продуктами и решениями.",
    sites: [
      { city: "Астана", country: "Казахстан", name: "Seven Hills of Kazakhstan", text: "Автоматизация, цифровые продукты и инфраструктура.", note: "Главный офис в Астане, представительства в 20 областях" },
      { city: "Дубай", country: "ОАЭ", name: "Seven Hills Trading", text: "Системная интеграция, безопасность и технологические платформы.", note: "Дубай" },
      { city: "Прага", country: "Чехия", name: "Seven Hills Prague", text: "Аналитические платформы, мониторинг и защищённая связь.", note: "Прага" },
    ],
  },
  cta: {
    eyebrow: "Рабочая встреча",
    title: ["Готовы принять", "сложную задачу."],
    text: "Расскажите о задаче — подключим профильную команду.",
    action: "Направить запрос",
  },
  contact: {
    eyebrow: "Рабочая встреча",
    title: "Расскажите о задаче.",
    intro: "Системы, данные, 1С, AI, веб‑продукты или инфраструктура — подключим нужную экспертизу.",
    nameLabel: "Как к вам обращаться",
    namePlaceholder: "Имя и компания",
    contactLabel: "Телефон или email",
    contactPlaceholder: "+7 700 000 00 00 или email",
    messageLabel: "Задача",
    messagePlaceholder: "Контекст, система, сроки, ожидаемый результат...",
    requiredNote: "Поля со звёздочкой обязательны.",
    contactHint: "Достаточно одного: телефон с кодом или email, на который вам ответить.",
    consent: ["Отправляя форму, вы соглашаетесь с", "политикой конфиденциальности"],
    submit: "Направить запрос",
    sending: "Отправляем…",
    error: "Не удалось отправить запрос. Повторите попытку или напишите нам на",
    successEyebrow: "Запрос принят",
    successTitle: "Мы уже изучаем контекст.",
    successText: "Специалист Seven Hills свяжется с вами в течение рабочего дня.",
    backToSite: "Вернуться на сайт",
  },
  footer: {
    tagline: ["Цифровые системы.", "Полная ответственность."],
    navTitle: "Навигация",
    contactsTitle: "Контакты",
    support: "Техническая поддержка",
    copyright: "© 2026 Seven Hills of Kazakhstan",
    top: "Наверх",
  },
  pages: Object.fromEntries(
    solutions.map((entry) => [
      entry.slug,
      {
        title: entry.label,
        lead: entry.text,
        scope: [...entry.scope, "", ""],
        resultTitle: entry.title,
        result: entry.outcome,
        more: directionMore[entry.slug] ?? { title: "", text: "" },
      },
    ]),
  ),
};
