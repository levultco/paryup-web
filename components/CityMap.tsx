"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "maplibre-gl/dist/maplibre-gl.css";
import CityPin, { type Spot } from "@/components/CityPin";
import { useI18n } from "@/components/i18n/LocaleProvider";

// Mapas de OpenFreeMap con MapLibre: gratis, sin clave y sin coste por visita.
const STYLE_URL = "https://tiles.openfreemap.org/styles/dark";
const CENTER: [number, number] = [2.148, 41.401]; // Barcelona, tierra adentro

// Salas inventadas, solo de ejemplo.
const FACES: [number, number][] = [
  [0.18, 0.2],
  [0.36, 0.32],
  [0.53, 0.18],
  [0.43, 0.5],
  [0.66, 0.31],
  [0.8, 0.21],
];
const SPOTS: Spot[] = [
  { photo: "/hero/8.jpg", name: "Sala Nébula", color: "#EC4899", faces: [FACES[1], FACES[2], FACES[3]] },
  { photo: "/hero/4.jpg", name: "Club Marea", color: "#22D3EE", faces: [FACES[4], FACES[0], FACES[1]] },
  { photo: "/hero/5.jpg", name: "Ático 21", color: "#F59E0B", faces: [FACES[5], FACES[3], FACES[4]] },
];
// Dónde cae cada sala dentro del mapa (fracción de ancho y alto). El mar queda a la derecha del todo.
const PLACES_WIDE = [[0.2, 0.66], [0.47, 0.9], [0.72, 0.6]];
const PLACES_NARROW = [[0.28, 0.4], [0.68, 0.67], [0.3, 0.94]];

/** La ciudad de noche: un mapa oscuro que gira despacio, con salas de ejemplo. */
export default function CityMap() {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [pins, setPins] = useState<HTMLElement[]>([]);
  // Los sitios aparecen cuando el mapa ya se está viendo, para que se vea la entrada
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        setSeen(true);
      },
      { threshold: 0.45 },
    );
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const container = box.current!;
    let cancelled = false;
    let cleanup = () => {};

    const load = async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled) return;
      // El worker se sirve desde public/ (lo copia el `postinstall` de package.json)
      maplibre.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      const map = new maplibre.Map({
        container,
        style: STYLE_URL,
        center: CENTER,
        zoom: 15,
        pitch: 60,
        bearing: -8,
        interactive: false, // es decorativo: no debe robar el scroll de la página
        attributionControl: { compact: true },
      });
      // Edificios en 3D: forma y altura vienen en las teselas del proveedor
      map.once("load", () => {
        map.addLayer(
          {
            id: "edificios-3d",
            type: "fill-extrusion",
            source: "openmaptiles",
            "source-layer": "building",
            minzoom: 13,
            paint: {
              "fill-extrusion-color": [
                "interpolate",
                ["linear"],
                ["coalesce", ["get", "render_height"], 0],
                0,
                "#22222b",
                60,
                "#5a5a70",
              ],
              "fill-extrusion-height": ["coalesce", ["get", "render_height"], 0],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.9,
            },
          },
          // por debajo de los nombres de las calles
          map.getStyle().layers.find((l) => l.type === "symbol")?.id,
        );
      });
      // La licencia obliga a dar el crédito; se deja recogido en el botón ⓘ
      map.once("load", () => {
        const credit = container.querySelector(".maplibregl-ctrl-attrib");
        credit?.classList.remove("maplibregl-compact-show");
        credit?.removeAttribute("open");
      });
      const { clientWidth: w, clientHeight: h } = container;
      const places = w < 768 ? PLACES_NARROW : PLACES_WIDE;
      setPins(
        places.map(([x, y], n) => {
          const element = document.createElement("div");
          element.style.zIndex = String(Math.round(y * 100)); // el de más abajo, delante
          new maplibre.Marker({ element })
            .setLngLat(map.unproject([w * x, h * y]))
            .addTo(map);
          return element;
        }),
      );

      let side = 1;
      const turn = () => {
        map.easeTo({ bearing: 8 * side, duration: 30000, easing: (x) => x });
        side = -side;
      };
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        map.once("load", () => {
          turn();
          map.on("moveend", turn);
        });
      }
      cleanup = () => {
        map.off("moveend", turn); // si no, al cortar el giro se relanza
        map.remove();
      };
    };

    // La librería y el mapa solo se descargan cuando la sección está cerca
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        void load();
      },
      { rootMargin: "600px" },
    );
    io.observe(container);

    return () => {
      cancelled = true;
      io.disconnect();
      cleanup();
    };
  }, []);

  return (
    <section className="w-full pb-[clamp(5rem,10vw,10rem)] pt-[clamp(2rem,5vw,5rem)]">
      <div className="mx-auto flex max-w-5xl flex-col items-center px-5 text-center">
        <h2 className="font-display text-[clamp(2.75rem,6.5vw,6.5rem)] font-bold leading-[0.9]">
          <span className="block">{t("cityMap.title1")}</span>
          <span className="block">{t("cityMap.title2")}</span>
        </h2>
        <p className="mt-6 max-w-[52ch] text-lg text-muted md:text-xl lg:text-2xl">
          {t("cityMap.sub")}
        </p>
      </div>

      {/* A sangre y fundido con el fondo, sin caja */}
      <div className="relative mt-6 h-[min(760px,82svh)] min-h-[520px] w-full [&_.maplibregl-ctrl-attrib]:opacity-40 [&_.maplibregl-canvas]:[mask-image:radial-gradient(75%_65%_at_50%_58%,#000_45%,transparent_100%)]">
        <div className="absolute inset-0">
          <div ref={box} className="size-full !bg-transparent" />
        </div>
        {seen &&
          pins.map((element, n) =>
            createPortal(<CityPin spot={SPOTS[n]} index={n} />, element, SPOTS[n].photo),
          )}
      </div>
    </section>
  );
}
