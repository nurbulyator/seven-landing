"use client";

import Image from "next/image";
import Link from "next/link";
import { type KeyboardEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useHomeContent } from "@/components/home/HomeContent";
import { homePictureIds } from "@/site/content/home";
import { withBasePath } from "@/site/site-origin";

/**
 * «Наши направления» (/v7) — «Галерея»: одно крупное фото на всю ширину, поверх большими буквами
 * название направления и чем занимаемся; само переключается на следующее (фото растворением), под
 * фото — все шесть направлений строкой с полоской времени, клик — переход.
 */

/**
 * Структура карточек — в коде: номер, страница направления и фото по умолчанию. Тексты — из CMS
 * (directions.cards, в том же порядке), фото редактор может заменить своим (homePictureIds).
 */
const cards = [
  { id: "01", slug: "business-automation", image: "/v7/directions/automation.webp" },
  { id: "02", slug: "digital-products", image: "/v7/directions/web-product.webp" },
  { id: "03", slug: "ai-data", image: "/v7/directions/ai-data.webp" },
  { id: "04", slug: "security", image: "/v7/directions/security.webp" },
  { id: "05", slug: "infrastructure", image: "/v7/directions/infrastructure.webp" },
  { id: "06", slug: "supply", image: "/v7/directions/supply.webp" },
] as const;
const N = cards.length;

function useCards() {
  const { directions, pictures = {} } = useHomeContent();
  return {
    action: directions.action,
    list: cards.map((card, i) => ({
      ...card,
      ...directions.cards[i],
      image: withBasePath(pictures[homePictureIds.direction(i)] ?? card.image),
    })),
  };
}

/** Сдвиг карточки i относительно текущей: от −⌊N/2⌋ до ⌈N/2⌉−1 (по кругу). */
const offsetOf = (i: number, active: number) => ((((i - active) % N) + N + Math.floor(N / 2)) % N) - Math.floor(N / 2);

/**
 * Счётчик шагов: растёт сам через stepMs после каждого шага, пока вкладка видна. Текущее
 * направление — step по модулю N. setStep — ручной переход; отсчёт до следующего шага начинается
 * заново. На паузе (paused) не растёт; после паузы досчитывает оставшееся время, а не всё заново —
 * в лад с полоской времени, которая на паузе замирает.
 */
function useAutoStep(stepMs: number, paused = false) {
  const [step, setStep] = useState(0);
  const left = useRef(stepMs);
  // новый шаг — отсчёт с начала (эффект объявлен раньше, поэтому срабатывает до взвода таймера)
  useEffect(() => {
    left.current = stepMs;
  }, [stepMs, step]);
  useEffect(() => {
    if (paused) return;
    const remaining = left;
    let id = 0;
    let t0 = 0;
    const arm = (ms: number) => {
      t0 = performance.now();
      id = window.setTimeout(() => {
        if (document.hidden) arm(stepMs);
        else setStep((a) => a + 1);
      }, ms);
    };
    arm(remaining.current);
    return () => {
      window.clearTimeout(id);
      remaining.current = Math.max(0, remaining.current - (performance.now() - t0));
    };
  }, [stepMs, step, paused]);
  return [step, setStep] as const;
}

const ENTER = "animate-[dir-in_800ms_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none";

const REDUCED = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (changed) => {
      const query = matchMedia(REDUCED);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(REDUCED).matches,
    () => false,
  );
}

const roundButton =
  "grid size-12 cursor-pointer place-items-center rounded-full border border-white/60 bg-[#050708]/60 text-white backdrop-blur-md transition-[background-color,transform] duration-300 hover:scale-[1.05] hover:bg-[#050708]/80 focus-visible:outline-white";

/**
 * «Галерея»: одно крупное фото на всю ширину блока, поверх — большими буквами название направления
 * и под ним, чем мы занимаемся (заголовок, текст, теги). Сама переключается на следующее
 * направление (stepMs): фото (статичное) сменяется растворением, текст проявляется заново.
 * Под фото — все шесть направлений строкой с полоской времени у текущего: видно, чем занимаемся,
 * клик — переход. Стрелки «назад/вперёд» — в углу фото. Пока курсор на фото или фокус с клавиатуры
 * внутри — пауза; кнопка в верхнем углу останавливает показ насовсем. С «уменьшить движение» показ
 * стоит, пока его не запустят. С клавиатуры — стрелки ←/→, фокус при этом не теряется.
 */
