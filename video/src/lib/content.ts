/**
 * Фактура ролика. Цифры — с sevenhills.kz (главная / «О компании»), направления — из «Наших направлений»
 * лендинга (src/content/v7.ts), продукты — со страницы /products/, страны — блок «Три страны» лендинга.
 */
export const facts = {
  since: 2005,
  regions: 20,
  clients: 250,
  staff: 150,
} as const;

export const directions = [
  { id: "01", icon: "ledger", label: ["1С и бизнес-", "автоматизация"] },
  { id: "02", icon: "web", label: ["Веб-системы и", "цифровые продукты"] },
  { id: "03", icon: "ai", label: ["AI-системы", "и данные"] },
  { id: "04", icon: "shield", label: ["Информационная", "безопасность"] },
  { id: "05", icon: "rack", label: ["Инфраструктура", "и ЦОД"] },
  { id: "06", icon: "box", label: ["Поставка", "оборудования и ПО"] },
] as const;

export type IconKind = (typeof directions)[number]["icon"];

export const products = [
  { name: "ERP.Бюджет", kind: "учёт и бюджет" },
  { name: "Smart Batyr", kind: "защита рабочих мест" },
  { name: "SmartCommand", kind: "мониторинг сети" },
  { name: "RFID Control", kind: "контроль носителей" },
  { name: "SH300", kind: "компьютеры Seven Hills" },
] as const;

export const ASTANA = { lat: 51.17, lon: 71.45 } as const;

export const cities = [
  { key: "kz", name: "Астана", lat: 51.17, lon: 71.45 },
  { key: "ae", name: "Дубай", lat: 25.2, lon: 55.27 },
  { key: "cz", name: "Прага", lat: 50.08, lon: 14.43 },
] as const;

/** Центры 20 областей Казахстана (17 областей и Астана, Алматы, Шымкент) — как на лендинге. */
export const REGIONS: [number, number][] = [
  [51.17, 71.45],
  [43.24, 76.89],
  [42.32, 69.59],
  [53.28, 69.39],
  [50.28, 57.21],
  [43.87, 77.07],
  [47.11, 51.92],
  [49.95, 82.61],
  [42.9, 71.37],
  [51.23, 51.37],
  [49.8, 73.1],
  [53.21, 63.62],
  [44.85, 65.51],
  [43.65, 51.2],
  [52.29, 76.97],
  [54.87, 69.15],
  [43.3, 68.25],
  [50.41, 80.23],
  [45.02, 78.37],
  [47.8, 67.71],
];
