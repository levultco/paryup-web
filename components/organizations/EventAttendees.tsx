"use client";

import { UserAvatar } from "@/components/common/UserAvatar";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import {
  Card,
  pillButton,
  SearchField,
  Badge,
  EmptyState,
} from "@/components/organizations/ui";
import { DISCOVERY_TZ } from "@/lib/discovery";
import { intlLocale } from "@/lib/i18n";
import { orgFetch } from "@/lib/org-api";
import type { Attendee } from "@/lib/sales";
import { UsersGroupIcon } from "@/components/icons/solar";
import { Select } from "@/components/organizations/select";
import { ListSkeleton } from "@/components/organizations/skeletons";

const STATUSES = ["", "ACTIVE", "USED", "CANCELLED", "REFUNDED"] as const;

/** Entradas emitidas del evento. Solo nombre y entrada: el contacto de los compradores no se expone. */
export function EventAttendees({ eventId }: { eventId: string }) {
  const { t, locale } = useI18n();
  const { slug } = useOrg();
  const [items, setItems] = useState<Attendee[] | null>(null);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [failed, setFailed] = useState(false);

  const time = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: DISCOVERY_TZ,
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    async (after?: string | null) => {
      const params = new URLSearchParams({ limit: "25" });
      if (status) params.set("status", status);
      if (query) params.set("search", query);
      if (after) params.set("cursor", after);
      const res = await orgFetch<{
        attendees: Attendee[];
        total: number;
        nextCursor: string | null;
      }>(slug, `events/${eventId}/attendees?${params}`);
      if (!res.ok || !res.data) return setFailed(true);
      setFailed(false);
      setItems((prev) =>
        after && prev ? [...prev, ...res.data!.attendees] : res.data!.attendees,
      );
      setTotal(res.data.total);
      setCursor(res.data.nextCursor);
    },
    [slug, eventId, status, query],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <Card title={t("orgs.sl.attendees")}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchField
          value={search}
          onChange={(value) => {
            setItems(null);
            setSearch(value);
          }}
          placeholder={t("orgs.sl.searchAttendee")}
          clearLabel={t("orgs.search.clear")}
          className="flex-1 basis-56 sm:max-w-xs"
        />
        <Select
          size="sm"
          value={status}
          onChange={(v) => {
            setItems(null);
            setStatus(v);
          }}
          label={t("orgs.ev.col.status")}
          options={STATUSES.map((s) => ({
            value: s,
            label: s ? t(`orgs.sl.as.${s}`) : t("orgs.sl.all"),
          }))}
        />
        {items ? (
          <span className="ml-auto text-[13px] text-ink-2">
            {t("orgs.sl.attendeesCount", { count: total })}
          </span>
        ) : null}
      </div>
      {failed ? (
        <p className="text-sm text-ink-2">{t("orgs.sl.loadError")}</p>
      ) : items === null ? (
        <ListSkeleton bare rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          compact
          bare
          Icon={UsersGroupIcon}
          title={t("orgs.sl.noAttendees")}
        />
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-hairline">
            {items.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-fill-2 text-sm font-semibold text-ink">
                  <UserAvatar id={a.holder.id} image={a.holder.image} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-sm font-medium text-ink">
                    {a.holder.name}
                  </span>
                  <span className="truncate text-xs text-ink-3">
                    {[
                      a.ticketName,
                      a.releaseName,
                      a.usedAt ? time.format(new Date(a.usedAt)) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                {a.codeLastFour ? (
                  <span className="font-mono text-xs text-ink-3">
                    ···· {a.codeLastFour}
                  </span>
                ) : null}
                <Badge
                  tone={
                    a.status === "ACTIVE"
                      ? "positive"
                      : a.status === "USED"
                        ? "neutral"
                        : "warning"
                  }
                >
                  {t(`orgs.sl.as.${a.status}`)}
                </Badge>
              </li>
            ))}
          </ul>
          {cursor ? (
            <button
              type="button"
              className={`${pillButton} mt-4`}
              onClick={() => load(cursor)}
            >
              {t("orgs.sl.loadMore")}
            </button>
          ) : null}
        </>
      )}
      <p className="mt-4 text-xs text-ink-3">{t("orgs.sl.privacy")}</p>
    </Card>
  );
}
