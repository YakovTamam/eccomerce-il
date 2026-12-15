"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CarouselSlide = {
  heading: string;
  subheading: string;
  cta: { label: string; href: string } | null;
  /** Pre-rendered <img> (server-computed srcset). */
  image: React.ReactNode;
};

/**
 * Accessible hero carousel (WAI-ARIA APG "carousel" pattern):
 * - auto-rotation only when allowed, never under prefers-reduced-motion
 * - stops while hovered or focused, and a visible pause/play button
 * - previous/next buttons and slide picker, all keyboard reachable
 * - inactive slides are hidden from assistive tech and out of the tab order
 */
export function HeroCarousel({
  slides,
  interval,
  label,
}: {
  slides: CarouselSlide[];
  interval: number;
  label: string;
}) {
  const n = slides.length;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(interval > 0 && n > 1);
  const [held, setHeld] = useState(false); // hover / focus inside
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced.current) setPlaying(false);
  }, []);

  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    if (!playing || held || n < 2) return;
    const t = setTimeout(() => go(1), interval * 1000);
    return () => clearTimeout(t);
  }, [playing, held, i, interval, n, go]);

  const ctrl =
    "grid size-10 place-items-center rounded-full bg-white/90 text-neutral-900 shadow-sm transition hover:bg-white";

  return (
    <section
      aria-roledescription="קרוסלה"
      aria-label={label}
      className="relative isolate overflow-hidden bg-[var(--surface)]"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setHeld(false);
      }}
    >
      <div
        className="relative h-[78svh] max-h-[760px] min-h-[440px]"
        aria-live={playing && !held ? "off" : "polite"}
      >
        {slides.map((s, j) => {
          const active = j === i;
          return (
            <div
              key={j}
              role="group"
              aria-roledescription="שקופית"
              aria-label={`${j + 1} מתוך ${n}`}
              aria-hidden={!active}
              inert={!active}
              className={`absolute inset-0 transition-opacity duration-700 ${active ? "opacity-100" : "opacity-0"}`}
            >
              <div className="absolute inset-0 [&>img]:size-full [&>img]:object-cover">
                {s.image}
              </div>
              {(s.heading || s.subheading || s.cta) && (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent md:bg-gradient-to-l md:from-black/45 md:via-black/10"
                  />
                  <div className="relative mx-auto flex h-full w-full max-w-6xl items-end px-4 pb-20 md:items-center md:pb-0">
                    <div className="flex max-w-md flex-col items-start gap-4 text-white">
                      {s.heading && (
                        <h2 className="store-heading text-4xl leading-[1.1] md:text-6xl">
                          {s.heading}
                        </h2>
                      )}
                      {s.subheading && (
                        <p className="text-base text-white/90 md:text-lg">
                          {s.subheading}
                        </p>
                      )}
                      {s.cta && (
                        <a
                          href={s.cta.href}
                          className="mt-2 inline-block bg-white px-7 py-3 text-sm font-medium tracking-wide text-neutral-900 no-underline transition hover:bg-neutral-100"
                        >
                          {s.cta.label}
                        </a>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {n > 1 && (
        <div className="absolute inset-x-0 bottom-5 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={ctrl}
              onClick={() => setPlaying((p) => !p)}
              aria-label={
                playing ? "עצירת החלפת התמונות" : "הפעלת החלפת התמונות"
              }
            >
              {playing ? (
                <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                  <rect
                    x="3"
                    y="2"
                    width="3.5"
                    height="12"
                    fill="currentColor"
                  />
                  <rect
                    x="9.5"
                    y="2"
                    width="3.5"
                    height="12"
                    fill="currentColor"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                  <path d="M3 2l11 6-11 6z" fill="currentColor" />
                </svg>
              )}
            </button>
            <ul className="flex items-center gap-1" aria-label="בחירת שקופית">
              {slides.map((_, j) => (
                <li key={j}>
                  <button
                    type="button"
                    onClick={() => setI(j)}
                    aria-label={`שקופית ${j + 1}`}
                    aria-current={j === i ? "true" : undefined}
                    className="grid h-10 w-8 place-items-center"
                  >
                    <span
                      className={`block h-0.5 transition-all ${j === i ? "w-7 bg-white" : "w-4 bg-white/60"}`}
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-center gap-2">
            {/* RTL: "previous" sits on the right and points right */}
            <button
              type="button"
              className={ctrl}
              onClick={() => go(-1)}
              aria-label="השקופית הקודמת"
            >
              <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                <path
                  d="M6 3l5 5-5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </svg>
            </button>
            <button
              type="button"
              className={ctrl}
              onClick={() => go(1)}
              aria-label="השקופית הבאה"
            >
              <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
                <path
                  d="M10 3L5 8l5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </svg>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
