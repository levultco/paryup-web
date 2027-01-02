"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import { OrgAvatar, OrgName } from "@/components/organizations/OrgAvatar";
import {
  PageHeader,
  SectionTitle,
  Card,
  pillButton,
  primaryButton,
  inputClass,
  Notice,
  SaveBar,
  UnsavedMark,
} from "@/components/organizations/ui";
import { orgFetch } from "@/lib/org-api";
import { ORG_PERMISSIONS } from "@/lib/organizations";
import { SOCIAL_PLATFORMS } from "@/lib/social";
import { ImageSlot } from "@/components/organizations/image-slot";
import { Flash } from "@/components/organizations/flash";
import {
  AddressSearch,
  type PickedPlace,
} from "@/components/organizations/AddressSearch";
import { VenueAddress } from "@/components/organizations/VenueAddress";
import { VenuePicker } from "@/components/organizations/VenuePicker";

const MAX_BYTES = 12 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const BIO_MAX = 240;

type Draft = {
  name: string;
  bio: string;
  address: string;
  /** Recinto habitual (solo promotoras). */
  venue: { id: string; name: string; address: string } | null;
  logo: string;
  banner: string;
  links: Record<string, string>;
};

const clean = (links: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(links)
      .map(([k, v]) => [k, v.trim()] as const)
      .filter(([, v]) => v),
  );

async function imageSize(
  file: File,
): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

