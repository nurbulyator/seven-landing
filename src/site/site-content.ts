export type IllustrationKind = "hero" | "automation" | "web" | "ai" | "security" | "infrastructure" | "supply" | "architecture" | "expertise" | "field";

export type VisualContent = {
  illustration?: IllustrationKind;
  src: string;
  alt: string;
  position?: string;
  /** Daylight variant used by the light theme; falls back to `src`. */
  light?: string;
};

export type Solution = {
  id: string;
  slug: string;
  label: string;
  title: string;
  text: string;
  tags: readonly string[];
  scope: readonly string[];
  outcome: string;
  accent: "cyan" | "ink" | "silver";
  visual: VisualContent;
};

export const visuals = {
  hero: {
    src: "/images/editorial/hero-kz-office.webp",
    alt: "Инженеры за рабочими станциями рядом с серверной инфраструктурой в Астане",
    position: "65% center",
  },
  heroLight: {
    src: "/images/editorial/hero-kz-office.webp",
    alt: "Работа инженерной команды в светлом офисе с видом на Астану",
    position: "65% center",
  },
  heroAe: {
    src: "/images/editorial/hero-ae.webp",
    alt: "Проверка сетевого оборудования в инженерной лаборатории в Дубае",
    light: "/images/editorial/hero-ae.webp",
  },
  heroCz: {
    src: "/images/editorial/hero-cz.webp",
    alt: "Совместная работа над аналитикой в инженерной студии в Праге",
    light: "/images/editorial/hero-cz.webp",
  },
  automation: {
    src: "/images/editorial/automation.webp",
    alt: "Работа с учётной системой, финансовыми таблицами и документами",
    light: "/images/editorial/automation.webp",
  },
  webProduct: {
    src: "/images/editorial/web-product.webp",
    alt: "Разработчики создают веб-интерфейс и обсуждают прототип продукта",
    light: "/images/editorial/web-product.webp",
  },
  aiData: {
    src: "/images/editorial/ai-data.webp",
    alt: "Аналитик изучает графики и прогнозы на рабочем экране",
    light: "/images/editorial/ai-data.webp",
  },
  security: {
    src: "/images/editorial/security.webp",
    alt: "Специалисты контролируют сеть и события в центре информационной безопасности",
    light: "/images/editorial/security.webp",
  },
  infrastructure: {
    src: "/images/editorial/infrastructure.webp",
    alt: "Инженер проверяет серверную стойку и сетевые подключения",
    light: "/images/editorial/infrastructure.webp",
  },
  supply: {
    src: "/images/editorial/supply.webp",
    alt: "Проверка и упаковка серверного и сетевого оборудования перед поставкой",
    light: "/images/editorial/supply.webp",
  },
  caseAutomation: {
    src: "/images/editorial/case-automation.webp",
    alt: "Учёт товаров на складе с помощью рабочего терминала и сканера",
    light: "/images/editorial/case-automation.webp",
  },
  caseAi: {
    src: "/images/editorial/case-ai.webp",
    alt: "Аналитика состояния промышленного оборудования на рабочем экране",
    light: "/images/editorial/case-ai.webp",
  },
  caseInfrastructure: {
    src: "/images/editorial/case-infrastructure.webp",
    alt: "Обслуживание резервного питания и сетевой инфраструктуры",
    light: "/images/editorial/case-infrastructure.webp",
  },
  architecture: {
    src: "/images/editorial/architecture-systems.webp",
    alt: "Связанные серверные системы, сеть и рабочая станция в инженерной лаборатории",
    light: "/images/editorial/architecture-systems.webp",
  },
  engineeringExpertise: {
    src: "/images/editorial/engineering-detail.webp",
    alt: "Точные оптические соединения и оборудование для проверки сетевой инфраструктуры",
    light: "/images/editorial/engineering-detail.webp",
  },
  fieldEquipment: {
    src: "/images/editorial/field-equipment.webp",
    alt: "Компактная камера, трекер и измерительное оборудование на испытательном стенде",
    light: "/images/editorial/field-equipment.webp",
  },
} as const satisfies Record<string, VisualContent>;

