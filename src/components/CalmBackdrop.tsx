/**
 * Calm, soothing atmospheric background layer for both Bright and Dark modes.
 * Uses wide low-chroma natural light washes, gentle architectural horizon waves,
 * and ultra-fine anti-banding paper grain — pointer-events-none and hidden on print.
 */
export function CalmBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none no-print"
    >
      {/* Base directional gradient wash */}
      <div className="calm-bg-base absolute inset-0 transition-opacity duration-500" />

      {/* Slow-breathing natural light washes (compositor-only transform) */}
      <div className="calm-wash-primary absolute -top-[18%] -left-[10%] h-[68vh] w-[62vw] rounded-full blur-3xl" />
      <div className="calm-wash-secondary absolute -top-[12%] -right-[8%] h-[64vh] w-[58vw] rounded-full blur-3xl" />
      <div className="calm-wash-horizon absolute -bottom-[22%] left-[18%] h-[54vh] w-[66vw] rounded-full blur-3xl" />

      {/* Delicate architectural silk-contour horizon curves */}
      <svg
        className="calm-contours absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="calm-wave-stroke-a" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="22%" stopColor="currentColor" stopOpacity="0.65" />
            <stop offset="72%" stopColor="currentColor" stopOpacity="0.45" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="calm-wave-stroke-b" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="30%" stopColor="currentColor" stopOpacity="0.45" />
            <stop offset="78%" stopColor="currentColor" stopOpacity="0.6" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="calm-horizon-veil" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M-120 620 C 260 540, 620 715, 1020 615 C 1265 554, 1410 605, 1560 578 L 1560 920 L -120 920 Z"
          fill="url(#calm-horizon-veil)"
        />
        <path
          d="M-120 215 C 240 130, 560 300, 960 205 C 1220 142, 1380 185, 1560 155"
          stroke="url(#calm-wave-stroke-a)"
          strokeWidth="1.15"
        />
        <path
          d="M-100 258 C 280 175, 595 342, 995 245 C 1245 184, 1395 225, 1560 198"
          stroke="url(#calm-wave-stroke-b)"
          strokeWidth="0.9"
          opacity="0.65"
        />
        <path
          d="M-120 620 C 260 540, 620 715, 1020 615 C 1265 554, 1410 605, 1560 578"
          stroke="url(#calm-wave-stroke-b)"
          strokeWidth="1.05"
        />
        <path
          d="M-120 668 C 290 592, 650 758, 1060 662 C 1290 608, 1420 652, 1560 630"
          stroke="url(#calm-wave-stroke-a)"
          strokeWidth="0.85"
          opacity="0.55"
        />
      </svg>

      {/* Ultra-fine organic film/paper grain to keep gradients silky without banding */}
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
