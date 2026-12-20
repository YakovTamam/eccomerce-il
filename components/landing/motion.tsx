"use client";

import { useEffect } from "react";

/**
 * Progressive motion for the landing page. Content is fully visible without JS; this only turns the
 * animations on (data-motion on .lp-root), and never when the visitor asked for reduced motion.
 * - [data-reveal] elements get data-in once they scroll into view (CSS does the rest, staggered by --i).
 * - The nav gets data-scrolled after the first screenful of scrolling (compact, solid background).
 * - The hero follows the pointer a little (--mx/--my, -1..1) on devices with a fine pointer.
 */
export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lp-root");
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    root.dataset.motion = "on";

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.in = "";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

    const nav = root.querySelector<HTMLElement>(".lp-nav");
    const onScroll = () => {
      if (nav) nav.toggleAttribute("data-scrolled", window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const hero = root.querySelector<HTMLElement>(".lp-hero");
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (!hero || e.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 2 - 1;
        const y = ((e.clientY - r.top) / r.height) * 2 - 1;
        hero.style.setProperty("--mx", x.toFixed(3));
        hero.style.setProperty("--my", y.toFixed(3));
      });
    };
    hero?.addEventListener("pointermove", onMove);

    const stop = () => {
      delete root.dataset.motion;
      io.disconnect();
    };
    reduce.addEventListener("change", stop);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      hero?.removeEventListener("pointermove", onMove);
      reduce.removeEventListener("change", stop);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