export const solutions: readonly Solution[] = [
  {
    id: "01",
    slug: "business-automation",
    label: "1С и бизнес-автоматизация",
    title: "Системы, в которых бизнес работает точно.",
    text: "1С, ERP и отраслевые системы: внедрение, интеграция и сопровождение.",
    scope: ["Обследование бизнес-процессов", "Внедрение и развитие 1С и ERP", "Интеграция учёта, финансов и аналитики", "Сопровождение после запуска"],
    outcome: "Учёт, финансы и операционные процессы связаны в единой рабочей среде.",
    tags: ["1С", "ERP", "BI"],
    accent: "cyan",
    visual: visuals.automation,
  },
  {
    id: "02",
    slug: "digital-products",
    label: "Веб-системы и цифровые продукты",
    title: "Сервисы, которые становятся частью работы.",
    text: "Личные кабинеты, порталы и внутренние платформы, связанные с вашими системами.",
    scope: ["Личные кабинеты и корпоративные порталы", "Проектирование пользовательских сценариев", "Разработка и интеграция веб-систем", "Поддержка и развитие продукта"],
    outcome: "Сотрудники и клиенты работают с сервисами, которые встроены в процессы организации.",
    tags: ["Web", "Интеграции", "UX"],
    accent: "ink",
    visual: visuals.webProduct,
  },
  {
    id: "03",
    slug: "ai-data",
    label: "AI-системы и данные",
    title: "Данные, которые помогают действовать быстрее.",
    text: "Аналитика и AI-инструменты для рабочих процессов организации.",
    scope: ["Подготовка и объединение данных", "Аналитические отчёты и панели", "AI-инструменты для рабочих процессов", "Интеграция с действующими системами"],
    outcome: "Данные доступны для анализа, а AI-инструменты помогают решать конкретные рабочие задачи.",
    tags: ["AI", "Data", "Аналитика"],
    accent: "silver",
    visual: visuals.aiData,
  },
  {
    id: "04",
    slug: "security",
    label: "Информационная безопасность",
    title: "Защита, встроенная в архитектуру.",
    text: "Аудит, управление доступом и защита данных в критических системах.",
    scope: ["Аудит информационной безопасности", "Оперативный центр информационной безопасности — ОЦИБ", "Мониторинг событий — SOC / SIEM", "Управление доступом и идентификацией — IAM", "Защита данных и сопровождение"],
    outcome: "Защита учитывается в архитектуре системы, доступах и ежедневной эксплуатации.",
    tags: ["ОЦИБ", "SOC / SIEM", "IAM", "Аудит ИБ"],
    accent: "ink",
    visual: visuals.security,
  },
  {
    id: "05",
    slug: "infrastructure",
    label: "Инфраструктура и ЦОД",
    title: "Надёжная основа для критических сервисов.",
    text: "Сети, ЦОД и отказоустойчивые платформы для критических сервисов.",
    scope: ["Проектирование сетей и ЦОД", "Серверные и облачные платформы", "Резервирование и отказоустойчивость", "Мониторинг и техническая поддержка"],
    outcome: "Вычислительная инфраструктура поддерживает работу сервисов и их дальнейшее развитие.",
    tags: ["ЦОД", "Сети", "Облака"],
    accent: "cyan",
    visual: visuals.infrastructure,
  },
  {
    id: "06",
    slug: "supply",
    label: "Поставка оборудования и ПО",
    title: "Комплектуем технологии под задачу.",
    text: "Оборудование, лицензии и инженерные решения: от подбора до ввода в работу.",
    scope: ["Подбор оборудования и лицензий", "Поставка решений ведущих производителей", "Интеграция и ввод в эксплуатацию", "Гарантийное и сервисное сопровождение"],
    outcome: "Оборудование и ПО подобраны под задачу и совместимы с вашей инфраструктурой.",
    tags: ["Hardware", "Software", "Лицензии"],
    accent: "silver",
    visual: visuals.supply,
  },
];

export const stories = [
  {
    sector: "Корпоративные системы",
    title: "Единый контур автоматизации процессов, финансов и операционного управления",
    result: "1С + ERP",
    metric: "единая среда работы",
    visual: visuals.caseAutomation,
  },
  {
    sector: "Цифровые продукты и AI",
    title: "Веб-платформа и интеллектуальные инструменты для принятия решений",
    result: "AI",
    metric: "встроен в процесс",
    visual: visuals.caseAi,
  },
  {
    sector: "Критическая инфраструктура",
    title: "Поставка, интеграция и эксплуатация защищённого технологического контура",
    result: "24/7",
    metric: "ответственность за контур",
    visual: visuals.caseInfrastructure,
  },
] as const;

export const stages = [
  ["01", "Обследование", "Фиксируем процессы, ограничения и целевой результат."],
  ["02", "Архитектура", "Собираем технологический контур, состав решений и план работ."],
  ["03", "Реализация", "Создаём, интегрируем, поставляем и вводим систему в работу."],
  ["04", "Развитие", "Сопровождаем, измеряем эффект и масштабируем результат."],
] as const;

export const partners = ["1С", "CISCO", "DELL", "KASPERSKY", "FORTINET", "VMWARE", "NEC", "ORACLE", "APC", "CITRIX", "HUAWEI", "IBM", "RED HAT", "MICROSOFT", "NETAPP", "JUNIPER", "MICRO FOCUS", "TREND MICRO"] as const;
