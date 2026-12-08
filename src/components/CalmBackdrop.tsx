import { useEffect, useRef } from 'react';

/**
 * Immersive, calm atmospheric background layer for both Dark and Bright modes.
 * Uses GPU-composited twilight aurora veils, softly gliding silk-water contour ribbons,
 * damped pointer-responsive ambient depth, and ultra-fine anti-banding grain.
 */
export function CalmBackdrop() {
  const pointerMistRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = pointerMistRef.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.36;
    let currentX = targetX;
    let currentY = targetY;
    let rafId = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.045;
      currentY += (targetY - currentY) * 0.045;
      el.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) translate(-50%, -50%)`;

      if (Math.abs(targetX - currentX) > 0.35 || Math.abs(targetY - currentY) > 0.35) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      schedule();
    };

    el.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) translate(-50%, -50%)`;
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none no-print"
    >
      {/* Deep directional atmospheric base */}
      <div className="calm-bg-base absolute inset-0 transition-opacity duration-500" />

      {/* Slow-breathing multi-layered aurora mist washes (compositor-only transform) */}
      <div className="calm-wash-primary absolute -top-[22%] -left-[14%] h-[76vh] w-[72vw] rounded-full blur-3xl" />
      <div className="calm-wash-secondary absolute -top-[16%] -right-[12%] h-[72vh] w-[66vw] rounded-full blur-3xl" />
      <div className="calm-wash-horizon absolute -bottom-[26%] left-[12%] h-[62vh] w-[76vw] rounded-full blur-3xl" />

      {/* Ultra-soft damped pointer ambient depth halo */}
      <div
        ref={pointerMistRef}
        className="calm-pointer-mist absolute top-0 left-0 h-[560px] w-[560px] rounded-full blur-3xl"
      />

      {/* Smoothly gliding silk-water topographic horizon ribbons */}
      <svg
        className="calm-contours calm-contours-drift absolute -inset-x-[4%] inset-y-0 h-full w-[108%]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="calm-wave-stroke-a" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="20%" stopColor="currentColor" stopOpacity="0.72" />
            <stop offset="72%" stopColor="currentColor" stopOpacity="0.48" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="calm-wave-stroke-b" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="28%" stopColor="currentColor" stopOpacity="0.46" />
            <stop offset="78%" stopColor="currentColor" stopOpacity="0.68" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="calm-horizon-veil" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.24" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="calm-upper-veil" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Upper twilight atmospheric ribbon */}
        <path
          d="M-140 215 C 240 125, 570 305, 965 202 C 1220 136, 1390 184, 1580 152 L 1580 0 L -140 0 Z"
          fill="url(#calm-upper-veil)"
        />
        <path
          d="M-140 215 C 240 125, 570 305, 965 202 C 1220 136, 1390 184, 1580 152"
          stroke="url(#calm-wave-stroke-a)"
          strokeWidth="1.2"
        />
        <path
          d="M-120 264 C 280 176, 600 348, 1000 248 C 1250 185, 1400 228, 1580 198"
          stroke="url(#calm-wave-stroke-b)"
          strokeWidth="0.9"
          opacity="0.68"
        />

        {/* Lower calm-ocean horizon contour veil */}
        <path
          d="M-140 618 C 250 536, 625 718, 1025 612 C 1270 548, 1415 604, 1580 574 L 1580 920 L -140 920 Z"
          fill="url(#calm-horizon-veil)"
        />
        <path
          d="M-140 618 C 250 536, 625 718, 1025 612 C 1270 548, 1415 604, 1580 574"
          stroke="url(#calm-wave-stroke-b)"
          strokeWidth="1.15"
        />
        <path
          d="M-140 672 C 290 594, 655 762, 1065 660 C 1295 604, 1425 650, 1580 628"
          stroke="url(#calm-wave-stroke-a)"
          strokeWidth="0.85"
          opacity="0.58"
        />
      </svg>

      {/* Ultra-fine organic film/paper grain to keep deep gradients silky without banding */}
      <svg
        className="calm-grain absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="calm-paper-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#calm-paper-noise)" />
      </svg>
    </div>
  );
}
