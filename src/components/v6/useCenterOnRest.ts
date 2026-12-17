"use client";

import { useEffect, type RefObject } from "react";

/** Пауза после последнего события прокрутки, после которой прокрутка считается законченной, мс. */
const REST_MS = 160;
/** Доводим, только если центр блока остановился не дальше этой доли экрана от центра окна. */
const REACH = 0.3;
/** Уже почти по центру — не трогаем, px. */
const SLACK = 6;
/** Доводка считается откликом на прокрутку, только если та началась с ввода не раньше, мс. */
const INPUT_WINDOW_MS = 4000;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Мягкая доводка блока к центру экрана, когда посетитель перестал листать рядом с ним:
 * обычная прокрутка браузера, без перехвата колеса. Срабатывает только после прокрутки
 * самим посетителем (колесо, касание, клавиши), не во время касания и не для блока выше
 * экрана. Любой новый ввод сразу её прерывает. При «уменьшить движение» выключена.
 */
export function useCenterOnRest(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let restTimer = 0;
    let raf = 0;
    let lastInput = -Infinity;
    let touching = false;
    let gliding = false;

    const stop = () => {
      if (!gliding) return;
      gliding = false;
      cancelAnimationFrame(raf);
    };
    const onInput = () => {
      lastInput = performance.now();
      stop();
    };
    const onTouchStart = () => {
      touching = true;
      onInput();
    };
    const onTouchEnd = () => {
      touching = false;
      lastInput = performance.now();
    };

    const glide = (by: number) => {
      const from = window.scrollY;
      const ms = Math.min(700, 320 + Math.abs(by) * 0.9);
      const t0 = performance.now();
      gliding = true;
      const step = (now: number) => {
        if (!gliding) return;
        const k = Math.min(1, (now - t0) / ms);
        window.scrollTo({ top: from + by * easeOut(k), behavior: "instant" });
        if (k < 1) raf = requestAnimationFrame(step);
        else gliding = false;
      };
      raf = requestAnimationFrame(step);
    };

    const settle = () => {
      const el = ref.current;
      if (!el || touching || gliding) return;
      if (performance.now() - lastInput > INPUT_WINDOW_MS) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.height > vh) return;
      const off = r.top + r.height / 2 - vh / 2;
      if (Math.abs(off) <= SLACK || Math.abs(off) > vh * REACH) return;
      // доводка — ответ на этот ввод; следующую ждём только после нового
      lastInput = -Infinity;
      glide(off);
    };

    const onScroll = () => {
      if (gliding) return;
      clearTimeout(restTimer);
      restTimer = window.setTimeout(settle, REST_MS);
    };

    const opts = { passive: true } as const;
    window.addEventListener("scroll", onScroll, opts);
    window.addEventListener("wheel", onInput, opts);
    window.addEventListener("keydown", onInput);
    window.addEventListener("pointerdown", onInput, opts);
    window.addEventListener("touchstart", onTouchStart, opts);
    window.addEventListener("touchend", onTouchEnd, opts);
    window.addEventListener("touchcancel", onTouchEnd, opts);
    return () => {
      clearTimeout(restTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("keydown", onInput);
      window.removeEventListener("pointerdown", onInput);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [ref]);
}
