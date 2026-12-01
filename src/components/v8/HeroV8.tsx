"use client";

import dynamic from "next/dynamic";

import SpecularButton from "@/components/reactbits/SpecularButton";
import { heroV3 } from "@/content/v3";
import { scrollToSection } from "@/lib/scroll";

/** Облёт Казахстана — отдельным чанком и только на клиенте. */
const HeroGlobe = dynamic(() => import("@/components/v7/HeroGlobe").then((m) => m.HeroGlobe), { ssr: false });

/**
 * Первый экран /v8 — вариант «Глобус» из /v7 без переключателей «Версия» и «Фон»:
 * облёт Казахстана с продуктами из частиц, тёмная карточка, кнопки «Specular Button».
 */
export function HeroV8() {
  return (
    <section id="top" className="relative px-2.5 pt-[4.25rem] sm:px-4">
      <div
        data-ribbon="hero"
        className="relative h-[calc(100svh-5.75rem)] min-h-[34rem] overflow-hidden rounded-[2rem] bg-[radial-gradient(120%_90%_at_70%_40%,#13201f_0%,#070c0e_60%)]"
      >
        <HeroGlobe />

        <div className="pointer-events-none relative z-10 flex h-full flex-col justify-end p-6 text-white sm:p-10 lg:p-14">
          <p className="text-[0.95rem] font-medium text-[#7fe3e8]">{heroV3.eyebrow}</p>
          <h1 className="mt-3 text-[clamp(2.2rem,7.4vw,7.2rem)] leading-[0.95] font-semibold tracking-[-0.045em]">
            {heroV3.title.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
          <div className="mt-6 flex flex-col items-start gap-6">
            <p className="max-w-[32rem] text-[1.05rem] leading-snug text-white/75 sm:text-[1.2rem]">{heroV3.lead}</p>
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
                {heroV3.primary}
              </SpecularButton>
              <SpecularButton
                size="md"
                radius={999}
                glow={0}
                blur={12}
                tint="#ffffff"
                tintOpacity={0.12}
                textColor="#ffffff"
                lineColor="#ffffff"
                baseColor="#5b6466"
                onClick={() => scrollToSection("directions")}
                className="whitespace-nowrap"
              >
                {heroV3.secondary}
              </SpecularButton>
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden className="flex items-center justify-between px-1 py-3 text-[0.72rem] font-medium tracking-[0.08em] text-muted uppercase">
        <span>+</span>
        <span className="hidden sm:inline">+</span>
        <span>Листайте</span>
        <span className="hidden sm:inline">+</span>
        <span>+</span>
      </div>
    </section>
  );
}
