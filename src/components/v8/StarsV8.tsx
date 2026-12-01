"use client";

import dynamic from "next/dynamic";

import { useTheme } from "@/components/ThemeToggle";

/**
 * Звёзды за двумя глобусами /v8 (первый экран и «Три страны») в тёмной теме — Galaxy из React Bits
 * (src/components/reactbits/Galaxy): без вступления с размытием, мелкие, с короткими лучами, медленно
 * плывут и мерцают. В «Трёх странах» — на всю высоту и ширину блока, гаснут только у верхней границы,
 * чтобы не было видно стыка с блоком выше.
 */

const Galaxy = dynamic(() => import("@/components/reactbits/Galaxy"), { ssr: false });

/** У верхней границы «Трёх стран» звёзды гаснут — стыка с блоком выше не видно. */
const WORLD_MASK = "linear-gradient(180deg, transparent 0, #000 90px)";

export function StarsV8({ zone }: { zone: "hero" | "world" }) {
  const dark = useTheme() === "dark";
  if (!dark) return null;
  const mask = zone === "world" ? WORLD_MASK : undefined;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0" style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}>
      <Galaxy
        starColors={["#ffffff", "#bff2ff", "#7fe3e8"]}
        transparent
        intro={false}
        starSize={0.7}
        flareIntensity={0.45}
        density={1.2}
        starSpeed={0.15}
        speed={0.6}
        rotationSpeed={0.03}
        glowIntensity={0.25}
        twinkleIntensity={0.5}
        mouseRepulsion={false}
        clickWarp={false}
      />
    </div>
  );
}
