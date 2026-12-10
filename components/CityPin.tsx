"use client";

import Image from "next/image";
import { FlameGlyph } from "@/components/PhoneFloats";

export type Spot = {
  photo: string;
  name: string;
  color: string;
  /** Caras que se asoman: centro de cada una dentro de `hero/1.jpg`, de 0 a 1. */
  faces: [number, number][];
};

// Recorta una cara de la foto de grupo (la imagen ocupa 7 veces el círculo; es 3:2)
const face = ([x, y]: [number, number]) => ({
  backgroundImage: "url(/hero/1.jpg)",
  backgroundSize: "700% auto",
  backgroundPosition: `${((x * 7 - 0.5) / 6) * 100}% ${((y * 4.55 - 0.5) / 3.55) * 100}%`,
});

/** Una sala de ejemplo en el mapa: foto, caras y un haz de luz. Sin cifras: no son datos reales. */
export default function CityPin({ spot, index }: { spot: Spot; index: number }) {
  const delay = `${index * 0.28}s`;

  return (
    <div className="pointer-events-none">
      {/* Ondas sobre el suelo, aplastadas para seguir la inclinación del mapa */}
      {[0, 1, 2].map((n) => (
        <span
          key={n}
          className="absolute -left-14 -top-7 h-14 w-28 animate-[pin-ring_2.7s_ease-out_infinite] rounded-[50%] border-2 opacity-0 motion-reduce:hidden"
          style={{ borderColor: spot.color, animationDelay: `${n * 0.9}s` }}
        />
      ))}
      <span
        className="absolute -left-2 -top-1 h-2 w-4 rounded-[50%]"
        style={{ background: spot.color, boxShadow: `0 0 28px 12px ${spot.color}99` }}
      />

      <div
        className="absolute bottom-0 left-0 flex -translate-x-1/2 animate-[pin-pop_0.7s_cubic-bezier(0.22,1.4,0.36,1)_both] flex-col items-center motion-reduce:animate-none"
        style={{ animationDelay: delay, transformOrigin: "0% 100%" }}
      >
        <div
          className="relative animate-[pin-float_5s_ease-in-out_infinite] motion-reduce:animate-none"
          style={{ animationDelay: `${index * -1.3}s` }}
        >
          {[0, 1, 2].map((n) => (
            <span
              key={n}
              className="absolute -top-2 animate-[pin-rise_3s_ease-out_infinite] opacity-0 motion-reduce:hidden"
              style={{ right: `${6 + n * 20}px`, animationDelay: `${n + index * 0.5}s` }}
            >
              <FlameGlyph className="size-6" />
            </span>
          ))}
          <div
            className="w-[132px] rounded-[22px] border border-white/15 bg-[#141416]/90 p-1.5 backdrop-blur-xl md:w-[200px]"
            style={{ boxShadow: `0 18px 60px -12px ${spot.color}aa` }}
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-[17px]">
              <Image src={spot.photo} alt="" fill sizes="200px" className="object-cover" />
            </div>
            <div className="px-1.5 pb-1 pt-2">
              <p className="text-[13px] font-semibold leading-tight text-white md:text-sm">
                {spot.name}
              </p>
              <div className="mt-1.5 flex -space-x-2">
                {spot.faces.map((f) => (
                  <span
                    key={f.join()}
                    className="size-5 rounded-full border-2 border-[#141416] md:size-6"
                    style={face(f)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
        <span
          className="h-10 w-0.5 md:h-14"
          style={{ background: `linear-gradient(to bottom, ${spot.color}, transparent 20%, ${spot.color})` }}
        />
      </div>
    </div>
  );
}
