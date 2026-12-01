"use client";

import type { ReactNode } from "react";

import { PageGL } from "@/components/v3/gl/PageGL";
import { ribbonRouteV7Globe } from "@/components/v7/ribbonRouteV7";

/** WebGL-слой /v8: первый экран — только «Глобус», лента всегда выползает сбоку (маршрут глобуса /v7). */
export function PageGLV8({ children }: { children: ReactNode }) {
  return <PageGL ribbon={ribbonRouteV7Globe}>{children}</PageGL>;
}
