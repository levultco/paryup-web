"use client";

import { useCallback, useEffect, useState } from "react";
import { catalogFetch } from "@/components/admin/catalog-api";
import {
  AddressSearch,
  type PickedPlace,
} from "@/components/organizations/AddressSearch";
import { Switch } from "@/components/organizations/promoters-ui";
import { ListSkeleton } from "@/components/organizations/skeletons";
import { pillButton, primaryButton } from "@/components/organizations/ui";
import { notify } from "@/lib/toast";

type Venue = {
  id: string;
  name: string;
  address: string;
  city: string | null;
  verifiedAt: string | null;
  createdByOrganization: { name: string; slug: string } | null;
  _count: { events: number; locations: number };
};
type Page = { venues: Venue[]; nextCursor: string | null };
type Pair = { a: Venue; b: Venue };

const field =
  "w-full rounded-2xl bg-white/[0.07] px-4 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition-shadow placeholder:text-white/35 focus:ring-white/40";
const card =
  "rounded-[28px] bg-raised p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]";

const usage = (v: Venue) =>
  `${v._count.events} ${v._count.events === 1 ? "evento" : "eventos"}, ${v._count.locations} ${
    v._count.locations === 1 ? "organización" : "organizaciones"
  }`;

function VenueCard({
  venue,
  onSaved,
}: {
  venue: Venue;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(venue.name);
  const [typed, setTyped] = useState(venue.address);
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const [saving, setSaving] = useState(false);
  const addressChanged = typed.trim() !== venue.address;
  const addressOk = !addressChanged || place?.address === typed;

  const patch = async (body: Record<string, unknown>) => {
    setSaving(true);
    const ok = await catalogFetch(`venues/${venue.id}`, {
      method: "PATCH",
      body,
    });
    setSaving(false);
    if (!ok) return;
    setEditing(false);
    notify("success", "Guardado");
    onSaved();
  };

  return (
    <li className={card}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-[17px] font-medium text-white">{venue.name}</h3>
          <p className="mt-0.5 text-sm text-white/55">{venue.address}</p>
          <p className="mt-2 text-sm text-white/40">
            {usage(venue)}
            {venue.createdByOrganization
              ? `. Lo añadió ${venue.createdByOrganization.name}`
              : ""}
          </p>
        </div>
        <span className="flex items-center gap-3 text-sm text-white/70">
          Revisado
          <Switch
            label={`Recinto revisado: ${venue.name}`}
            checked={!!venue.verifiedAt}
            disabled={saving}
            onChange={(verified) => patch({ verified })}
          />
        </span>
      </div>
      {editing ? (
        <div className="mt-5 flex flex-col gap-3">
          <input
            className={field}
            aria-label="Nombre del recinto"
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
          />
          <AddressSearch
            className={field}
            initialValue={venue.address}
            placeholder="Dirección"
            onType={(v) => {
              setPlace(null);
              setTyped(v);
            }}
            onPick={(p) => {
              setPlace(p);
              setTyped(p.address);
            }}
          />
          <p
            className={`text-sm ${addressOk ? "text-white/45" : "text-red-400"}`}
          >
            {addressOk
              ? "También cambia en las organizaciones que lo usan. Los eventos ya creados conservan su dirección."
              : "Elige la dirección de la lista."}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className={primaryButton}
              disabled={saving || !name.trim() || !addressOk}
              onClick={() =>
                patch({
                  name: name.trim(),
                  ...(addressChanged && place
                    ? {
                        address: place.address,
                        latitude: place.latitude,
                        longitude: place.longitude,
                        city: place.city ?? "",
                        postalCode: place.postalCode ?? "",
                        countryCode: place.countryCode ?? "",
                      }
                    : {}),
                })
              }
            >
              Guardar
            </button>
            <button
              type="button"
              className={pillButton}
              onClick={() => {
                setEditing(false);
                setName(venue.name);
                setTyped(venue.address);
                setPlace(null);
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className={`${pillButton} mt-4`}
          onClick={() => setEditing(true)}
        >
          Corregir datos
        </button>
      )}
    </li>
  );
}

function DuplicateCard({ pair, onDone }: { pair: Pair; onDone: () => void }) {
  const [keep, setKeep] = useState<Venue | null>(null);
  const [saving, setSaving] = useState(false);
  const drop = keep?.id === pair.a.id ? pair.b : pair.a;

  const merge = async () => {
    setSaving(true);
    const ok = await catalogFetch(`venues/${drop.id}/merge`, {
      method: "POST",
      body: { intoId: keep!.id },
    });
    setSaving(false);
    if (!ok) return;
    notify("success", "Recintos unidos");
    onDone();
  };

  return (
    <li className={card}>
      <div className="grid gap-3 sm:grid-cols-2">
        {[pair.a, pair.b].map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={keep?.id === v.id}
            onClick={() => setKeep(v)}
            className={`rounded-2xl p-4 text-left transition-colors ${
              keep?.id === v.id
                ? "bg-white/[0.12] ring-2 ring-white/60"
                : "bg-white/[0.05] hover:bg-white/[0.08]"
            }`}
          >
            <span className="block text-[15px] font-medium text-white">
              {v.name}
            </span>
            <span className="mt-0.5 block text-sm text-white/55">
              {v.address}
            </span>
            <span className="mt-2 block text-sm text-white/40">{usage(v)}</span>
          </button>
        ))}
      </div>
      {keep ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 text-sm text-white/60">
            «{drop.name}» desaparece de la lista y todo pasa a «{keep.name}». No
            se puede deshacer. Los eventos conservan su dirección.
          </p>
          <button
            type="button"
            className={primaryButton}
            disabled={saving}
            onClick={merge}
          >
            Unir recintos
          </button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-white/45">
          Si son el mismo sitio, elige cuál conservar.
        </p>
      )}
    </li>
  );
}

