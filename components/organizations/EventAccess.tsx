"use client";

import { UserAvatar } from "@/components/common/UserAvatar";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import {
  Card,
  pillButton,
  primaryButton,
  Badge,
  Notice,
  EmptyState,
} from "@/components/organizations/ui";
import { DISCOVERY_TZ } from "@/lib/discovery";
import { intlLocale } from "@/lib/i18n";
import { orgFetch } from "@/lib/org-api";
import type { AccessRequest, ListEntry, RequestStatus } from "@/lib/reserved";
import { LetterOpenedIcon, UsersGroupIcon } from "@/components/icons/solar";
import { Segmented } from "@/components/organizations/promoters-ui";
import { Select } from "@/components/organizations/select";
import { ListSkeleton } from "@/components/organizations/skeletons";

const REQUEST_FILTERS: (RequestStatus | "")[] = [
  "PENDING",
  "APPROVED_PENDING_PAYMENT",
  "CONFIRMED",
  "",
];
const LIST_FILTERS = ["", "ACTIVE", "USED"] as const;

function Person({ id, image }: { id: string; image: string | null }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-fill-2 text-sm font-semibold text-ink">
      <UserAvatar id={id} image={image} />
    </span>
  );
}

/** Solicitudes de lista y reservado, e inscritos en lista, de un evento. Los datos personales se reducen al mínimo. */
export function EventAccess({ eventId }: { eventId: string }) {
  const { t, locale } = useI18n();
  const { slug } = useOrg();
  const [tab, setTab] = useState<"requests" | "list">("requests");
  const [reqFilter, setReqFilter] = useState<RequestStatus | "">("PENDING");
  const [listFilter, setListFilter] =
    useState<(typeof LIST_FILTERS)[number]>("");
  const [requests, setRequests] = useState<AccessRequest[] | null>(null);
  const [entries, setEntries] = useState<ListEntry[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const time = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: DISCOVERY_TZ,
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });

  const loadRequests = useCallback(async () => {
    const res = await orgFetch<AccessRequest[] | { requests: AccessRequest[] }>(
      slug,
      `events/${eventId}/access-requests${reqFilter ? `?status=${reqFilter}` : ""}`,
    );
    if (!res.ok || !res.data) return setError(t("orgs.ac.loadError"));
    setError(null);
    setRequests(Array.isArray(res.data) ? res.data : (res.data.requests ?? []));
  }, [slug, eventId, reqFilter, t]);

  const loadEntries = useCallback(
    async (after?: string | null) => {
      const params = new URLSearchParams({ limit: "20" });
      if (listFilter) params.set("status", listFilter);
      if (after) params.set("cursor", after);
      const res = await orgFetch<{
        entries: ListEntry[];
        nextCursor: string | null;
      }>(slug, `events/${eventId}/list/entries?${params}`);
      if (!res.ok || !res.data) return setError(t("orgs.ac.loadError"));
      setError(null);
      setEntries((prev) =>
        after && prev ? [...prev, ...res.data!.entries] : res.data!.entries,
      );
      setCursor(res.data.nextCursor);
    },
    [slug, eventId, listFilter, t],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (tab === "requests") void loadRequests();
    else void loadEntries();
  }, [tab, loadRequests, loadEntries]);

  const act = async (id: string, action: "approve" | "reject" | "cancel") => {
    setBusy(id);
    const res = await orgFetch(
      slug,
      `events/${eventId}/access-requests/${id}/${action}`,
      { method: "POST", body: {} },
    );
    setBusy(null);
    if (!res.ok) return setError(t("orgs.ac.actionError"));
    await loadRequests();
  };

  return (
    <Card title={t("orgs.ac.title")}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label={t("orgs.ac.title")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "requests", label: t("orgs.ac.requests") },
            { value: "list", label: t("orgs.ac.list") },
          ]}
        />
        {tab === "requests" ? (
          <Select
            size="sm"
            value={reqFilter}
            onChange={(v) => {
              setRequests(null);
              setReqFilter(v);
            }}
            label={t("orgs.ev.col.status")}
            options={REQUEST_FILTERS.map((f) => ({
              value: f,
              label: f ? t(`orgs.ac.st.${f}`) : t("orgs.ac.all"),
            }))}
          />
        ) : (
          <Select
            size="sm"
            value={listFilter}
            onChange={(v) => {
              setEntries(null);
              setListFilter(v);
            }}
            label={t("orgs.ev.col.status")}
            options={LIST_FILTERS.map((f) => ({
              value: f,
              label: f ? t(`orgs.ac.ls.${f}`) : t("orgs.ac.all"),
            }))}
          />
        )}
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}

      {tab === "requests" ? (
        requests === null ? (
          <ListSkeleton bare rows={3} />
        ) : requests.length === 0 ? (
          <EmptyState
            compact
            bare
            Icon={LetterOpenedIcon}
            title={t("orgs.ac.empty")}
          />
        ) : (
          <ul className="flex flex-col divide-y divide-hairline">
            {requests.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Person id={r.requester.id} image={r.requester.image} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-tight">
                  <span className="truncate text-sm font-medium text-ink">
                    {r.requester.name}
                    <span className="ml-2 rounded-full bg-fill-2 px-2 py-0.5 text-xs font-normal text-ink-2">
                      {t(`orgs.ac.kind.${r.kind}`)}
                    </span>
                  </span>
                  <span className="truncate text-xs text-ink-3">
                    {[
                      r.partySize === 1
                        ? t("orgs.ac.partyOne")
                        : r.partySize
                          ? t("orgs.ac.party", { count: r.partySize })
                          : null,
                      r.reservedTableType
                        ? `${r.reservedTableType.area?.name ? `${r.reservedTableType.area.name} · ` : ""}${r.reservedTableType.name}`
                        : null,
                      r.totalPayNowAmount
                        ? t("orgs.ac.payNow", { amount: r.totalPayNowAmount })
                        : null,
                      t(`orgs.ac.st.${r.status}`),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {r.contactName || r.contactPhone ? (
                    <span className="truncate text-xs text-ink-3">
                      {t("orgs.ac.contact")}:{" "}
                      {[r.contactName, r.contactPhone]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  ) : null}
                  {r.notes ? (
                    <span className="text-xs text-ink-3">{r.notes}</span>
                  ) : null}
                </span>
                <span className="flex gap-2">
                  {r.status === "PENDING" ? (
                    <>
                      <button
                        type="button"
                        className={primaryButton}
                        disabled={busy === r.id}
                        onClick={() => act(r.id, "approve")}
                      >
                        {t("orgs.ac.approve")}
                      </button>
                      <button
                        type="button"
                        className={pillButton}
                        disabled={busy === r.id}
                        onClick={() => act(r.id, "reject")}
                      >
                        {t("orgs.ac.reject")}
                      </button>
                    </>
                  ) : r.status === "APPROVED" ||
                    r.status === "APPROVED_PENDING_PAYMENT" ||
                    r.status === "CONFIRMED" ? (
                    <button
                      type="button"
                      className={pillButton}
                      disabled={busy === r.id}
                      onClick={() => act(r.id, "cancel")}
                    >
                      {t("orgs.ac.cancel")}
                    </button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )
      ) : entries === null ? (
        <ListSkeleton bare rows={3} />
      ) : entries.length === 0 ? (
        <EmptyState
          compact
          bare
          Icon={UsersGroupIcon}
          title={t("orgs.ac.emptyList")}
        />
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-hairline">
            {entries.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Person id={e.user.id} image={e.user.image} />
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-sm font-medium text-ink">
                    {e.user.name}
                  </span>
                  <span className="truncate text-xs text-ink-3">
                    {[
                      e.ticket.name,
                      e.partySize === 1
                        ? t("orgs.ac.partyOne")
                        : t("orgs.ac.party", { count: e.partySize }),
                      e.usedAt
                        ? t("orgs.ac.usedAt", {
                            time: time.format(new Date(e.usedAt)),
                          })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span
                  className="font-mono text-xs text-ink-2"
                  aria-label={t("orgs.ac.code")}
                >
                  {e.accessCode}
                </span>
                <Badge tone={e.status === "ACTIVE" ? "positive" : "neutral"}>
                  {t(`orgs.ac.ls.${e.status}`)}
                </Badge>
              </li>
            ))}
          </ul>
          {cursor ? (
            <button
              type="button"
              className={`${pillButton} mt-4`}
              onClick={() => loadEntries(cursor)}
            >
              {t("orgs.ac.loadMore")}
            </button>
          ) : null}
        </>
      )}
    </Card>
  );
}