export function GalleryShowcase({ stepMs }: { stepMs: number }) {
  // paused — курсор на фото, focused — фокус с клавиатуры внутри, stopped — выбор посетителя (null — не выбирал)
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const reduced = useReducedMotion();
  const stopped = choice ?? reduced;
  const held = stopped || paused || focused;
  const [step, setStep] = useAutoStep(stepMs, held);
  const { list, action } = useCards();
  const active = ((step % N) + N) % N;
  const d = list[active];
  const pick = (i: number) => setStep((s) => s + offsetOf(i, ((s % N) + N) % N));

  const linkRef = useRef<HTMLAnchorElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  // куда вернуть фокус после шага с клавиатуры: ссылка слайда пересоздаётся, подпись — уже другая
  const refocus = useRef<"link" | "strip" | null>(null);
  useEffect(() => {
    const strip = stripRef.current;
    const current = strip?.children[active] as HTMLElement | undefined;
    if (refocus.current === "link") linkRef.current?.focus({ preventScroll: true });
    if (refocus.current === "strip") current?.focus({ preventScroll: true });
    refocus.current = null;
    // на телефоне подписи листаются вбок: текущая всегда на виду, сама страница не двигается
    if (strip && current && strip.scrollWidth > strip.clientWidth) {
      strip.scrollTo({ left: current.offsetLeft - strip.offsetLeft, behavior: matchMedia(REDUCED).matches ? "auto" : "smooth" });
    }
  }, [step, active]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const dir = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!dir) return;
    event.preventDefault();
    refocus.current = event.target === linkRef.current ? "link" : stripRef.current?.contains(event.target as Node) ? "strip" : null;
    setStep((s) => s + dir);
  };

  return (
    <div
      role="region"
      aria-roledescription="карусель"
      aria-label="Направления"
      onKeyDown={onKeyDown}
      // только фокус с клавиатуры: после щелчка мышью показ не должен замирать
      onFocus={(event) => event.target.matches(":focus-visible") && setFocused(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(false)}
    >
      <div
        className="relative h-[min(76svh,46rem)] overflow-hidden rounded-[24px] bg-[#050708] max-md:h-[max(36rem,calc(76rem-160vw))]"
        onMouseEnter={() => window.matchMedia("(hover: hover)").matches && setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {list.map((c, i) => {
          const on = i === active;
          return (
            <div
              key={c.id}
              aria-hidden={!on}
              className={`absolute inset-0 transition-opacity duration-[1200ms] ease-out ${on ? "z-[1] opacity-100" : "opacity-0"}`}
            >
              {/* фото статичное — только смена растворением */}
              <Image src={c.image} alt={c.alt} fill sizes="(max-width: 1440px) 100vw, 1440px" className="object-cover" />
            </div>
          );
        })}
        {/* затемнение слева и снизу — под текст: белый текст читается и на светлых участках фото */}
        <div className="absolute inset-0 z-[2] bg-gradient-to-r from-[#050708]/90 via-[#050708]/65 to-transparent max-md:bg-gradient-to-t max-md:from-[#050708]/95 max-md:via-[#050708]/75 max-md:to-[#050708]/10" />
        <div className="absolute inset-x-0 bottom-0 z-[2] h-1/2 bg-gradient-to-t from-[#050708]/60 to-transparent" />

        <button
          type="button"
          onClick={() => setChoice(!stopped)}
          aria-label={stopped ? "Запустить автопоказ направлений" : "Остановить автопоказ направлений"}
          className={`absolute top-5 right-5 z-[4] sm:top-8 sm:right-8 ${roundButton}`}
        >
          <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="currentColor">
            {stopped ? <path d="M4.5 2.2v11.6L13.5 8z" /> : <path d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z" />}
          </svg>
        </button>

        {/* пока показ идёт сам, программа чтения с экрана молчит; на паузе — читает новое направление */}
        <div key={step} aria-live={held ? "polite" : "off"} className="absolute inset-0 z-[3] flex flex-col justify-end p-7 text-white sm:p-12 lg:p-16">
          <p className={`text-[1rem] font-semibold text-[#7fe3e8] tabular-nums ${ENTER}`}>
            {d.id} <span className="text-white/80">/ {list[N - 1].id}</span>
          </p>
          <h3
            className={`mt-4 max-w-[15ch] text-[clamp(2.4rem,5.6vw,5.8rem)] leading-[0.95] font-semibold tracking-[-0.045em] ${ENTER}`}
            style={{ animationDelay: "80ms" }}
          >
            {d.label}
          </h3>
          <p className={`mt-6 max-w-[38rem] text-[clamp(1.15rem,1.7vw,1.55rem)] leading-snug font-medium text-white ${ENTER}`} style={{ animationDelay: "180ms" }}>
            {d.title}
          </p>
          <p className={`mt-2 max-w-[36rem] text-[1.05rem] leading-snug text-white/90 sm:text-[1.15rem] ${ENTER}`} style={{ animationDelay: "240ms" }}>
            {d.text}
          </p>
          <div className={`mt-6 flex flex-wrap gap-2 ${ENTER}`} style={{ animationDelay: "300ms" }}>
            {d.tags.map((t, i) => (
              <span key={i} className="rounded-full border border-white/45 bg-[#050708]/45 px-3.5 py-1.5 text-[0.92rem] text-white backdrop-blur-md">
                {t}
              </span>
            ))}
          </div>
          <Link
            ref={linkRef}
            href={`/directions/${d.slug}`}
            className={`mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[0.95rem] font-medium text-[#050708] transition-[opacity,transform] duration-300 hover:scale-[1.03] hover:opacity-90 ${ENTER}`}
            style={{ animationDelay: "360ms" }}
          >
            {action}
            <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
            </svg>
          </Link>
        </div>

        {/* стрелки — в правом нижнем углу фото; на телефоне — рядом с паузой, чтобы не теснить ссылку */}
        <div className="absolute top-5 right-[4.75rem] z-[4] flex gap-2 sm:top-auto sm:right-8 sm:bottom-8">
          {([-1, 1] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              aria-label={dir < 0 ? "Предыдущее направление" : "Следующее направление"}
              onClick={() => setStep((s) => s + dir)}
              className={roundButton}
            >
              <svg viewBox="0 0 20 20" className={`size-5 ${dir < 0 ? "rotate-180" : ""}`} aria-hidden>
                <path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      {/* все направления строкой: полоска времени у текущего, клик — переход */}
      <div ref={stripRef} className="mt-5 grid grid-cols-6 gap-4 max-lg:flex max-lg:gap-3 max-lg:overflow-x-auto max-lg:[scrollbar-width:none]">
        {list.map((c, i) => {
          const on = i === active;
          return (
            <button
              key={c.id}
              type="button"
              aria-current={on || undefined}
              onClick={() => pick(i)}
              // содержимое — от верха: иначе кнопка центрирует его по высоте, и у однострочных подписей
              // полоска съезжает ниже, чем у двухстрочных
              className="group flex cursor-pointer flex-col justify-start rounded-md pt-3 pb-1 text-left outline-none max-lg:min-w-[12rem] focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="block h-1 w-full overflow-hidden rounded-full bg-fg/25 transition-colors group-hover:bg-fg/40">
                {on && (
                  <span
                    key={step}
                    className="block h-full origin-left rounded-full bg-accent-ink dark:bg-accent"
                    style={{ animation: `dir-progress ${stepMs}ms linear both`, animationPlayState: held ? "paused" : "running" }}
                  />
                )}
              </span>
              <span className={`mt-3 block text-[0.95rem] font-semibold tabular-nums transition-colors ${on ? "text-accent-ink dark:text-accent" : "text-fg/70"}`}>
                {c.id}
              </span>
              <span className={`mt-1 block text-[1.05rem] leading-snug font-medium transition-colors ${on ? "text-fg" : "text-fg/75 group-hover:text-fg"}`}>
                {c.label}
              </span>
            </button>
          );
        })}
      </div>
      {/* в карусели ссылка есть только у текущего направления — список всех страниц для чтения с экрана и поисковиков (без невидимых остановок Tab) */}
      <nav aria-label="Страницы направлений" className="sr-only">
        <ul>
          {list.map((c) => (
            <li key={c.id}>
              <Link href={`/directions/${c.slug}`} tabIndex={-1}>
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
