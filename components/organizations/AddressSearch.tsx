"use client";

import { useEffect, useRef, useState } from "react";

export type PickedPlace = {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  city?: string;
  postalCode?: string;
  countryCode?: string;
  mapboxPlaceId: string;
};

type Named = { name?: string };
type Feature = {
  properties: {
    mapbox_id: string;
    name?: string;
    full_address?: string;
    place_formatted?: string;
    coordinates?: { latitude: number; longitude: number };
    context?: {
      place?: Named;
      locality?: Named;
      postcode?: Named;
      country?: { country_code?: string };
    };
  };
};

const label = ({ properties: p }: Feature) =>
  p.full_address ?? [p.name, p.place_formatted].filter(Boolean).join(", ");

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

/** Buscador de direcciones (Mapbox): devuelve el lugar con sus coordenadas. */
export function AddressSearch({
  className,
  disabled,
  placeholder,
  initialValue = "",
  onType,
  onPick,
}: {
  className: string;
  disabled?: boolean;
  placeholder?: string;
  initialValue?: string;
  /** Se ha escrito algo que aún no se ha elegido de la lista. */
  onType?: (query: string) => void;
  onPick: (place: PickedPlace) => void;
}) {
  const [query, setQuery] = useState(initialValue);
  const [results, setResults] = useState<Feature[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  // Lo ya elegido no se vuelve a buscar.
  const settled = useRef(initialValue);

  useEffect(() => {
    if (query === settled.current) return;
    const q = query.trim();
    if (!TOKEN || q.length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          q,
          access_token: TOKEN,
          autocomplete: "true",
          language: "es",
          limit: "6",
          // Solo direcciones de España: una ciudad no sirve para situar un local.
          types: "address,street",
          country: "es",
          proximity: "2.1734,41.3851",
        });
        const res = await fetch(
          `https://api.mapbox.com/search/geocode/v6/forward?${params}`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { features?: Feature[] };
        setFailed(null);
        setResults(
          (data.features ?? []).filter((f) => f.properties.coordinates),
        );
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return;
        setFailed(err instanceof Error ? err.message : "error");
        setResults([]);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const pick = (f: Feature) => {
    const { coordinates, context, name, mapbox_id } = f.properties;
    const picked = label(f).slice(0, 300);
    settled.current = picked;
    setQuery(picked);
    setResults([]);
    onPick({
      name: (name || picked).slice(0, 120),
      address: picked,
      latitude: coordinates!.latitude,
      longitude: coordinates!.longitude,
      city: (context?.place?.name ?? context?.locality?.name)?.slice(0, 80),
      postalCode: context?.postcode?.name?.slice(0, 12),
      countryCode: context?.country?.country_code?.slice(0, 2).toUpperCase(),
      mapboxPlaceId: mapbox_id.slice(0, 200),
    });
  };

  return (
    <div className="relative">
      <input
        className={className}
        value={query}
        maxLength={300}
        disabled={disabled || !TOKEN}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          setQuery(e.target.value);
          if (e.target.value.trim().length < 3) setResults([]);
          onType?.(e.target.value);
        }}
      />
      {!TOKEN || failed ? (
        <p className="mt-1 text-xs text-ink-3">
          {!TOKEN
            ? "Buscador de direcciones no configurado."
            : `No se pudo buscar la dirección (${failed}).`}
        </p>
      ) : null}
      {results.length > 0 ? (
        <ul className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-inset bg-elevated p-1.5 shadow-pop">
          {results.map((f) => (
            <li key={f.properties.mapbox_id}>
              <button
                type="button"
                onClick={() => pick(f)}
                className="block w-full rounded-[12px] px-3 py-2 text-left text-sm text-ink hover:bg-fill-2"
              >
                {label(f)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
