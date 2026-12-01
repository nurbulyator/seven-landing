"use client";

import type { ReactNode } from "react";

import { PageGL } from "@/components/v3/gl/PageGL";
import { ribbonRouteV8 } from "@/components/v8/ribbonRouteV8";

/** WebGL-слой /v8: лента страницы продолжает нить глобуса первого экрана от края карточки (ribbonRouteV8). */
export function PageGLV8({ children }: { children: ReactNode }) {
  return <PageGL ribbon={ribbonRouteV8}>{children}</PageGL>;
}
