import { useFrame, useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { type ReactNode, useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { useTheme } from "../lib/theme";
import { useFontsReady } from "./textures";

/** Окружение для металла и стекла — студийная комната, без внешних HDR. */
const Env: React.FC<{ intensity: number }> = ({ intensity }) => {
  const { gl, scene } = useThree();
  const tex = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  useLayoutEffect(() => {
    scene.environment = tex;
    scene.environmentIntensity = intensity;
  }, [scene, tex, intensity]);
  return null;
};

/** Постобработка: свечение, виньетка, ACES. Собирается синхронно и рисует кадр в useFrame (его зовёт advance() Remotion). */
const Post: React.FC<{ bloom: number; threshold: number; light: boolean }> = ({ bloom, threshold, light }) => {
  const { gl, scene, camera, size } = useThree();
  const fx = useMemo(() => {
    gl.toneMapping = THREE.NoToneMapping;
    const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    composer.addPass(new RenderPass(scene, camera));
    const bloomFx = new BloomEffect({ mipmapBlur: true, intensity: bloom, luminanceThreshold: threshold, luminanceSmoothing: 0.25, radius: 0.82 });
    // в светлой теме свечения нет (фон и так светлый), виньетка едва заметна, кривая — линейная: фон остаётся #fbfbfa, как у лендинга
    const effects = light
      ? [new VignetteEffect({ offset: 0.35, darkness: 0.16 }), new ToneMappingEffect({ mode: ToneMappingMode.LINEAR })]
      : [bloomFx, new VignetteEffect({ offset: 0.3, darkness: 0.6 }), new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })];
    composer.addPass(new EffectPass(camera, ...effects));
    return { composer, bloomFx };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, light]);
  fx.bloomFx.intensity = bloom * 0.8;
  fx.bloomFx.luminanceMaterial.threshold = threshold;
  useLayoutEffect(() => fx.composer.setSize(size.width, size.height), [fx, size.width, size.height]);
  useFrame(() => fx.composer.render(), 1);
  return null;
};

type Props = {
  children: ReactNode;
  fov?: number;
  bloom?: number;
  threshold?: number;
  envIntensity?: number;
  background?: string;
};

/** Холст сцены: фон, окружение, свечение (bloom), виньетка и тональная кривая. */
export const Scene3D: React.FC<Props> = ({ children, fov = 35, bloom = 1.1, threshold = 0.22, envIntensity = 0.6, background: bgProp }) => {
  const { width, height } = useVideoConfig();
  const theme = useTheme();
  const background = bgProp ?? theme.bg;
  // холст монтируем, когда шрифт загружен: надписи-текстуры рисуются сразу при создании сцены
  const ready = useFontsReady();
  if (!ready) return <AbsoluteFill style={{ background }} />;
  return (
    <AbsoluteFill style={{ background }}>
      <ThreeCanvas
        width={width}
        height={height}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance", stencil: false }}
        camera={{ fov, near: 0.01, far: 500, position: [0, 0, 10] }}
      >
        <color attach="background" args={[background]} />
        <Env intensity={theme.light ? envIntensity * 1.25 : envIntensity} />
        {children}
        <Post bloom={bloom} threshold={threshold} light={theme.light} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Камера сцены: позиция, цель, угол обзора и крен — чистая функция кадра. */
export const Rig: React.FC<{ position: THREE.Vector3Tuple; target: THREE.Vector3Tuple; fov?: number; roll?: number }> = ({
  position,
  target,
  fov,
  roll = 0,
}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...position);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(...target);
    if (fov) camera.fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Вертикальный кадр: камеру отодвигаем, чтобы сцена влезла по ширине. */
export function useAspect() {
  const { width, height } = useVideoConfig();
  const aspect = width / height;
  return { aspect, portrait: aspect < 1, fit: aspect < 1 ? Math.min(2.1, (16 / 9 / aspect) * 0.62) : 1, scale: height / 1080 };
}
