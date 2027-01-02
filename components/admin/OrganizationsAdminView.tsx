"use client";

import { useEffect, useState } from "react";
import { catalogFetch } from "@/components/admin/catalog-api";
import { ORG_TYPE_LABEL } from "@/components/admin/labels";
import { OrgAvatar } from "@/components/organizations/OrgAvatar";
import { Select } from "@/components/organizations/select";
import { ListSkeleton } from "@/components/organizations/skeletons";
import { pillButton, primaryButton } from "@/components/organizations/ui";
import type { CommercialMode, OrganizationType } from "@/lib/organizations";
import { notify } from "@/lib/toast";

type AdminOrg = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  city: string | null;
  type: OrganizationType | null;
  commercialMode: CommercialMode;
  createdAt: string;
  primaryLocation: { name: string; address: string } | null;
  fourvenuesLink: { id: string; status: string } | null;
  eventsCount: number;
  needsVenue: boolean;
  typeChanges: {
    fromType: OrganizationType | null;
    toType: OrganizationType;
    reason: string | null;
    createdAt: string;
  }[];
};
type Page = { organizations: AdminOrg[]; nextCursor: string | null };
type Filter = "ALL" | OrganizationType | "UNCLASSIFIED";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "Todas" },
  { value: "CLUB", label: "Salas" },
  { value: "PROMOTER", label: "Promotoras" },
  { value: "UNCLASSIFIED", label: "Sin clasificar" },
];

const field =
  "w-full rounded-2xl bg-white/[0.07] px-4 py-3 text-sm text-white outline-none ring-1 ring-white/10 transition-shadow placeholder:text-white/35 focus:ring-white/40";

const typeName = (type: OrganizationType | null) =>
  type ? ORG_TYPE_LABEL[type] : "Sin clasificar";

const day = (v: string) =>
  new Date(v).toLocaleDateString("es-ES", { dateStyle: "medium" });

function OrgCard({
  org,
  onChange,
}: {
  org: AdminOrg;
  onChange: (org: AdminOrg) => void;
}) {
  const [type, setType] = useState<OrganizationType | "">(org.type ?? "");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const dirty = !!type && type !== org.type;
  const last = org.typeChanges[0];

  const save = async () => {
    setSaving(true);
    const data = await catalogFetch<{ organization: AdminOrg }>(
      `organizations/${org.id}/type`,
      { method: "PATCH", body: { type, reason: reason.trim() } },
    );
    setSaving(false);
    if (!data) return;
    setReason("");
    onChange(data.organization);
    notify("success", "Tipo guardado");
  };

  const effect =
    type === "CLUB"
      ? org.primaryLocation
        ? `Su perfil mostrará esta dirección: ${org.primaryLocation.address}.`
        : "No podrá crear eventos hasta que añada su dirección en el perfil."
      : "Elegirá el recinto en cada evento y su perfil no mostrará dirección.";

  return (
    <li className="rounded-[28px] bg-raised p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <OrgAvatar org={org} size={44} />
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-medium text-white">
              {org.name}
            </h3>
            <p className="truncate text-sm text-white/50">@{org.slug}</p>
          </div>
        </div>
        <div className="w-full sm:w-[220px]">
          <Select
            className="w-full"
            label="Tipo de organización"
            placeholder="Sin clasificar"
            dimEmpty
            value={type}
            onChange={setType}
            options={(["CLUB", "PROMOTER"] as const).map((v) => ({
              value: v,
              label: ORG_TYPE_LABEL[v],
            }))}
          />
        </div>
      </div>

      <dl className="mt-4 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="shrink-0 text-white/40">
            {org.type === "PROMOTER" ? "Recinto habitual" : "Dirección"}
          </dt>
          <dd className="min-w-0 text-white/85">
            {org.primaryLocation
              ? org.type === "PROMOTER"
                ? org.primaryLocation.name
                : org.primaryLocation.address
              : "Sin añadir"}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-white/40">Entradas</dt>
          <dd className="text-white/85">
            {org.commercialMode === "FOURVENUES" ? "Fourvenues" : "ParyUp"}
            {org.commercialMode === "NATIVE" &&
            org.fourvenuesLink?.status === "PENDING_REVIEW"
              ? ", integración con Fourvenues pendiente"
              : ""}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-white/40">Eventos</dt>
          <dd className="tabular-nums text-white/85">{org.eventsCount}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-white/40">Alta</dt>
          <dd className="text-white/85">{day(org.createdAt)}</dd>
        </div>
      </dl>

      {org.needsVenue && !dirty ? (
        <p className="mt-3 text-sm text-[#ffb005]">
          Le falta la dirección: no puede crear eventos hasta añadirla en su
          perfil.
        </p>
      ) : null}
      {last && !dirty ? (
        <p className="mt-3 text-sm text-white/45">
          De {typeName(last.fromType).toLowerCase()} a{" "}
          {typeName(last.toType).toLowerCase()} el {day(last.createdAt)}
          {last.reason ? `: ${last.reason}` : ""}
        </p>
      ) : null}

      {dirty ? (
        <div className="mt-5 flex flex-col gap-3">
          <p className="text-sm text-white/60">
            {effect} Los eventos que ya existen no cambian.
          </p>
          <input
            className={field}
            placeholder="Motivo del cambio (obligatorio)"
            value={reason}
            maxLength={300}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className={primaryButton}
              disabled={saving || reason.trim().length < 3}
              onClick={save}
            >
              Guardar tipo
            </button>
            <button
              type="button"
              className={pillButton}
              disabled={saving}
              onClick={() => setType(org.type ?? "")}
            >
              Descartar
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export function OrganizationsAdminView({
  initialQuery,
}: {
  initialQuery: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [page, setPage] = useState<Page | null>(null);
  const [failed, setFailed] = useState(false);

  const url = (cursor?: string) => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("query", query.trim());
    if (filter !== "ALL") params.set("type", filter);
    if (cursor) params.set("cursor", cursor);
    return `organizations?${params}`;
  };

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      const data = await catalogFetch<Page>(url());
      if (!active) return;
      setFailed(!data);
      if (data) setPage(data);
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, filter]);

  const more = async () => {
    const data = await catalogFetch<Page>(url(page!.nextCursor!));
    if (data)
      setPage((p) => ({
        organizations: [...(p?.organizations ?? []), ...data.organizations],
        nextCursor: data.nextCursor,
      }));
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-4xl font-semibold text-white">
          Organizaciones
        </h1>
        <p className="mt-1 text-sm text-white/45">
          El tipo decide cómo elige el sitio de sus eventos. El propietario no
          puede cambiarlo.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          className={`${field} sm:max-w-xs`}
          type="search"
          placeholder="Buscar por nombre o usuario"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`inline-flex h-9 items-center rounded-full px-4 text-sm transition-colors ${
                filter === f.value
                  ? "bg-white/[0.16] font-medium text-white"
                  : "bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {failed ? (
        <p className="rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
          No se pudieron cargar las organizaciones.
        </p>
      ) : !page ? (
        <ListSkeleton rows={2} />
      ) : page.organizations.length === 0 ? (
        <p className="rounded-[28px] bg-raised p-8 text-center text-white/50">
          No hay organizaciones con estos filtros.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {page.organizations.map((org) => (
              <OrgCard
                key={`${org.id}-${org.type}`}
                org={org}
                onChange={(next) =>
                  setPage((p) => ({
                    ...p!,
                    organizations: p!.organizations.map((o) =>
                      o.id === next.id ? next : o,
                    ),
                  }))
                }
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
