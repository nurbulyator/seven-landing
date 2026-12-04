"use client";

import { useEffect } from "react";
import { isLiteDevice } from "../lib/device";
import { withBasePath } from "../site-origin";

declare global {
  interface Window {
    ym?: ((id: number, action: string, options?: Record<string, unknown>) => void) & { a?: unknown[]; l?: number };
  }
}

export function YandexMetrika() {
  useEffect(() => {
    // The editors' panels and the homepage preview inside one are not visits.
    if (/(^|\/)admin(\/|$)/.test(window.location.pathname)) return;
    let cancelled = false;
    // Analytics waits until the page has loaded and the main thread is idle:
    // on a slow phone it must not compete with the first render and hydration.
    const start = () => fetch(withBasePath("/api/analytics-config"))
      .then((response) => response.json())
      .then(({ counterId }) => {
        if (cancelled || !/^\d+$/.test(String(counterId ?? ""))) return;
        const id = Number(counterId);
        if (!window.ym) {
          const pending: unknown[][] = [];
          const queue = ((...args: unknown[]) => { pending.push(args); }) as NonNullable<Window["ym"]>;
          queue.a = pending;
          queue.l = Date.now();
          window.ym = queue;
        }
        if (!document.querySelector('script[data-seven-hills-metrika]')) {
          const script = document.createElement("script");
          script.async = true;
          script.dataset.sevenHillsMetrika = "true";
          script.src = "https://mc.yandex.ru/metrika/tag.js";
          document.head.append(script);
        }
        // Session recording observes every change to the page; a lite device
        // is counted but not recorded.
        window.ym?.(id, "init", { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: !isLiteDevice() });
      })
      .catch(() => undefined);
    let idle = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const whenIdle = () => {
      if (cancelled) return;
      if ("requestIdleCallback" in window) idle = requestIdleCallback(() => void start(), { timeout: 4000 });
      else timer = setTimeout(() => void start(), 1500);
    };
    if (document.readyState === "complete") whenIdle(); else window.addEventListener("load", whenIdle, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", whenIdle);
      if (idle) cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);
  return null;
}
