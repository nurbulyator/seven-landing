"use client";

import type { ReactNode } from "react";

import { PageGL } from "@/components/v3/gl/PageGL";
import { ribbonRouteV8 } from "@/components/v8/ribbonRouteV8";

/**
 * WebGL-слой главной: полёт карточки в ролик, «7» и DOM-эффекты по маршруту ribbonRouteV8.
 * Саму ленту на главной не рисуем (решение по вариантам первого экрана); маршрут остаётся.
 */
export function PageGLV8({ children }: { children: ReactNode }) {
  return <PageGL ribbon={ribbonRouteV8} ribbonHidden>{children}</PageGL>;
}
