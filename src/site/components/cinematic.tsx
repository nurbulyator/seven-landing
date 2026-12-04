"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isLiteDevice } from "../lib/device";

/** CSS motion only runs while its picture is visible and the tab is active. */
export function AmbientMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    // Every route change starts the reader at the very top (unless the URL
    // points at an in-page anchor), so a new page never opens mid-screen.
    if (!window.location.hash) window.scrollTo(0, 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      // Soft decorative motion stays on with prefers-reduced-motion (handled in
      // CSS); only weak hardware, Data Saver, a slow connection or a device the
      // 3D hero found too slow fall back to the lite mode.
      root.dataset.motion = isLiteDevice() ? "reduced" : "calm";
      root.dataset.pageHidden = document.hidden ? "true" : "false";
    };
    update();
    // Dynamic-Island header: mark the page as scrolled so the floating header
    // can contract and deepen once the hero moves past the top. Only writes on
    // state change, so no throttling loop is needed.
    let scrolled = false;
    const onScroll = () => {
      const next = window.scrollY > 40;
      if (next === scrolled) return;
      scrolled = next;
      root.dataset.scrolled = next ? "true" : "false";
    };
    onScroll();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle("ambient-visible", entry.isIntersecting));
    }, { threshold: .1 });
    document.querySelectorAll(".hero, .case-active, .signal-panel, .background-atmosphere, .wordmark-pattern").forEach(node => observer.observe(node));
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect(); reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);
  return null;
}

/** A quiet editorial marker, without camera overlays or transition sweeps. */
export function SceneSlate({ id, label }: { id: string; label: string; take?: number }) {
  return <div className="scene-slate" aria-hidden="true"><span className="scene-slate__id">{id}</span><span className="scene-slate__label">{label}</span></div>;
}

/** Decorative light and moving signal paths; no pointer or scroll tracking. */
export function BackgroundAtmosphere({ variant = "section" }: { variant?: "hero" | "section" | "cta" }) {
  const paths = [
    "M-80 710H170Q230 710 230 650V490Q230 430 290 430H470Q530 430 530 370V-80",
    "M970-80V190Q970 250 1030 250H1260Q1320 250 1320 310V620Q1320 680 1380 680H1520",
    "M1520 820H1050Q990 820 990 760V640Q990 580 930 580H750Q690 580 690 640V980",
  ];
  return (
    <div className={`background-atmosphere background-atmosphere--${variant}`} aria-hidden="true">
      <div className="background-atmosphere__light background-atmosphere__light--one" />
      <div className="background-atmosphere__light background-atmosphere__light--two" />
      <div className="motion-orbit motion-orbit--one" /><div className="motion-orbit motion-orbit--two" />
      <div className="motion-cursor" />
      <div className="motion-particles">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${8 + (i * 31) % 86}%`, top: `${10 + (i * 23) % 78}%`, "--particle-delay": `${-i * 1.7}s`, "--particle-speed": `${7 + i % 4}s` } as React.CSSProperties} />)}</div>
      <svg className="background-atmosphere__signals" viewBox="0 0 1440 900" preserveAspectRatio="none" focusable="false">
        {paths.map((d, index) => <g key={d} className={`background-atmosphere__channel background-atmosphere__channel--${index + 1}`}>
          <path className="background-atmosphere__track" d={d} fill="none" vectorEffect="non-scaling-stroke" />
          <path className="background-atmosphere__pulse" d={d} pathLength="1" fill="none" vectorEffect="non-scaling-stroke" />
        </g>)}
      </svg>
    </div>
  );
}
