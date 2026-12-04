"use client";

import { useHomeContent } from "@/components/home/HomeContent";
import { SiteHeader } from "@/components/site/SiteHeader";
import { FactsV3 } from "@/components/v3/sections/FactsV3";
import { PartnersLoop } from "@/components/v6/PartnersLoop";
import { ReelV6 } from "@/components/v6/ReelV6";
import { SmoothScroll } from "@/components/v6/SmoothScroll";
import { ContactV7 } from "@/components/v7/ContactV7";
import { DirectionsV7 } from "@/components/v7/DirectionsV7";
import { NumbersV7 } from "@/components/v7/NumbersV7";
import { WordmarkLoop } from "@/components/v7/WordmarkLoop";
import { WorldV7 } from "@/components/v7/WorldV7";
import { AtmosphereV8 } from "@/components/v8/AtmosphereV8";
import { HeroV8 } from "@/components/v8/HeroV8";
import { PageGLV8 } from "@/components/v8/PageGLV8";
import { StarsV8 } from "@/components/v8/StarsV8";

/**
 * Главная: первый экран «Глобус» (Казахстан, 20 областей → логотип). С прокруткой камера отъезжает,
 * нить с границы Казахстана спиралью обматывает глобус, уходит к ролику, и он раскрывается из своего
 * угла. Дальше лента проходит под цифрами «О компании», за галереей направлений, волной за карточками
 * «Почему нам доверяют» и кольцом обвивает глобус «Три страны». Тексты — из CMS (HomeContentProvider),
 * общий для страницы и предпросмотра в CMS.
 */
export function HomeView() {
  const { about } = useHomeContent();
  return (
    <PageGLV8>
      <SiteHeader />
      {/* первое же движение колеса запускает захват: одним проигрышем камера отъезжает, лента обходит
          глобус и доходит до ролика, ролик раскрывается; вверх — так же обратно к первому экрану */}
      <SmoothScroll reelFrom={0} reelMs={2000} landing={false} />
      <main>
        <HeroV8 />
        <ReelV6 seed promo />
        {/* счёт цифр запускается один раз: новая цифра из предпросмотра CMS — новый блок */}
        <NumbersV7 key={about.metrics.map((m) => m.value).join("|")} />
        <DirectionsV7 backdrop={<AtmosphereV8 zone="dirs" />} />
        <FactsV3
          ribbonCards
          backdrop={<AtmosphereV8 zone="facts" />}
          lead
          vendors={
            <>
              <PartnersLoop />
              {/* под логотипами — «SEVEN HILLS OF KAZAKHSTAN», едет в обратную сторону */}
              <div className="mt-8 lg:mt-12">
                <WordmarkLoop />
              </div>
            </>
          }
        />
        {/* в тёмной теме за глобусом — звёзды Galaxy на весь блок, к верхней границе гаснут */}
        <WorldV7
          ribbonBall
          backdrop={
            <>
              <StarsV8 zone="world" />
              <AtmosphereV8 zone="world" darkOff />
            </>
          }
        />
        <ContactV7 />
      </main>
    </PageGLV8>
  );
}