/** Catálogo de recintos compartidos por todas las organizaciones. */
export function VenuesAdminView() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<Page | null>(null);
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [failed, setFailed] = useState(false);

  const url = (cursor?: string) =>
    `venues?${new URLSearchParams({
      ...(query.trim() ? { query: query.trim() } : {}),
      ...(cursor ? { cursor } : {}),
    })}`;

  const load = useCallback(async () => {
    const [data, dup] = await Promise.all([
      catalogFetch<Page>(
        `venues?${new URLSearchParams(query.trim() ? { query: query.trim() } : {})}`,
      ),
      catalogFetch<{ pairs: Pair[] }>("venues/duplicates"),
    ]);
    setFailed(!data);
    if (data) setPage(data);
    setPairs(dup?.pairs ?? []);
  }, [query]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const more = async () => {
    const data = await catalogFetch<Page>(url(page!.nextCursor!));
    if (data)
      setPage((p) => ({
        venues: [...(p?.venues ?? []), ...data.venues],
        nextCursor: data.nextCursor,
      }));
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-4xl font-semibold text-white">
          Recintos
        </h1>
        <p className="mt-1 text-sm text-white/45">
          Los sitios donde se celebran los eventos. Los comparten todas las
          organizaciones.
        </p>
      </header>

      {pairs.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-medium text-white">
            Posibles duplicados
          </h2>
          <ul className="flex flex-col gap-4">
            {pairs.map((p) => (
              <DuplicateCard
                key={`${p.a.id}-${p.b.id}`}
                pair={p}
                onDone={load}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <input
        className={`${field} sm:max-w-xs`}
        type="search"
        placeholder="Buscar por nombre o dirección"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {failed ? (
        <p className="rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
          No se pudieron cargar los recintos.
        </p>
      ) : !page ? (
        <ListSkeleton rows={2} />
      ) : page.venues.length === 0 ? (
        <p className="rounded-[28px] bg-raised p-8 text-center text-white/50">
          {query.trim()
            ? "No hay recintos con ese nombre."
            : "Aún no hay recintos. Aparecen cuando una organización añade uno."}
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {page.venues.map((v) => (
              <VenueCard
                key={`${v.id}-${v.name}-${v.address}`}
                venue={v}
                onSaved={load}
              />
            ))}
          </ul>
          {page.nextCursor ? (
            <button
              type="button"
              className={`${pillButton} self-center`}
              onClick={more}
            >
              Ver más
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