export function ProfileEditor() {
  const { t } = useI18n();
  const router = useRouter();
  const { slug, org, can, patchOrg } = useOrg();
  const canEdit = can(ORG_PERMISSIONS.profileEdit);
  const isPromoter = org.type === "PROMOTER";
  const [pickerOpen, setPickerOpen] = useState(false);

  const initial = (): Draft => ({
    name: org.name,
    bio: org.bio ?? "",
    address: org.address ?? "",
    venue: org.defaultLocation ?? null,
    logo: org.logo ?? "",
    banner: org.banner ?? "",
    links: { ...(org.socialLinks ?? {}) },
  });
  const [draft, setDraft] = useState<Draft>(initial);
  const [saved, setSaved] = useState<Draft>(initial);
  // La dirección solo cuenta si se elige de la lista: así lleva coordenadas.
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const [addressKey, setAddressKey] = useState(0);
  const [uploading, setUploading] = useState<"logo" | "banner" | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ block: "center" });
  }, []);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setMessage(null);
    setDraft((d) => ({ ...d, [key]: value }));
  };

  const dirty =
    draft.name.trim() !== saved.name ||
    draft.bio.trim() !== saved.bio ||
    draft.address.trim() !== saved.address ||
    draft.venue?.id !== saved.venue?.id ||
    draft.logo !== saved.logo ||
    draft.banner !== saved.banner ||
    JSON.stringify(clean(draft.links)) !== JSON.stringify(clean(saved.links));
  const addressOk =
    draft.address.trim() === saved.address || place?.address === draft.address;
  const nameOk =
    draft.name.trim().length >= 2 && draft.name.trim().length <= 80;

  const upload = async (kind: "logo" | "banner", file: File) => {
    if (!TYPES.includes(file.type))
      return setMessage({ tone: "error", text: t("orgs.pf.errType") });
    if (file.size > MAX_BYTES)
      return setMessage({ tone: "error", text: t("orgs.pf.errSize") });

    setMessage(null);
    setUploading(kind);
    try {
      const { width, height } = await imageSize(file);
      if (width > 8192 || height > 8192) {
        setMessage({ tone: "error", text: t("orgs.pf.errDims") });
        return;
      }
      const form = new FormData();
      form.set("file", file);
      form.set("kind", kind);
      form.set("width", String(width));
      form.set("height", String(height));
      const res = await fetch(
        `/api/organizations/${encodeURIComponent(slug)}/media`,
        {
          method: "POST",
          body: form,
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        const text =
          data?.code === "type"
            ? t("orgs.pf.errType")
            : data?.code === "size"
              ? t("orgs.pf.errSize")
              : data?.code === "forbidden"
                ? t("orgs.pf.errForbidden")
                : t("orgs.pf.errUpload");
        setMessage({ tone: "error", text });
        return;
      }
      setDraft((d) => ({ ...d, [kind]: data.url }));
    } catch {
      setMessage({ tone: "error", text: t("orgs.pf.errUpload") });
    } finally {
      setUploading(null);
    }
  };

  const save = async () => {
    if (!dirty || !nameOk || !addressOk || saving) return;
    setSaving(true);
    setMessage(null);
    const body: Record<string, unknown> = {};
    if (draft.name.trim() !== saved.name) body.name = draft.name.trim();
    if (draft.bio.trim() !== saved.bio) body.bio = draft.bio.trim();
    if (place && draft.address.trim() !== saved.address) body.location = place;
    if (draft.venue?.id !== saved.venue?.id)
      body.defaultLocationId = draft.venue?.id ?? null;
    if (draft.logo !== saved.logo) body.logo = draft.logo;
    if (draft.banner !== saved.banner) body.banner = draft.banner;
    if (
      JSON.stringify(clean(draft.links)) !== JSON.stringify(clean(saved.links))
    ) {
      body.socialLinks = clean(draft.links);
    }
    const res = await orgFetch<{ organization?: Record<string, unknown> }>(
      slug,
      "profile",
      {
        method: "PATCH",
        body,
      },
    );
    setSaving(false);
    if (!res.ok) {
      setMessage({
        tone: "error",
        text:
          res.status === 403 ? t("orgs.pf.errForbidden") : t("orgs.pf.errSave"),
      });
      return;
    }
    const next: Draft = {
      ...draft,
      name: draft.name.trim(),
      bio: draft.bio.trim(),
      address: draft.address.trim(),
      links: clean(draft.links),
    };
    setDraft(next);
    setSaved(next);
    setPlace(null);
    patchOrg({
      name: next.name,
      bio: next.bio || null,
      address: next.address || null,
      defaultLocation: next.venue,
      logo: next.logo || null,
      banner: next.banner || null,
      socialLinks: Object.keys(next.links).length ? next.links : null,
    });
    // Venía de crear un evento sin dirección: vuelve a donde estaba.
    if (
      next.address &&
      new URLSearchParams(window.location.search).get("next") === "event"
    ) {
      router.push(`/${slug}/events/new`);
      return;
    }
    setMessage({ tone: "success", text: t("orgs.pf.saved") });
  };

  const discard = () => {
    setDraft(saved);
    setPlace(null);
    setAddressKey((k) => k + 1);
    setMessage(null);
  };

  const previewLinks = SOCIAL_PLATFORMS.filter((p) =>
    draft.links[p.id]?.trim(),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("orgs.pf.title")} subtitle={t("orgs.pf.subtitle")} />
      {!canEdit ? <Notice tone="error">{t("orgs.pf.readOnly")}</Notice> : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          <Card title={t("orgs.pf.images")}>
            <div id="banner" className="scroll-mt-28">
              <p className="mb-2 text-[13px] font-medium text-ink-2">
                {t("orgs.field.banner")}
              </p>
              <ImageSlot
                className="h-32 w-full sm:h-40"
                src={draft.banner}
                title={t("orgs.img.banner")}
                hint={t("orgs.img.hintBanner")}
                uploading={uploading === "banner"}
                disabled={!canEdit}
                onFile={(file) => upload("banner", file)}
                onRemove={() => set("banner", "")}
              />
            </div>

            <div id="logo" className="mt-6 scroll-mt-28">
              <p className="mb-2 text-[13px] font-medium text-ink-2">
                {t("orgs.field.logo")}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <ImageSlot
                  circle
                  className="h-20 w-20 shrink-0"
                  src={draft.logo}
                  title={t("orgs.img.logo")}
                  uploading={uploading === "logo"}
                  disabled={!canEdit}
                  onFile={(file) => upload("logo", file)}
                />
                {canEdit && draft.logo ? (
                  <button
                    type="button"
                    className={pillButton}
                    disabled={!!uploading}
                    onClick={() => set("logo", "")}
                  >
                    {t("orgs.pf.remove")}
                  </button>
                ) : null}
              </div>
              {canEdit ? (
                <p className="mt-3 text-xs text-ink-3">
                  {t("orgs.pf.imageHint")}
                </p>
              ) : null}
            </div>
          </Card>

          <Card title={t("orgs.pf.info")}>
            <div className="flex flex-col gap-5">
              <label className="flex flex-col gap-2 text-[13px] font-medium text-ink-2">
                {t("orgs.pf.name")}
                <input
                  className={inputClass}
                  value={draft.name}
                  maxLength={80}
                  disabled={!canEdit}
                  onChange={(e) => set("name", e.target.value)}
                  aria-invalid={!nameOk}
                />
                {!nameOk ? (
                  <span className="text-[13px] font-normal text-negative">
                    {t("orgs.pf.errName")}
                  </span>
                ) : null}
              </label>
              <label
                id="bio"
                className="flex scroll-mt-28 flex-col gap-2 text-[13px] font-medium text-ink-2"
              >
                {t("orgs.pf.bio")}
                <textarea
                  className={`${inputClass} min-h-28 resize-y`}
                  value={draft.bio}
                  maxLength={BIO_MAX}
                  disabled={!canEdit}
                  onChange={(e) => set("bio", e.target.value)}
                />
                <span className="self-end text-xs font-normal tabular-nums text-ink-3">
                  {draft.bio.length}/{BIO_MAX}
                </span>
              </label>
              {isPromoter ? (
                can(ORG_PERMISSIONS.eventsCreate) ? (
                  <div id="address" className="scroll-mt-28">
                    <p className="mb-2 text-[13px] font-medium text-ink-2">
                      {t("orgs.pf.defaultVenue")}
                    </p>
                    <VenueAddress
                      isPromoter
                      name={draft.venue?.name ?? ""}
                      address={draft.venue?.address}
                      hint={t("orgs.pf.defaultVenueHint")}
                      onChoose={canEdit ? () => setPickerOpen(true) : undefined}
                    />
                    {draft.venue ? (
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-3">
                        <span>{t("orgs.pf.defaultVenueHint")}</span>
                        {canEdit ? (
                          <button
                            type="button"
                            className="text-ink-2 underline decoration-hairline-strong underline-offset-4 hover:text-ink"
                            onClick={() => set("venue", null)}
                          >
                            {t("orgs.pf.remove")}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                    <VenuePicker
                      open={pickerOpen}
                      onClose={() => setPickerOpen(false)}
                      slug={slug}
                      onPick={({ id, name, address }) =>
                        set("venue", { id, name, address })
                      }
                    />
                  </div>
                ) : null
              ) : (
                <label
                  id="address"
                  className="flex scroll-mt-28 flex-col gap-2 text-[13px] font-medium text-ink-2"
                >
                  {t("orgs.pf.address")}
                  <AddressSearch
                    key={addressKey}
                    className={inputClass}
                    initialValue={draft.address}
                    disabled={!canEdit}
                    placeholder={t("orgs.pf.addressPlaceholder")}
                    onType={(value) => {
                      setPlace(null);
                      set("address", value);
                    }}
                    onPick={(picked) => {
                      setPlace(picked);
                      set("address", picked.address);
                    }}
                  />
                  <span
                    className={`text-[13px] font-normal ${addressOk ? "text-ink-3" : "text-negative"}`}
                  >
                    {t(
                      addressOk ? "orgs.pf.addressHint" : "orgs.ed.errAddress",
                    )}
                  </span>
                </label>
              )}
            </div>
          </Card>

          <Card id="links" title={t("orgs.pf.links")}>
            <div className="grid gap-5 sm:grid-cols-2">
              {SOCIAL_PLATFORMS.map((p) => (
                <label
                  key={p.id}
                  className="flex flex-col gap-2 text-[13px] font-medium text-ink-2"
                >
                  {p.name}
                  <input
                    className={inputClass}
                    value={draft.links[p.id] ?? ""}
                    maxLength={2000}
                    placeholder={t("orgs.pf.linkPlaceholder")}
                    disabled={!canEdit}
                    autoCapitalize="none"
                    spellCheck={false}
                    onChange={(e) =>
                      set("links", { ...draft.links, [p.id]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
          </Card>

          {canEdit ? (
            <SaveBar
              status={
                dirty ? (
                  <UnsavedMark>{t("orgs.save.dirty")}</UnsavedMark>
                ) : (
                  t("orgs.save.clean")
                )
              }
            >
              <Flash message={message} />
              <button
                type="button"
                className={pillButton}
                disabled={!dirty || saving}
                onClick={discard}
              >
                {t("orgs.pf.discard")}
              </button>
              <button
                type="button"
                className={primaryButton}
                disabled={
                  !dirty || !nameOk || !addressOk || saving || !!uploading
                }
                onClick={save}
                aria-busy={saving}
              >
                {saving ? t("orgs.pf.saving") : t("orgs.pf.save")}
              </button>
            </SaveBar>
          ) : null}
        </div>

        <aside className="xl:sticky xl:top-8 xl:self-start">
          <SectionTitle>{t("orgs.pf.preview")}</SectionTitle>
          <div className="overflow-hidden rounded-card bg-surface shadow-card">
            <div className="h-24 bg-fill-2">
              {draft.banner ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={draft.banner}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="p-5">
              <span className="-mt-14 block w-fit rounded-full bg-surface p-1">
                <OrgAvatar
                  org={{
                    name: draft.name || org.name,
                    logo: draft.logo || null,
                  }}
                  size={72}
                />
              </span>
              <p className="font-display mt-3 text-xl font-semibold text-ink">
                <OrgName
                  org={{
                    name: draft.name.trim() || org.name,
                    isVerified: org.isVerified,
                  }}
                />
              </p>
              <p className="text-sm text-ink-3">@{org.slug}</p>
              {draft.address.trim() ? (
                <p className="mt-1 text-sm text-ink-3">
                  {draft.address.trim()}
                </p>
              ) : null}
              {draft.bio.trim() ? (
                <p className="mt-3 text-sm text-ink-2">{draft.bio.trim()}</p>
              ) : null}
              {previewLinks.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {previewLinks.map((p) => (
                    <span
                      key={p.id}
                      className="rounded-full px-3 py-1 text-xs"
                      style={{ background: p.color, color: p.textColor }}
                    >
                      {p.name}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <p className="mt-3 px-1 text-[13px] leading-5 text-ink-3">
            {t("orgs.pf.verifiedNote")}
          </p>
        </aside>
      </div>
    </div>
  );
}
