"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";

import { SEVEN_PATH } from "@/components/Logo";
import { reelProgress, usePageGL } from "@/components/v3/gl/PageGL";
import { useCenterOnRest } from "@/components/v6/useCenterOnRest";
import { useHomeContent } from "@/components/home/HomeContent";
import { withBasePath } from "@/site/site-origin";

/** Подпись коридора ЦОД — только для варианта без промо (promo=false). */
const corridorCaption = "ЦОД, серверные, сети — то, на чём держатся информационные системы.";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Сколько места остаётся между разведёнными словами и краем окна. */
const EDGE_PX = 12;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

// телефон в портрете — вертикальная версия промо (карточка там выше ширины)
const PORTRAIT = "(max-width: 639px) and (orientation: portrait)";
function usePortrait() {
  return useSyncExternalStore(
    (cb) => {
      const mq = matchMedia(PORTRAIT);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => matchMedia(PORTRAIT).matches,
    () => false,
  );
}

/**
 * Большой ролик /v6 — как PLAY ▶ REEL у lusion, только SEVEN «7» HILLS. Слова стоят в центре
 * будущего ролика: пока карточка из вступления летит сюда, они широко разведены и видны под ней
 * цветом текста страницы; по мере полёта сходятся, а когда под них приезжает видео — белеют.
 * В конце между ними раскрывается капсула со знаком «7» — как кнопка ▶ у lusion.
 * Шкала p та же, что у полёта карточки в PageGL.
 * seed (/v8, вступления нет) — видео не вылетает из карточки вступления, а раскрывается из правого
 * верхнего угла самого ролика (data-ribbon="reel-seed" — точка в углу): тот же полёт углов и изгиб.
 * promo (/v8) — светлый ролик (video/film) в обеих темах, на телефоне — вертикальный.
 * Пока карточка летит, ролик стоит на первом кадре и слова не белеют; когда она встала на место,
 * слова гаснут и ролик идёт с начала. Вне экрана — пауза, при прокрутке назад вверх — снова к началу.
 * Остановились рядом с роликом — страница сама мягко доводит его к центру (useCenterOnRest).
 */
export function ReelV6({ seed = false, promo = false }: { seed?: boolean; promo?: boolean } = {}) {
  const { reel } = useHomeContent();
  const reelPromo = reel;
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLSpanElement>(null);
  const rightRef = useRef<HTMLSpanElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const gl = usePageGL();
  const portrait = usePortrait();
  // перестали листать рядом с роликом — страница мягко доводит его к центру экрана
  useCenterOnRest(boxRef);
  // open — карточка встала и ролик показан (слова погашены); playing — для подписи кнопки
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const ctl = useRef({ open: false, timer: 0, userPaused: false, offscreen: false, preview: false });
  // Сразу берём только начало файла (первый кадр для карточки), а целиком
  // качаем с первой прокруткой или чуть позже загрузки страницы — не отнимаем канал у первого экрана
  const [eager, setEager] = useState(!promo);
  useEffect(() => {
    if (eager) return;
    const go = () => setEager(true);
    const events = ["scroll", "wheel", "touchstart", "keydown"] as const;
    for (const e of events) window.addEventListener(e, go, { once: true, passive: true });
    let timer = 0;
    const later = () => (timer = window.setTimeout(go, 2500));
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
      for (const e of events) window.removeEventListener(e, go);
      window.removeEventListener("load", later);
      clearTimeout(timer);
    };
  }, [eager]);

  const name = `seven-hills-02${portrait ? "-vertical" : ""}`;
  const src = withBasePath(promo ? `/v8/media/${name}.mp4` : "/v2/media/corridor.mp4");
  const poster = withBasePath(promo ? `/v8/media/${name}.jpg` : "/v2/media/corridor.jpg");

  useEffect(() => {
    const b = boxRef.current;
    const video = videoRef.current;
    const a = document.querySelector<HTMLElement>(`[data-ribbon="${seed ? "reel-seed" : "intro-card"}"]`);
    if (!b || !video || !a || !gl) return;
    // /v8: ролик раскрывается, когда лента доходит до его угла (ribbonRouteV8), а не сразу при въезде
    return gl.morph({ a, b, video, dip: "dip", delay: seed ? 0.35 : 0, manual: promo });
  }, [gl, seed, promo]);

  useEffect(() => {
    const c = ctl.current;
    // «уменьшить движение» — ролик сам не запускается, только по кнопке
    c.userPaused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reset = () => {
      const v = videoRef.current;
      clearTimeout(c.timer);
      c.timer = 0;
      c.open = false;
      setOpen(false);
      if (v) {
        v.pause();
        v.currentTime = 0;
      }
    };

    const pauseOffscreen = () => {
      const v = videoRef.current;
      clearTimeout(c.timer);
      c.timer = 0;
      if (v && !v.paused) {
        v.pause();
        c.offscreen = true;
      }
    };
    const onVisibility = () => {
      if (document.hidden) pauseOffscreen();
    };
    if (promo) document.addEventListener("visibilitychange", onVisibility);
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const b = boxRef.current;
      if (!b) return;
      const r = b.getBoundingClientRect();
      const vh = window.innerHeight;
      const v = videoRef.current;
      if (document.hidden || r.bottom < 0 || r.top > vh) {
        if (promo) pauseOffscreen();
        return;
      }
      const p = promo ? reelProgress(r, vh) : clamp01((vh * 0.98 - r.top) / (vh * 0.86));
      if (promo && v) {
        if (c.offscreen) {
          c.offscreen = false;
          if (c.open && !c.userPaused) v.play().catch(() => {});
        }
        if (p >= 0.97 && !c.open && !c.timer) {
          c.timer = window.setTimeout(() => {
            c.timer = 0;
            c.open = true;
            setOpen(true);
            // До ручного запуска показываем кадр с названием компании.
            c.preview = c.userPaused;
            v.currentTime = c.preview ? 3.5 : 0;
            if (!c.userPaused) v.play().catch(() => {});
          }, 450);
        } else if (p < 0.85 && (c.open || c.timer)) {
          reset();
        }
      }
      // слова попадают на экран примерно с середины полёта — сходятся они именно там, на виду
      const meet = clamp01((p - 0.45) / 0.55);
      // разводим не дальше края окна: иначе на телефоне «HILLS» выезжало за экран и страница
      // получала горизонтальную прокрутку
      const words = rightRef.current;
      const room = words ? document.documentElement.clientWidth - (r.left + words.offsetLeft + words.offsetWidth) - EDGE_PX : 0;
      const apart = (1 - meet * meet * (3 - 2 * meet)) * Math.max(0, Math.min(window.innerWidth * 0.32, room));
      if (leftRef.current) leftRef.current.style.transform = `translateX(${-apart}px)`;
      if (rightRef.current) rightRef.current.style.transform = `translateX(${apart}px)`;
      // В обеих темах у промо светлый первый кадр, у коридора ЦОД тёмный.
      wordsRef.current?.style.setProperty("--on-video", String(clamp01((p - 0.55) / 0.25)));
      if (markRef.current) {
        const k = ease(clamp01((p - 0.7) / 0.3));
        markRef.current.style.width = `${k * 1.9}em`;
        markRef.current.style.opacity = String(k);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
      clearTimeout(c.timer);
    };
  }, [promo]);

  // При повороте телефона меняется файл. Смена темы не прерывает просмотр.
  useEffect(() => {
    const v = videoRef.current;
    const c = ctl.current;
    if (promo && v && c.open && !c.userPaused && !c.offscreen) v.play().catch(() => {});
  }, [promo, src]);

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (ctl.current.preview) {
      v.currentTime = 0;
      ctl.current.preview = false;
    }
    ctl.current.userPaused = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  // промо — ровно в пропорции ролика (16:9, на телефоне в портрете 9:16), не выше 82% экрана:
  // окно шире кадра обрезало бы верх и низ ролика. Коридор ЦОД — фон, его можно обрезать.
  const h = promo
    ? "aspect-video w-[min(100%,calc(82svh*16/9))] max-sm:portrait:aspect-[9/16] max-sm:portrait:w-[min(100%,calc(82svh*9/16))]"
    : "h-[min(82svh,56vw)] min-h-[22rem]";

  return (
    <section
      data-ribbon="reel"
      aria-label={promo ? reelPromo.label : "Видео: центр обработки данных"}
      className="overflow-x-clip px-2.5 pb-20 sm:px-4 lg:pb-28"
    >
      <div className={promo ? `relative mx-auto ${h}` : undefined}>
      <div ref={boxRef} data-ribbon="reel-card" className={`relative overflow-hidden rounded-[28px] ${promo ? "h-full w-full" : h}`}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          muted={muted}
          loop
          autoPlay={!promo}
          playsInline
          preload={eager ? "auto" : "metadata"}
          aria-hidden={!promo}
          aria-label={promo ? reelPromo.label : undefined}
          aria-description={promo ? reel.caption : undefined}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="gl-hide absolute inset-0 h-full w-full object-cover"
        />
        {seed && <div aria-hidden data-ribbon="reel-seed" className="pointer-events-none absolute top-0 right-0 size-0" />}
        {promo && (
          <div
            inert={!open}
            className={`absolute right-4 bottom-4 z-20 flex items-center rounded-full bg-bg/90 text-[0.9rem] font-medium text-fg shadow-md backdrop-blur-md transition-opacity duration-500 sm:right-6 sm:bottom-6 ${open ? "opacity-100" : "opacity-0"}`}
          >
            <button
              type="button"
              onClick={() => setMuted((value) => !value)}
              aria-label={muted ? "Включить звук" : "Выключить звук"}
              className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-bg"
            >
              {muted ? <VolumeX size={19} aria-hidden /> : <Volume2 size={19} aria-hidden />}
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? `${reelPromo.pause}: ${reelPromo.label}` : `${reelPromo.play}: ${reelPromo.label}`}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-full pr-4 pl-2 hover:bg-bg"
            >
              <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
                {playing ? <path d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z" /> : <path d="M4.5 2.2v11.6L13.5 8z" />}
              </svg>
              {playing ? reelPromo.pause : reelPromo.play}
            </button>
          </div>
        )}
      </div>
      <div
        ref={wordsRef}
        aria-hidden
        style={{ color: `color-mix(in srgb, var(--fg), ${promo ? "#0b2226" : "#fff"} calc(var(--on-video, 0) * 100%))` }}
        className={`pointer-events-none z-10 flex items-center justify-center gap-[0.25em] text-[clamp(2.4rem,7vw,7rem)] leading-none font-semibold tracking-[-0.05em] transition-opacity duration-700 ${
          promo ? "absolute inset-0" : `relative ${h} -mt-[max(min(82svh,56vw),22rem)]`
        } ${open ? "opacity-0" : "opacity-100"}`}
      >
        <span ref={leftRef} className="will-change-transform">
          {reel.left}
        </span>
        <span
          ref={markRef}
          className="grid h-[0.9em] w-0 shrink-0 place-items-center overflow-hidden rounded-full bg-white/85 text-[#00bbc4] opacity-0 backdrop-blur-md"
        >
          <svg viewBox="0 0 203.3 285.92" className="h-[0.46em] w-auto shrink-0" aria-hidden>
            <path d={SEVEN_PATH} fill="currentColor" />
          </svg>
        </span>
        <span ref={rightRef} className="will-change-transform">
          {reel.right}
        </span>
      </div>
      </div>
      <p className="mx-auto mt-6 max-w-[90rem] px-3 text-[1.05rem] leading-snug text-muted sm:px-6">
        {promo ? reel.caption : corridorCaption}
      </p>
    </section>
  );
}
