"use client";

import { useEffect } from "react";

/**
 * Gentle scroll reveal for [data-reveal] elements inside .store-root. Anything that has reached
 * (or been scrolled past) the lower part of the viewport is revealed, so jumping with End / an
 * anchor never leaves sections hidden. Does nothing under reduced motion; without JS everything
 * simply stays visible (the hiding CSS only applies once .motion-ready is set here).
 */
export function MotionObserver() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector(".store-root");
    if (!root) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.92;
      root
        .querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)")
        .forEach((el) => {
          if (el.getBoundingClientRect().top < limit) el.classList.add("is-in");
        });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    root.classList.add("motion-ready");
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mo.disconnect();
      root.classList.remove("motion-ready");
    };
  }, []);
  return null;
}
