"use client";

import { useEffect } from "react";

/**
 * Fine-pointer depth, magnetic buttons and scroll progress without React renders.
 *
 * Runs once per animation frame at most, and keeps that frame cheap on a slow
 * phone: every position is read before anything is written (so the browser
 * lays the page out once, not once per element), each value is written to the
 * element that uses it rather than to <html> (which would restyle the whole
 * document), unchanged values are not written again, and only the sections on
 * screen are measured. In the lite mode it does nothing at all.
 */
export function KineticInteractions() {
  useEffect(() => {
    const root = document.documentElement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;
    let x = innerWidth / 2, y = innerHeight / 2;
    let active: HTMLElement | null = null;
    let atmosphere: HTMLElement | null = null;
    const written = new WeakMap<HTMLElement, Map<string, string>>();
    const write = (node: HTMLElement, name: string, value: string) => {
      let values = written.get(node);
      if (!values) written.set(node, values = new Map());
      if (values.get(name) === value) return;
      values.set(name, value);
      node.style.setProperty(name, value);
    };
    const lite = () => root.dataset.motion === "reduced";

    // Only the ambient sections on screen get the parallax.
    const visible = new Set<HTMLElement>();
    const watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target as HTMLElement); else visible.delete(entry.target as HTMLElement);
      }
    });
    document.querySelectorAll<HTMLElement>(".ambient-section").forEach((section) => watcher.observe(section));

    const clear = () => {
      if (active) {
        for (const name of ["--tilt-x", "--tilt-y", "--magnet-x", "--magnet-y"]) { active.style.removeProperty(name); written.get(active)?.delete(name); }
      }
      active = null;
    };
    const draw = () => {
      frame = 0;
      if (lite()) return;
      const still = motion.matches;
      const pointer = fine.matches && !still;

      // Read…
      const hero = document.querySelector<HTMLElement>(".hero");
      const heroRect = hero?.getBoundingClientRect();
      const headers = document.querySelectorAll<HTMLElement>(".site-header");
      const progress = scrollY / Math.max(1, root.scrollHeight - innerHeight);
      const sections = [...visible].map((section) => [section, section.getBoundingClientRect().top] as const);
      const atmosphereRect = pointer && atmosphere ? atmosphere.getBoundingClientRect() : null;
      const activeRect = pointer && active ? active.getBoundingClientRect() : null;

      // …then write.
      if (hero && heroRect && heroRect.bottom > 0) {
        write(hero, "--look-x", `${pointer ? ((x / innerWidth - .5) * 16).toFixed(2) : 0}deg`);
        write(hero, "--look-y", `${pointer ? ((.5 - y / innerHeight) * 12).toFixed(2) : 0}deg`);
        write(hero, "--hero-travel", Math.max(0, Math.min(1, -heroRect.top / heroRect.height)).toFixed(3));
      }
      headers.forEach((header) => write(header, "--reading-progress", progress.toFixed(3)));
      for (const [section, top] of sections) write(section, "--ambient-parallax", `${still ? 0 : ((innerHeight / 2 - top) * .06).toFixed(1)}px`);
      if (atmosphere && atmosphereRect) {
        write(atmosphere, "--ambient-x", `${Math.round(x - atmosphereRect.left)}px`);
        write(atmosphere, "--ambient-y", `${Math.round(y - atmosphereRect.top)}px`);
      }
      if (active && activeRect) {
        const dx = (x - activeRect.left) / activeRect.width - .5;
        const dy = (y - activeRect.top) / activeRect.height - .5;
        write(active, "--tilt-x", `${(-dy * 7).toFixed(2)}deg`); write(active, "--tilt-y", `${(dx * 7).toFixed(2)}deg`);
        write(active, "--magnet-x", `${(dx * 12).toFixed(1)}px`); write(active, "--magnet-y", `${(dy * 9).toFixed(1)}px`);
        write(active, "--spot-x", `${((dx + .5) * 100).toFixed(1)}%`); write(active, "--spot-y", `${((dy + .5) * 100).toFixed(1)}%`);
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const move = (event: PointerEvent) => {
      if (!fine.matches || motion.matches || lite()) return;
      x = event.clientX; y = event.clientY;
      atmosphere = (event.target as Element).closest<HTMLElement>(".ambient-section");
      const next = (event.target as Element).closest<HTMLElement>(".solution-card,.btn,.architecture-node");
      if (next !== active) { clear(); active = next; }
      schedule();
    };
    const change = () => { if (motion.matches || !fine.matches) clear(); schedule(); };
    document.addEventListener("pointermove", move, { passive:true });
    window.addEventListener("scroll", schedule, { passive:true });
    document.addEventListener("pointerleave", clear);
    motion.addEventListener("change", change); fine.addEventListener("change", change);
    schedule();
    return () => {
      cancelAnimationFrame(frame); clear(); watcher.disconnect();
      document.removeEventListener("pointermove", move); window.removeEventListener("scroll", schedule);
      document.removeEventListener("pointerleave", clear);
      motion.removeEventListener("change", change); fine.removeEventListener("change", change);
    };
  }, []);
  return <div className="kinetic-reading-line" aria-hidden="true" />;
}
