import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { Fragment } from "react";
import { AbsoluteFill } from "remotion";

import { DARK, LIGHT, type Theme, ThemeCtx } from "./lib/theme";
import { S1_DURATION, S1Spark } from "./scenes/S1Spark";
import { S2_DURATION, S2Kazakhstan } from "./scenes/S2Kazakhstan";
import { S3_DURATION, S3Numbers } from "./scenes/S3Numbers";
import { S4_DURATION, S4Directions } from "./scenes/S4Directions";
import { S5_DURATION, S5Products } from "./scenes/S5Products";
import { S6_DURATION, S6Partners } from "./scenes/S6Partners";
import { S7_DURATION, S7Countries } from "./scenes/S7Countries";
import { S8_DURATION, S8Final } from "./scenes/S8Final";
import { zoomFade } from "./ui/zoomFade";

/** Сцены и длина перехода перед каждой (0 — склейка без перехода: вспышка сама связывает сцены). */
type Item = { name: string; Comp: React.FC; frames: number; transition: number };

export const SCENES = {
  spark: { name: "Искра", Comp: S1Spark, frames: S1_DURATION },
  kz: { name: "20 областей", Comp: S2Kazakhstan, frames: S2_DURATION },
  numbers: { name: "Цифры", Comp: S3Numbers, frames: S3_DURATION },
  directions: { name: "Направления", Comp: S4Directions, frames: S4_DURATION },
  products: { name: "Продукты", Comp: S5Products, frames: S5_DURATION },
  partners: { name: "Партнёры", Comp: S6Partners, frames: S6_DURATION },
  countries: { name: "Три страны", Comp: S7Countries, frames: S7_DURATION },
  final: { name: "Финал", Comp: S8Final, frames: S8_DURATION },
} as const;

const T = 34;

export const FULL: Item[] = [
  { ...SCENES.spark, transition: 0 },
  { ...SCENES.kz, transition: 0 },
  { ...SCENES.numbers, transition: T },
  { ...SCENES.directions, transition: T },
  { ...SCENES.products, transition: T },
  { ...SCENES.partners, transition: T },
  { ...SCENES.countries, transition: T },
  { ...SCENES.final, transition: 40 },
];

export const SHORT: Item[] = [
  { ...SCENES.spark, transition: 0 },
  { ...SCENES.kz, transition: 0 },
  { ...SCENES.numbers, transition: T },
  { ...SCENES.partners, transition: T },
  { ...SCENES.final, transition: 40 },
];

export const totalFrames = (items: Item[]) => items.reduce((acc, it) => acc + it.frames - it.transition, 0);

const Timeline: React.FC<{ items: Item[]; theme: Theme }> = ({ items, theme }) => (
  <ThemeCtx.Provider value={theme}>
    <AbsoluteFill style={{ background: theme.bg }}>
      <TransitionSeries>
        {items.map(({ name, Comp, frames, transition }, i) => (
          <Fragment key={name}>
            {i > 0 && transition > 0 && <TransitionSeries.Transition presentation={zoomFade()} timing={linearTiming({ durationInFrames: transition })} />}
            <TransitionSeries.Sequence durationInFrames={frames} name={name}>
              <Comp />
            </TransitionSeries.Sequence>
          </Fragment>
        ))}
      </TransitionSeries>
    </AbsoluteFill>
  </ThemeCtx.Provider>
);

export const Promo: React.FC = () => <Timeline items={FULL} theme={DARK} />;
export const PromoShort: React.FC = () => <Timeline items={SHORT} theme={DARK} />;
export const PromoLight: React.FC = () => <Timeline items={FULL} theme={LIGHT} />;
export const PromoLightShort: React.FC = () => <Timeline items={SHORT} theme={LIGHT} />;

/** Сцена отдельно, в нужной теме — для Studio и проверочных кадров. */
export const withTheme = (Comp: React.FC, theme: Theme): React.FC => {
  const Themed: React.FC = () => (
    <ThemeCtx.Provider value={theme}>
      <Comp />
    </ThemeCtx.Provider>
  );
  return Themed;
};
