import type { Metadata } from "next";

import { FactsV3 } from "@/components/v3/sections/FactsV3";
import { HeaderV6 } from "@/components/v6/HeaderV6";
import { PartnersLoop } from "@/components/v6/PartnersLoop";
import { ReelV6 } from "@/components/v6/ReelV6";
import { SmoothScroll } from "@/components/v6/SmoothScroll";
import { ContactV7 } from "@/components/v7/ContactV7";
import { DirectionsV7 } from "@/components/v7/DirectionsV7";
import { IntroV7 } from "@/components/v7/IntroV7";
import { NumbersV7 } from "@/components/v7/NumbersV7";
import { WordmarkLoop } from "@/components/v7/WordmarkLoop";
import { WorldV7 } from "@/components/v7/WorldV7";
import { HeroV8 } from "@/components/v8/HeroV8";
import { PageGLV8 } from "@/components/v8/PageGLV8";
import { trust } from "@/content/site";

export const metadata: Metadata = {
  title: "Seven Hills of Kazakhstan — версия 8",
  robots: { index: false },
};

/**
 * /v8 — копия /v7 с одним первым экраном: «Глобус» (Казахстан, 20 областей → логотип), без переключателей
 * «Версия» и «Фон». Всё ниже первого экрана — как в /v7.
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
      {/* второе движение колеса уже запускает захват: лента сама доходит до ролика и переносит карточку */}
      <SmoothScroll reelFrom={0.16} reelMs={2200} landing={false} />
      <main>
        <HeroV8 />
        <IntroV7 />
        <ReelV6 />
        <NumbersV7 />
        <DirectionsV7 />
        <FactsV3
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
        <WorldV7 />
        <ContactV7 />
      </main>
    </PageGLV8>
  );
}
