import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

import { easeInOutCubic, easeOutCubic, prog } from "../lib/anim";
import { useTheme } from "../lib/theme";
import { ONEST } from "../lib/fonts";

/** Вход/выход надписи: подъём из-под маски с расфокусом, уход вверх. */
function useInOut(start: number, end: number) {
  const f = useCurrentFrame();
  const i = prog(f, start, start + 40, easeOutCubic);
  const o = prog(f, end - 24, end, easeInOutCubic);
  return { f, i, o };
}

type Place = { left?: number; right?: number; top?: number; bottom?: number; align?: "left" | "center" | "right" };

/** Крупная цифра с подписью. value — строка или число (тогда с отсчётом). */
export const Stat: React.FC<
  Place & {
    value: string;
    suffix?: string;
    label?: string;
    eyebrow?: string;
    start: number;
    end: number;
    size?: number;
  }
> = ({ value, suffix, label, eyebrow, start, end, size = 260, align = "left", ...place }) => {
  const { f, i, o } = useInOut(start, end);
  const theme = useTheme();
  const { height, width } = useVideoConfig();
  const k = width < height ? (width / 1080) * 0.92 : Math.min(width, height * (16 / 9)) / 1920;
  const chars = [...value];
  const pos: CSSProperties = {
    position: "absolute",
    ...(place.left !== undefined ? { left: place.left * k } : {}),
    ...(place.right !== undefined ? { right: place.right * k } : {}),
    ...(place.top !== undefined ? { top: place.top * (height / 1080) } : {}),
    ...(place.bottom !== undefined ? { bottom: place.bottom * (height / 1080) } : {}),
    textAlign: align,
    fontFamily: ONEST,
    color: theme.fg,
    opacity: 1 - o,
    transform: `translateY(${-o * 24 * k}px)`,
    filter: `blur(${o * 5}px)`,
  };
  return (
    <div style={pos}>
      {eyebrow && (
        <div
          style={{
            fontSize: 30 * k,
            fontWeight: 500,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: theme.accentInk,
            opacity: i,
            transform: `translateY(${(1 - i) * 20 * k}px)`,
            marginBottom: 6 * k,
            display: "flex",
            alignItems: "center",
            gap: 18 * k,
            justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start",
          }}
        >
          <span style={{ display: "inline-block", width: 56 * k * i, height: 2 * k, background: theme.accent }} />
          {eyebrow}
        </div>
      )}
      <div
        style={{
          fontSize: size * k,
          fontWeight: 700,
          lineHeight: 0.92,
          letterSpacing: "-0.045em",
          display: "flex",
          justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start",
          overflow: "hidden",
          paddingBottom: 0.06 * size * k,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {chars.map((ch, idx) => {
          const t = prog(f, start + idx * 4, start + idx * 4 + 44, easeOutCubic);
          return (
            <span
              key={idx}
              style={{
                display: "inline-block",
                transform: `translateY(${(1 - t) * 60}%)`,
                opacity: t,
                filter: `blur(${(1 - t) * 6}px)`,
                background: theme.numGradient,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {ch}
            </span>
          );
        })}
        {suffix && (
          <span
            style={{
              display: "inline-block",
              color: theme.amber,
              opacity: prog(f, start + chars.length * 4 + 6, start + chars.length * 4 + 30, easeOutCubic),
              transform: `translateY(${(1 - prog(f, start + chars.length * 4 + 6, start + chars.length * 4 + 36, easeOutCubic)) * -24}%)`,
            }}
          >
            {suffix}
          </span>
        )}
      </div>
      {label && (
        <div
          style={{
            fontSize: 46 * k,
            fontWeight: 400,
            letterSpacing: "-0.01em",
            color: theme.label,
            marginTop: 8 * k,
            opacity: prog(f, start + 16, start + 50, easeOutCubic),
            transform: `translateY(${(1 - prog(f, start + 16, start + 54, easeOutCubic)) * 18 * k}px)`,
            whiteSpace: "pre-line",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

/** Надзаголовок с бирюзовой чертой. */
export const Eyebrow: React.FC<Place & { text: string; start: number; end: number; size?: number }> = ({
  text,
  start,
  end,
  size = 34,
  align = "left",
  ...place
}) => {
  const { i, o } = useInOut(start, end);
  const theme = useTheme();
  const { height, width } = useVideoConfig();
  const k = width < height ? (width / 1080) * 0.92 : Math.min(width, height * (16 / 9)) / 1920;
  return (
    <div
      style={{
        position: "absolute",
        ...(place.left !== undefined ? { left: place.left * k } : {}),
        ...(place.right !== undefined ? { right: place.right * k } : {}),
        ...(place.top !== undefined ? { top: place.top * (height / 1080) } : {}),
        ...(place.bottom !== undefined ? { bottom: place.bottom * (height / 1080) } : {}),
        fontFamily: ONEST,
        fontSize: size * k,
        fontWeight: 500,
        letterSpacing: "0.2em",
        textTransform: "uppercase",
        color: theme.fg,
        display: "flex",
        alignItems: "center",
        gap: 22 * k,
        width: align === "center" ? "100%" : undefined,
        justifyContent: align === "center" ? "center" : "flex-start",
        opacity: i * (1 - o),
        filter: `blur(${(1 - i) * 4 + o * 4}px)`,
        transform: `translateX(${(1 - i) * -18 * k}px)`,
      }}
    >
      <span style={{ display: "inline-block", width: 70 * k * i, height: 2.5 * k, background: theme.accent, boxShadow: theme.light ? "none" : `0 0 ${16 * k}px ${theme.accent}` }} />
      {text}
    </div>
  );
};

/** Вспышка: бело-бирюзовое пятно на весь кадр. */
export const Flash: React.FC<{ amount: number }> = ({ amount }) => {
  const theme = useTheme();
  // мягче: вспышка не доходит до полной белизны в тёмной теме
  const a = amount * (theme.light ? 1 : 0.85);
  return (
    <AbsoluteFill
      style={
        theme.light
          ? { background: `radial-gradient(circle at 50% 50%, rgba(255,255,255,${a}) 0%, rgba(240,252,252,${a}) 45%, rgba(214,240,241,${a}) 100%)`, pointerEvents: "none" }
          : {
              background: `radial-gradient(circle at 50% 50%, rgba(255,255,255,${a}) 0%, rgba(160,248,252,${a * 0.9}) 35%, rgba(0,187,196,${a * 0.6}) 75%, rgba(0,60,66,${a * 0.5}) 100%)`,
              mixBlendMode: "screen",
              pointerEvents: "none",
            }
      }
    />
  );
};

export const Layer: React.FC<{ children: ReactNode }> = ({ children }) => <AbsoluteFill style={{ pointerEvents: "none" }}>{children}</AbsoluteFill>;
