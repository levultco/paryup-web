"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import {
  AddressSearch,
  type PickedPlace,
} from "@/components/organizations/AddressSearch";
import type { Loc } from "@/components/organizations/VenueAddress";
import { Dialog } from "@/components/organizations/promoters-ui";
import { pillButton, primaryButton } from "@/components/organizations/ui";
import { orgFetch } from "@/lib/org-api";

type Venue = { id: string; name: string; address: string };
type Row = { key: string; name: string; address: string; pick: () => void };

const input =
  "w-full rounded-xl bg-white/[0.07] px-3.5 py-3 text-[15px] text-white outline-none transition-colors placeholder:text-white/30 focus:bg-white/[0.11] focus-visible:ring-2 focus-visible:ring-white/20 disabled:opacity-50";

function Rows({ rows, disabled }: { rows: Row[]; disabled: boolean }) {
  return (
    <ul className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl bg-white/[0.05]">
      {rows.map((r) => (
        <li key={r.key}>
          <button
            type="button"
            disabled={disabled}
            onClick={r.pick}
            className="block w-full px-4 py-3 text-left transition-colors hover:bg-white/[0.07] focus-visible:bg-white/[0.07] focus-visible:outline-none disabled:opacity-50"
          >
            <span className="block text-[15px] font-medium text-white">
              {r.name}
            </span>
            <span className="mt-0.5 block text-[13px] text-white/50">
              {r.address}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Elige dónde es un evento: un sitio ya usado, otro del catálogo de ParyUp o uno nuevo.
 * Lo elegido queda guardado en los sitios de la organización.
 */
export function VenuePicker({
  open,
  onClose,
  slug,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  slug: string;
  onPick: (location: Loc) => void;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onClose={onClose} title={t("orgs.venue.title")}>
      <PickerBody
        slug={slug}
        onPick={(loc) => {
          onPick(loc);
          onClose();
        }}
      />
    </Dialog>
  );
}

function PickerBody({
  slug,
  onPick,
}: {
  slug: string;
  onPick: (location: Loc) => void;
}) {
  const { t } = useI18n();
  const [used, setUsed] = useState<Loc[] | null>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ q: string; venues: Venue[] } | null>(
    null,
  );
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const [similar, setSimilar] = useState<Venue[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const q = query.trim();

  useEffect(() => {
    let active = true;
    orgFetch<{ locations: Loc[] }>(slug, "locations").then((res) => {
      if (active) setUsed(res.data?.locations ?? []);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (q.length < 2) return;
    let active = true;
    const timer = setTimeout(async () => {
      const res = await orgFetch<{ venues: Venue[] }>(
        slug,
        `venues?query=${encodeURIComponent(q)}`,
      );
      if (!active) return;
      setError(res.ok ? null : t("orgs.venue.errSearch"));
      setFound({ q, venues: res.data?.venues ?? [] });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q, slug, t]);

  const save = async (body: Record<string, unknown>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await orgFetch<{
      location?: Loc;
      code?: string;
      details?: { candidates?: Venue[] };
    }>(slug, "locations", { method: "POST", body });
    setBusy(false);
    if (res.ok && res.data?.location) return onPick(res.data.location);
    const candidates = res.data?.details?.candidates;
    if (res.data?.code === "VENUE_SIMILAR" && candidates?.length) {
      setSimilar(candidates);
      return;
    }
    setError(
      t(
        res.status === 403
          ? "orgs.ev.err.forbidden"
          : res.data?.code === "VENUE_ADDRESS_NOT_FOUND"
            ? "orgs.venue.errAddress"
            : "orgs.venue.errSave",
      ),
    );
  };

  const saveNew = (confirmNew: boolean) => {
    if (!place || !name.trim()) return;
    void save({ ...place, name: name.trim(), confirmNew });
  };

  const venueRow = (v: Venue): Row => ({
    key: v.id,
    name: v.name,
    address: v.address,
    pick: () => void save({ venueId: v.id }),
  });

  const errorLine = (
    <p aria-live="polite" className="text-[13px] text-red-400 empty:hidden">
      {error}
    </p>
  );

  if (similar) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-white/60">{t("orgs.venue.similar")}</p>
        <Rows rows={similar.map(venueRow)} disabled={busy} />
        {errorLine}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={pillButton}
            disabled={busy}
            onClick={() => saveNew(true)}
          >
            {t("orgs.venue.isOther", { name: name.trim() })}
          </button>
          <button
            type="button"
            className={pillButton}
            disabled={busy}
            onClick={() => setSimilar(null)}
          >
            {t("orgs.venue.back")}
          </button>
        </div>
      </div>
    );
  }

  if (adding) {
    return (
      <form
        className="flex min-h-[28rem] flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          saveNew(false);
        }}
      >
        <label className="flex flex-col gap-2 text-sm text-white/55">
          {t("orgs.venue.name")}
          <input
            className={input}
            value={name}
            maxLength={120}
            autoFocus
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-2 text-sm text-white/55">
          {t("orgs.venue.address")}
          <AddressSearch
            className={input}
            placeholder={t("orgs.pf.addressPlaceholder")}
            initialValue={place?.address}
            onType={() => setPlace(null)}
            onPick={setPlace}
          />
          <span className="text-xs text-white/40">
            {t("orgs.ed.errAddress")}
          </span>
        </label>
        {errorLine}
        <div className="mt-auto flex flex-wrap gap-2">
          <button
            type="submit"
            className={primaryButton}
            disabled={busy || !place || !name.trim()}
            aria-busy={busy}
          >
            {t("orgs.venue.save")}
          </button>
          <button
            type="button"
            className={pillButton}
            disabled={busy}
            onClick={() => setAdding(false)}
          >
            {t("orgs.venue.back")}
          </button>
        </div>
      </form>
    );
  }

  const searching = q.length >= 2;
  const rows: Row[] = searching
    ? (found?.venues ?? []).map(venueRow)
    : (used ?? []).map((l) => ({
        key: l.id,
        name: l.name,
        address: l.address,
        pick: () => onPick(l),
      }));
  const empty = searching && found?.q === q && rows.length === 0 && !error;

  return (
    <div className="flex min-h-[22rem] flex-col gap-4">
      <input
        type="search"
        className={input}
        value={query}
        maxLength={120}
        aria-label={t("orgs.venue.search")}
        placeholder={t("orgs.venue.search")}
        autoFocus
        onChange={(e) => setQuery(e.target.value)}
      />
      {!searching && rows.length > 0 ? (
        <p className="text-[13px] text-white/45">{t("orgs.venue.used")}</p>
      ) : null}
      {rows.length > 0 ? <Rows rows={rows} disabled={busy} /> : null}
      {empty || (!searching && used?.length === 0) ? (
        <p className="text-sm text-white/55">
          {t(empty ? "orgs.venue.none" : "orgs.venue.start")}
        </p>
      ) : null}
      {errorLine}
      <button
        type="button"
        className={`${pillButton} mt-auto self-start`}
        disabled={busy}
        onClick={() => {
          setName(searching ? q : "");
          setPlace(null);
          setError(null);
          setAdding(true);
        }}
      >
        {t("orgs.venue.add")}
      </button>
    </div>
  );
}
