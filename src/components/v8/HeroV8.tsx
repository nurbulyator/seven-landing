"use client";

import dynamic from "next/dynamic";

import { Lines, useHomeContent } from "@/components/home/HomeContent";
import SpecularButton from "@/components/reactbits/SpecularButton";
import { useTheme } from "@/components/ThemeToggle";
import { AtmosphereV8 } from "@/components/v8/AtmosphereV8";
import { StarsV8 } from "@/components/v8/StarsV8";
import { scrollToSection } from "@/lib/scroll";

/** Глобус с Казахстаном и сборкой логотипа — отдельным чанком и только на клиенте. */
const HeroGlobeV8 = dynamic(() => import("@/components/v8/HeroGlobeV8").then((m) => m.HeroGlobeV8), { ssr: false });

/**
 * Первый экран /v8 — вариант «Глобус» из /v7 без переключателей «Версия» и «Фон» и без облёта
 * продуктов: глобус → Казахстан и 20 огоньков областей → логотип; продукты — плашкой справа вверху.
 * С прокруткой камера отъезжает, нить спиралью сматывается с шара и уходит к ролику (ribbonRouteV8).
 * Без рамки, фон «дымка» (.hero-backdrop в globals.css), нить с шара не рисуется (SHOW_BAND
 * в HeroGlobeV8). Кнопки «Specular Button».
 */
export function HeroV8() {
  const dark = useTheme() === "dark";
  const { hero } = useHomeContent();
  return (
    <section id="top" data-hero className="relative pt-[4.25rem]">
      {/* фон первого экрана — во всю ширину, без рамки, от верха окна до полосы «листайте» */}
      <div aria-hidden className="hero-backdrop" />
      <div data-ribbon="hero" className="relative grid min-h-[max(34rem,calc(100svh-5.75rem))] overflow-hidden">
        <HeroGlobeV8 backdrop={<AtmosphereV8 zone="hero" darkOff />} starfield={<StarsV8 zone="hero" />} />

        {/* на вертикальном экране сверху — место плашки продуктов и карты: на невысоком телефоне блок растёт, а не накладывается */}
        <div className="pointer-events-none relative z-10 flex flex-col justify-end p-6 text-fg sm:p-10 lg:p-14 portrait:pt-[22rem]">
          <p className="text-[0.95rem] font-medium text-accent-ink dark:text-[#7fe3e8]">{hero.eyebrow}</p>
          <h1 className="mt-3 text-[clamp(2.2rem,7.4vw,7.2rem)] leading-[0.95] font-semibold tracking-[-0.045em]">
            {hero.heading.map((line, i) => (
              <span key={i} className="block">
                <Lines text={line} />
              </span>
            ))}
          </h1>
          <div className="mt-6 flex flex-col items-start gap-6">
            <p className="max-w-[32rem] text-[1.05rem] leading-snug text-fg/75 sm:text-[1.2rem]">{hero.lead}</p>
            <div className="pointer-events-auto flex flex-wrap gap-3">
              <SpecularButton
                size="md"
                radius={999}
                glow={0}
                tint="#00bbc4"
                tintOpacity={1}
                textColor="#050708"
                lineColor="#ffffff"
                baseColor="#00828a"
                onClick={() => scrollToSection("contact")}
                className="whitespace-nowrap"
              >
                {hero.primary}
              </SpecularButton>
              <SpecularButton
                size="md"
                radius={999}
                glow={0}
                blur={12}
                tint={dark ? "#ffffff" : "#111618"}
                tintOpacity={dark ? 0.12 : 0.06}
                textColor={dark ? "#ffffff" : "#111618"}
                lineColor="#ffffff"
                baseColor={dark ? "#5b6466" : "#9aa5a7"}
                onClick={() => scrollToSection("directions")}
                className="whitespace-nowrap"
              >
                {hero.secondary}
              </SpecularButton>
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden className="relative flex items-center justify-between px-3.5 py-3 text-[0.72rem] sm:px-5 font-medium tracking-[0.08em] text-muted uppercase">
        <span>+</span>
        <span className="hidden sm:inline">+</span>
        <span>{hero.scroll}</span>
        <span className="hidden sm:inline">+</span>
        <span>+</span>
      </div>
    </section>
  );
}
