"use client";

import { useState } from "react";

import { heroBackgrounds, ribbonModes, useHeroVariant } from "@/components/home/heroVariant";

/**
 * ВРЕМЕННО: плашка выбора варианта первого экрана — фон и лента (см. heroVariant.ts).
 * Свёрнута в кнопку «Варианты», чтобы не мешать смотреть экран.
 */
export function HeroVariantSwitch() {
  const [variant, update] = useHeroVariant();
  const [open, setOpen] = useState(false);

  return (
    <div className="pointer-events-auto absolute top-[5rem] left-4 z-30 text-[0.8rem] sm:left-8 lg:top-[5.5rem] lg:left-14">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="hero-variant-panel"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-fg/15 bg-(--glass) px-3.5 py-1.5 font-medium text-fg/80 backdrop-blur-xl transition-colors hover:text-fg"
      >
        <span className="size-1.5 rounded-full bg-accent" aria-hidden />
        Варианты
        <span aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>

      {open && (
        <div
          id="hero-variant-panel"
          className="mt-2 w-[min(19rem,calc(100vw-2rem))] space-y-3 rounded-2xl border border-fg/10 bg-card/95 p-3 shadow-[0_18px_50px_-20px_var(--shadow)] backdrop-blur-xl"
        >
          <Group
            title="Фон"
            options={heroBackgrounds}
            value={variant.bg}
            onChange={(bg) => update({ bg })}
          />
          <Group
            title="Лента"
            options={ribbonModes}
            value={variant.ribbon}
            onChange={(ribbon) => update({ ribbon })}
          />
          <p className="text-[0.72rem] leading-snug text-muted">Временный переключатель для сравнения. Выбор запоминается в браузере.</p>
        </div>
      )}
    </div>
  );
}

function Group<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[0.7rem] font-medium tracking-[0.08em] text-muted uppercase">{title}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className="rounded-full border border-fg/15 px-3 py-1 text-fg/80 transition-colors hover:border-accent hover:text-fg aria-pressed:border-transparent aria-pressed:bg-fg aria-pressed:text-bg"
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
