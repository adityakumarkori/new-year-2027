"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Scene from "./Scene";

gsap.registerPlugin(ScrollTrigger);

/**
 * Full scroll choreography:
 *  p 0.00–0.14  hero — closed box, "A New Beginning Awaits"
 *  p 0.14–0.36  360° rotation
 *  p 0.38–0.52  lift + camera to the flaps
 *  p 0.52–0.70  flaps open, golden light spills out
 *  p 0.66–0.84  metallic "2027" rises
 *  p 0.86–1.00  celebration — fireworks, finale text
 * GSAP drives both this DOM timeline and the shared progress ref the 3D reads.
 */
export default function Experience() {
  const progressRef = useRef(0);
  const trackRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      progressRef.current = 1;
      if (progressBarRef.current) progressBarRef.current.style.transform = "scaleX(1)";
      return;
    }

    const track = trackRef.current;
    if (!track) return;

    const state = { p: 0 };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: track,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          onUpdate: (self) => {
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${self.progress})`;
            }
          },
        },
      });

      // master driver for the 3D scene
      tl.to(
        state,
        {
          p: 1,
          duration: 12,
          onUpdate: () => {
            progressRef.current = state.p;
          },
        },
        0
      );

      // scroll hint disappears almost immediately
      tl.to("#scroll-hint", { autoAlpha: 0, y: -12, duration: 0.5, ease: "power1.out" }, 0.5);

      // stage 1 — hero
      tl.to("#stage-hero", { autoAlpha: 0, y: -56, duration: 0.9, ease: "power2.out" }, 1.4);

      // stage 2 — rotation caption
      tl.fromTo(
        "#stage-rotate",
        { autoAlpha: 0, y: 44 },
        { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out" },
        2.1
      ).to("#stage-rotate", { autoAlpha: 0, y: -44, duration: 0.8, ease: "power2.in" }, 4.2);

      // stage 3 — positioning caption
      tl.fromTo(
        "#stage-prepare",
        { autoAlpha: 0, y: 36 },
        { autoAlpha: 1, y: 0, duration: 0.7, ease: "power2.out" },
        4.9
      ).to("#stage-prepare", { autoAlpha: 0, y: -36, duration: 0.7, ease: "power2.in" }, 6.1);

      // stage 4 — opening caption
      tl.fromTo(
        "#stage-opening",
        { autoAlpha: 0, y: 36 },
        { autoAlpha: 1, y: 0, duration: 0.7, ease: "power2.out" },
        6.4
      ).to("#stage-opening", { autoAlpha: 0, y: -36, duration: 0.7, ease: "power2.in" }, 8.0);

      // stage 6 — celebration
      tl.fromTo(
        "#final-celebration",
        { autoAlpha: 0, y: 56 },
        { autoAlpha: 1, y: 0, duration: 1.1, ease: "power2.out" },
        10.4
      );
    }, track);

    return () => ctx.revert();
  }, []);

  const replay = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  };

  const celebrate = () => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const trackHeight = reducedMotion ? "100svh" : "700vh";

  return (
    <main className="relative bg-[#050505] text-[#f5eedd]">
      {/* ---------- minimal premium navigation ---------- */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-amber-100/10 bg-gradient-to-b from-black/70 to-black/20 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              replay();
            }}
            className="flex items-center gap-3"
            aria-label="Back to the beginning"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/60 bg-amber-400/10 text-amber-300 shadow-[0_0_18px_rgba(212,175,55,0.35)] ring-1 ring-amber-200/20">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6L12 0z" />
              </svg>
            </span>
            <span className="flex flex-col leading-none">
              <span className="gold-text font-display text-base tracking-[0.3em] sm:text-lg sm:tracking-[0.35em]">
                MMXXVII
              </span>
              <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.5em] text-amber-200/80">
                New Year
              </span>
            </span>
          </a>

          <nav className="flex items-center gap-3 sm:gap-5" aria-label="Site">
            <span className="hidden text-[11px] uppercase tracking-[0.3em] text-amber-100/50 md:block">
              The Unboxing
            </span>
            <button
              type="button"
              onClick={replay}
              className="hidden rounded-full border border-amber-200/25 px-4 py-2 text-[11px] uppercase tracking-[0.25em] text-amber-100/80 transition hover:border-amber-200/60 hover:bg-amber-300/10 hover:text-amber-50 sm:block"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={celebrate}
              className="whitespace-nowrap rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-black shadow-[0_0_24px_rgba(212,175,55,0.35)] transition hover:brightness-110 sm:px-4 sm:text-[11px] sm:tracking-[0.25em]"
            >
              Celebrate 2027
            </button>
          </nav>
        </div>
        {/* scroll progress */}
        <div
          ref={progressBarRef}
          className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-gradient-to-r from-amber-700 via-amber-300 to-yellow-200"
          style={{ transform: reducedMotion ? "scaleX(1)" : "scaleX(0)" }}
          aria-hidden="true"
        />
      </header>

      {/* ---------- scroll track ---------- */}
      <section
        id="top"
        ref={trackRef}
        className="relative"
        style={{ height: trackHeight }}
        aria-label="Interactive 3D New Year 2027 unboxing experience. Scroll to play the animation."
      >
        <div className="grain sticky top-0 h-svh overflow-hidden">
          {/* cinematic backdrop glows */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 80% 55% at 50% 38%, rgba(212,160,55,0.13), transparent 62%), radial-gradient(ellipse 60% 40% at 50% 108%, rgba(212,160,55,0.07), transparent 65%), linear-gradient(to bottom, #070605 0%, #050505 45%, #080604 100%)",
            }}
            aria-hidden="true"
          />

          {/* 3D canvas */}
          <div className="absolute inset-0">
            <Scene progressRef={progressRef} />
          </div>

          {/* vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 105% 90% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)",
            }}
            aria-hidden="true"
          />

          {/* ---------- stage overlays ---------- */}
          <div className="pointer-events-none absolute inset-0 z-10">
            {/* stage 1 — hero */}
            <div
              id="stage-hero"
              className="absolute inset-x-0 top-0 px-6 pt-20 text-center sm:pt-24"
              style={reducedMotion ? { opacity: 0, visibility: "hidden" } : undefined}
            >
              <p className="text-[10px] uppercase tracking-[0.55em] text-amber-300/80 sm:text-xs">
                ✦ &nbsp;31 · 12 &nbsp;—&nbsp; A Gift From The Old Year&nbsp; ✦
              </p>
              <h1 className="font-display mt-4 text-4xl leading-[1.02] text-[#f8efdb] sm:text-6xl lg:text-7xl">
                A New Beginning
                <span className="gold-text glow-pulse block italic">Awaits</span>
              </h1>
              <p className="font-display mx-auto mt-3 max-w-xl text-base italic text-amber-100/70 sm:text-xl">
                Something extraordinary is inside.
              </p>
            </div>

            {/* scroll hint */}
            {!reducedMotion && (
              <div
                id="scroll-hint"
                className="absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3"
              >
                <div className="flex h-10 w-6 justify-center rounded-full border border-amber-200/40 pt-2">
                  <span className="scroll-dot h-1.5 w-1.5 rounded-full bg-amber-300" />
                </div>
                <p className="text-[10px] uppercase tracking-[0.4em] text-amber-100/70">
                  Scroll to celebrate
                </p>
                <svg
                  className="animate-bounce text-amber-300/80"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}

            {/* stage 2 — rotation */}
            <div
              id="stage-rotate"
              className="absolute inset-x-0 bottom-7 px-6 text-center opacity-0 sm:bottom-9"
            >
              <div className="mx-auto mb-5 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />
              <p className="font-display text-2xl italic text-amber-50/95 [text-shadow:0_2px_18px_rgba(0,0,0,0.9)] sm:text-4xl">
                Every ending brings a new beginning.
              </p>
              <p className="mt-3 text-[10px] uppercase tracking-[0.45em] text-amber-200/60 sm:text-xs">
                One year turns into another
              </p>
            </div>

            {/* stage 3 — positioning */}
            <div
              id="stage-prepare"
              className="absolute inset-x-0 top-24 px-6 text-center opacity-0 sm:top-28"
            >
              <p className="text-[10px] uppercase tracking-[0.55em] text-amber-300/85 sm:text-sm">
                — The moment is near —
              </p>
            </div>

            {/* stage 4 — opening */}
            <div
              id="stage-opening"
              className="absolute inset-x-0 bottom-7 px-6 text-center opacity-0 sm:bottom-9"
            >
              <div className="mx-auto mb-5 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />
              <p className="font-display text-2xl italic text-amber-50/95 [text-shadow:0_2px_18px_rgba(0,0,0,0.9)] sm:text-4xl">
                Something extraordinary is inside.
              </p>
              <p className="mt-3 text-[10px] uppercase tracking-[0.45em] text-amber-200/60 sm:text-xs">
                Unsealing the new year
              </p>
            </div>

            {/* stage 6 — celebration */}
            <div
              id="final-celebration"
              className="absolute inset-0 flex flex-col items-center justify-between px-6 pb-10 pt-24 text-center opacity-0 sm:pt-28"
              style={reducedMotion ? { opacity: 1, visibility: "visible" } : undefined}
            >
              <div>
                <p className="text-[10px] uppercase tracking-[0.55em] text-amber-300/85 sm:text-xs">
                  ✦ &nbsp;Midnight has arrived&nbsp; ✦
                </p>
                <h2 className="font-display mt-4 text-3xl leading-tight tracking-[0.14em] text-[#f8efdb] [text-shadow:0_2px_24px_rgba(0,0,0,0.8)] sm:text-6xl lg:text-7xl">
                  HAPPY NEW YEAR
                </h2>
              </div>

              <div className="flex flex-col items-center gap-5">
                <p className="font-display max-w-2xl text-xl italic text-amber-50/95 [text-shadow:0_2px_18px_rgba(0,0,0,0.95)] sm:text-3xl">
                  A New Year. A New Beginning.
                  <span className="gold-text block not-italic sm:inline"> Endless Possibilities.</span>
                </p>
                <button
                  type="button"
                  onClick={replay}
                  className="pointer-events-auto rounded-full border border-amber-300/60 bg-amber-400/10 px-8 py-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-100 backdrop-blur transition hover:bg-amber-300/25 hover:text-white"
                >
                  ↺&ensp;Replay the moment
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- footer ---------- */}
      <footer className="relative border-t border-amber-100/10 bg-black/70 px-6 py-20 text-center sm:py-24">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 90% at 50% 0%, rgba(212,160,55,0.10), transparent 65%)",
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-3xl">
          <p className="text-[10px] uppercase tracking-[0.55em] text-amber-300/80 sm:text-xs">
            ✦ &nbsp;Sealed with hope · Opened with joy&nbsp; ✦
          </p>
          <h2 className="font-display mt-5 text-5xl leading-tight text-[#f8efdb] sm:text-7xl">
            Welcome <span className="gold-text italic">2027</span>
          </h2>
          <p className="font-display mx-auto mt-6 max-w-xl text-lg italic text-amber-100/65">
            May every door that opens this year lead somewhere extraordinary.
          </p>
          <button
            type="button"
            onClick={replay}
            className="mt-10 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 px-9 py-3.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-black shadow-[0_0_36px_rgba(212,175,55,0.35)] transition hover:brightness-110"
          >
            ↺&ensp;Replay the unboxing
          </button>

          <div className="mx-auto mt-16 h-px w-40 bg-gradient-to-r from-transparent via-amber-300/40 to-transparent" />
          <p className="mt-8 text-[10px] uppercase tracking-[0.35em] text-amber-100/40">
            Real-time 3D · Scroll-choreographed · MMXXVII
          </p>
          <p className="mt-2 text-[10px] uppercase tracking-[0.35em] text-amber-100/30">
            © 2027 — A new beginning awaits
          </p>
        </div>
      </footer>
    </main>
  );
}
