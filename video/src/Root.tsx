import { Composition, Folder } from "remotion";

import { FPS } from "./lib/brand";
import "./lib/fonts";
import { DARK, LIGHT } from "./lib/theme";
import { FULL, Promo, PromoLight, PromoLightShort, PromoShort, SCENES, SHORT, totalFrames, withTheme } from "./Promo";

const sceneList = Object.entries(SCENES);
const light = sceneList.map(([id, s]) => [id, s, withTheme(s.Comp, LIGHT)] as const);
const dark = sceneList.map(([id, s]) => [id, s, withTheme(s.Comp, DARK)] as const);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="PromoLight" component={PromoLight} durationInFrames={totalFrames(FULL)} fps={FPS} width={1920} height={1080} />
    <Composition id="PromoLightVertical" component={PromoLightShort} durationInFrames={totalFrames(SHORT)} fps={FPS} width={1080} height={1920} />
    <Composition id="Promo" component={Promo} durationInFrames={totalFrames(FULL)} fps={FPS} width={1920} height={1080} />
    <Composition id="PromoVertical" component={PromoShort} durationInFrames={totalFrames(SHORT)} fps={FPS} width={1080} height={1920} />
    <Folder name="ScenesLight">
      {light.map(([id, s, C]) => (
        <Composition key={id} id={`light-${id}`} component={C} durationInFrames={s.frames} fps={FPS} width={1920} height={1080} />
      ))}
      {light.map(([id, s, C]) => (
        <Composition key={`v${id}`} id={`vlight-${id}`} component={C} durationInFrames={s.frames} fps={FPS} width={1080} height={1920} />
      ))}
    </Folder>
    <Folder name="ScenesDark">
      {dark.map(([id, s, C]) => (
        <Composition key={id} id={`scene-${id}`} component={C} durationInFrames={s.frames} fps={FPS} width={1920} height={1080} />
      ))}
      {dark.map(([id, s, C]) => (
        <Composition key={`v${id}`} id={`vscene-${id}`} component={C} durationInFrames={s.frames} fps={FPS} width={1080} height={1920} />
      ))}
    </Folder>
  </>
);
