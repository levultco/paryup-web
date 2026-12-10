"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

const BUBBLE =
  "absolute z-20 flex items-center justify-center rounded-full border border-white/15 shadow-2xl backdrop-blur-xl";

/** El mismo fuego de aceptar que usa la app (`connections/flameGlyph.tsx`). */
export function FlameGlyph({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <defs>
        <linearGradient id="flameOuter" x1="0.3" y1="1" x2="0.7" y2="0">
          <stop offset="0" stopColor="#FFC83A" />
          <stop offset="0.45" stopColor="#FF8A1F" />
          <stop offset="1" stopColor="#FF4D5E" />
        </linearGradient>
        <linearGradient id="flameInner" x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0" stopColor="#FFE27A" />
          <stop offset="1" stopColor="#FFB02E" />
        </linearGradient>
        <radialGradient id="flameGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF3B0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFF3B0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d="M15.2 1.8C15.5 5.6 20.2 8.2 20 14C19.8 18.8 16.4 22.2 12 22.2C7.6 22.2 4.2 19 4.4 14.6C4.5 12.2 5.6 10.2 7.2 8.6C7.5 10.2 8.3 11.2 9.4 11.7C9 7.6 11.4 3.6 15.2 1.8Z"
        fill="url(#flameOuter)"
      />
      <path
        d="M12.4 11.8C12.6 14 15.2 15.2 15.2 18C15.2 20 13.8 21.2 12 21.2C10.2 21.2 8.8 20 8.8 18.2C8.8 16.6 9.8 15.6 10.6 14.6C10.9 15.4 11.4 15.8 12 15.9C11.7 14.2 11.8 12.9 12.4 11.8Z"
        fill="url(#flameInner)"
      />
      <ellipse cx="12" cy="19" rx="3.2" ry="2.4" fill="url(#flameGlow)" />
    </svg>
  );
}

/** Elementos que flotan alrededor del móvil de una card. Son decorativos. */
export default function PhoneFloats({ kind }: { kind: "swipe" | "recap" }) {
  const { t } = useI18n();

  if (kind === "swipe")
    return (
      <div aria-hidden>
        {/* Rechazar encoge y aceptar crece al hacer scroll (ver Features.tsx) */}
        <span data-float="reject" className={`${BUBBLE} left-[10%] top-[42%] size-14 -rotate-12 bg-white/10 md:size-16`}>
          <svg viewBox="0 0 24 24" className="size-1/2">
            <path d="M5.4 5.4L18.6 18.6M18.6 5.4L5.4 18.6" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" />
          </svg>
        </span>
        <span data-float="accept" className={`${BUBBLE} right-[4%] top-[24%] size-28 rotate-12 bg-white/20 md:size-36`}>
          <FlameGlyph className="size-[68%]" />
        </span>
      </div>
    );

  return (
    <div aria-hidden className="absolute right-[5%] top-[20%] z-20 flex rotate-6 items-center gap-3 rounded-[24px] bg-white py-3.5 pl-4 pr-5 text-black shadow-2xl">
      <FlameGlyph className="size-11" />
      <div>
        <p className="font-display text-3xl font-bold leading-none md:text-4xl">6</p>
        <p className="mt-1 text-sm font-semibold text-black/60">{t("feature.recap.streak")}</p>
      </div>
    </div>
  );
}
