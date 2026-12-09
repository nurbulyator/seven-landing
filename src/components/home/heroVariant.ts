"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * ВРЕМЕННО: варианты первого экрана главной для сравнения — фон и лента. Выбор хранится в
 * localStorage и выставляется на <html> атрибутами data-hero-bg и data-ribbon: фон меняет CSS
 * (globals.css, «Варианты первого экрана»), ленту читают WebGL-слой страницы (PageGL) и нить
 * глобуса (HeroGlobeV8). Когда вариант выберут, переключатель (HeroVariantSwitch) и этот модуль
 * удаляются, а выбранные значения становятся обычными стилями.
 */

export const heroBackgrounds = [
  { id: "page", label: "Общий фон" },
  { id: "white", label: "Белый" },
  { id: "current", label: "Текущий" },
  { id: "mist", label: "Дымка" },
] as const;

export const ribbonModes = [
  { id: "on", label: "Как сейчас" },
  { id: "soft", label: "Прозрачнее" },
  { id: "off", label: "Убрать" },
] as const;

export type HeroBackground = (typeof heroBackgrounds)[number]["id"];
export type RibbonMode = (typeof ribbonModes)[number]["id"];

/** Непрозрачность ленты в варианте «прозрачнее». */
export const RIBBON_SOFT_MIX = 0.32;

const STORAGE_KEY = "sh-hero-variant";
type Variant = { bg: HeroBackground; ribbon: RibbonMode };

const DEFAULTS: Variant = { bg: "page", ribbon: "on" };

function read(): Variant {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Variant>;
    return {
      bg: heroBackgrounds.some((b) => b.id === saved.bg) ? saved.bg! : DEFAULTS.bg,
      ribbon: ribbonModes.some((r) => r.id === saved.ribbon) ? saved.ribbon! : DEFAULTS.ribbon,
    };
  } catch {
    return DEFAULTS;
  }
}

function apply(v: Variant) {
  const root = document.documentElement;
  root.dataset.heroBg = v.bg;
  root.dataset.ribbon = v.ribbon;
}

let current: Variant | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
// один и тот же объект, пока вариант не сменили: useSyncExternalStore сравнивает по ссылке
const snapshot = () => (current ??= read());
const serverSnapshot = () => DEFAULTS;

function update(patch: Partial<Variant>) {
  current = { ...snapshot(), ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // приватный режим без хранилища: вариант живёт до перезагрузки
  }
  listeners.forEach((listener) => listener());
}

/** Текущий вариант и его смена; на <html> выставляется, пока смонтирован первый экран. */
export function useHeroVariant() {
  const variant = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  useEffect(() => {
    apply(variant);
    return () => {
      // на других страницах ленту не трогаем
      delete document.documentElement.dataset.heroBg;
      delete document.documentElement.dataset.ribbon;
    };
  }, [variant]);

  return [variant, update] as const;
}
