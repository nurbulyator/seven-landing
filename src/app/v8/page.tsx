import type { Metadata } from "next";

import { FactsV3 } from "@/components/v3/sections/FactsV3";
import { HeaderV6 } from "@/components/v6/HeaderV6";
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
import { trust } from "@/content/site";

export const metadata: Metadata = {
  title: "Seven Hills of Kazakhstan — версия 8",
  robots: { index: false },
};

/**
 * /v8 — копия /v7 с одним первым экраном: «Глобус» (Казахстан, 20 областей → логотип), без переключателей
 * «Версия» и «Фон» и без вступления «Одна команда на весь цикл»: с прокруткой камера отъезжает, нить
 * с границы Казахстана спиралью обматывает глобус, уходит к ролику, и он раскрывается из своего угла.
 * Дальше — как в /v7, но лента не обрывается после «Направлений»: волной проходит за карточками
 * «Почему нам доверяют» и кольцом обвивает глобус «Три страны».
 */
const links = [
  { href: "#about", label: "О компании" },
  { href: "#directions", label: "Направления" },
  { href: "#world", label: "География" },
];

export default function V8Page() {
  return (
    <PageGLV8>
      <HeaderV6 specular links={links} />
      {/* первое же движение колеса запускает захват: одним проигрышем камера отъезжает, лента обходит
          глобус и доходит до ролика, ролик раскрывается; вверх — так же обратно к первому экрану */}
      <SmoothScroll reelFrom={0} reelMs={2000} landing={false} />
      <main>
        <HeroV8 />
        <ReelV6 seed promo />
        <NumbersV7 />
        <DirectionsV7 backdrop={<AtmosphereV8 zone="dirs" />} />
        <FactsV3
          ribbonCards
          backdrop={<AtmosphereV8 zone="facts" />}
          lead={<p className="max-w-[34rem] text-[1.1rem] leading-relaxed text-fg/75 sm:text-[1.25rem]">{trust.title}</p>}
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
