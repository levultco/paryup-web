"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CalendarIcon } from "@/components/icons/solar";
import BorderBeam from "@/components/common/borderBeam";
import { useI18n } from "@/components/i18n/LocaleProvider";

gsap.registerPlugin(ScrollTrigger);

// Géneros, no eventos: todavía no hay eventos reales que enseñar.
const ROWS = [
  [
    ["Techno", "#3B82F6"],
    ["Reggaeton", "#EC4899"],
    ["House", "#F97316"],
    ["Indie", "#A78BFA"],
  ],
  [
    ["Hip Hop", "#F59E0B"],
    ["Afro House", "#FB7185"],
    ["Pop", "#22D3EE"],
    ["Trance", "#818CF8"],
  ],
  [
    ["Underground", "#10B981"],
    ["Latin", "#F43F5E"],
    ["R&B", "#C084FC"],
    ["Disco", "#FACC15"],
  ],
];

/** La variedad de la noche: filas de géneros en grande que se deslizan en sentidos opuestos. */
export default function Posters() {
  const { t } = useI18n();
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const head = gsap.utils.toArray<HTMLElement>("[data-poster-head] > *");
        const rows = gsap.utils.toArray<HTMLElement>("[data-genre-row]");
        // La línea de tiempo espera quieta; la lanza el scroll o, si el disparador no llega a
        // activarse, un respaldo cuando la sección ya lleva un momento en pantalla.
        const tl = gsap.timeline({ paused: true });
        tl.from(head, { y: 40, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.1 });
        tl.from(rows, { y: 60, opacity: 0, duration: 1.2, ease: "expo.out", stagger: 0.1 }, 0.3);
        const play = () => tl.play();
        ScrollTrigger.create({
          trigger: root.current,
          start: "top 85%",
          once: true,
          onEnter: play,
        });
        let timer: ReturnType<typeof setTimeout> | undefined;
        const io = new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting) {
              timer = setTimeout(play, 900);
              io.disconnect();
            }
          },
          { threshold: 0.05 },
        );
        io.observe(root.current!);
        // Las medidas cambian al cargar fuentes e imágenes: recalcular el disparador
        const refresh = () => ScrollTrigger.refresh();
        window.addEventListener("load", refresh);
        document.fonts?.ready.then(refresh);
        return () => {
          io.disconnect();
          clearTimeout(timer);
          window.removeEventListener("load", refresh);
        };
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      className="w-full overflow-hidden py-[clamp(4rem,8vw,7rem)]"
    >
      <div
        data-poster-head
        className="mx-auto flex max-w-5xl flex-col items-center px-5 text-center"
      >
        <h2 className="font-display text-[clamp(2.75rem,6vw,5.5rem)] font-bold leading-[0.9]">
          <span className="block">{t("posters.title1")}</span>
          <span className="block">{t("posters.title2")}</span>
        </h2>
        <p className="mt-5 max-w-[52ch] text-lg text-muted md:text-xl">
          {t("posters.sub")}
        </p>
      </div>

      <div className="my-[clamp(2rem,5vh,4rem)] flex flex-col gap-1 [mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]">
        {ROWS.map((row, n) => (
          <div key={n} data-genre-row className="group flex overflow-hidden">
            {/* La fila va dos veces seguidas para que el bucle no tenga corte */}
            <div
              className="flex w-max shrink-0 animate-[genre-scroll_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none"
              style={{
                animationDuration: `${38 + n * 8}s`,
                animationDirection: n % 2 ? "reverse" : "normal",
              }}
            >
              {[0, 1].map((copy) => (
                <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
                  {/* Repetida para llenar también las pantallas muy anchas */}
                  {[...row, ...row].map(([name, color], i) => (
                    <li
                      key={i}
                      aria-hidden={i >= row.length}
                      className="font-display flex items-center whitespace-nowrap text-[clamp(2.75rem,min(7vw,10vh),6.5rem)] font-bold uppercase leading-[1.08]"
                      style={{ "--genre": color } as CSSProperties}
                    >
                      <span className="text-white/20 transition-colors duration-300 hover:text-[var(--genre)]">
                        {name}
                      </span>
                      <span
                        aria-hidden
                        className="mx-[0.4em] size-[0.14em] rounded-full bg-[var(--genre)]"
                      />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-center">
        <BorderBeam size="md" colorVariant="pary" duration={2.4} strength={0.7}>
          <Link
            href="/events"
            className="inline-flex h-12 items-center gap-2 rounded-full border border-white bg-white/80 px-6 text-sm font-semibold text-black ring-1 ring-white/10 transition-colors hover:bg-white"
          >
            <CalendarIcon aria-hidden className="h-4 w-4" />
            {t("posters.discover")}
          </Link>
        </BorderBeam>
      </div>
    </section>
  );
}
