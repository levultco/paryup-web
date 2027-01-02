"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CalendarAddIcon,
  ChevronRightIcon,
  MagnifierIcon,
  TicketIcon,
} from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import {
  PageHeader,
  pillButton,
  primaryButton,
  SearchField,
  type BadgeTone,
  Badge,
  EmptyState,
  LoadError,
} from "@/components/organizations/ui";
import { DISCOVERY_TZ } from "@/lib/discovery";
import { syncStateLabel } from "@/lib/external-events";
import { intlLocale } from "@/lib/i18n";
import { ORG_PERMISSIONS } from "@/lib/organizations";
import type { EventStatus, ManagedEventsPage } from "@/lib/events-admin";
import { Group, Segmented } from "@/components/organizations/promoters-ui";
import { Select } from "@/components/organizations/select";
import { EventCardsSkeleton } from "@/components/organizations/skeletons";

const LIMIT = 20;
type Timeframe = "upcoming" | "past" | "all";

const STATUS_TONE: Record<EventStatus, BadgeTone> = {
  PUBLISHED: "positive",
  DRAFT: "warning",
  CANCELLED: "negative",
  COMPLETED: "neutral",
};

export function StatusBadge({ status }: { status: EventStatus }) {
  const { t } = useI18n();
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {t(`orgs.ev.status.${status}`)}
    </Badge>
  );
}

export function EventsList() {
  const { t, locale } = useI18n();
  const { slug, org, can, capabilities } = useOrg();
  const canCreate = can(ORG_PERMISSIONS.eventsCreate);
  const base = `/${slug}/events`;

  const [timeframe, setTimeframe] = useState<Timeframe>("upcoming");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ManagedEventsPage | null>(null);
  const [failed, setFailed] = useState(false);

  // La búsqueda espera a que se deje de escribir y vuelve a la primera página.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(LIMIT),
      timeframe,
    });
    if (status) params.set("status", status);
    if (query) params.set("search", query);
    fetch(
      `/api/organizations/${encodeURIComponent(slug)}/events/manage?${params}`,
      {
        signal: controller.signal,
      },
    )
      .then(async (res) => {
        if (!res.ok) throw new Error("list");
        setFailed(false);
        setData(await res.json());
      })
      .catch((error) => {
        if (error?.name !== "AbortError") setFailed(true);
      });
    return () => controller.abort();
  }, [slug, page, timeframe, status, query]);

  const dateFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: DISCOVERY_TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
  const dayFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: DISCOVERY_TZ,
    day: "numeric",
  });
  const monthFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: DISCOVERY_TZ,
    month: "long",
    year: "numeric",
  });
  const weekdayFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: DISCOVERY_TZ,
    weekday: "short",
  });
  const months: { label: string; items: ManagedEventsPage["items"] }[] = [];
  for (const event of data?.items ?? []) {
    const label = monthFormat.format(new Date(event.date));
    const last = months[months.length - 1];
    if (last?.label === label) last.items.push(event);
    else months.push({ label, items: [event] });
  }
  const filtered = !!(status || query || timeframe !== "all");
  const from = data && data.total > 0 ? (data.page - 1) * data.limit + 1 : 0;
  const to = data ? Math.min(data.total, data.page * data.limit) : 0;
  const pages = data ? Math.ceil(data.total / data.limit) : 1;

  const changeTimeframe = (value: Timeframe) => {
    setTimeframe(value);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        title={t("orgs.ev.title")}
        subtitle={t("orgs.ev.subtitle", { name: org.name })}
        aside={
          canCreate ? (
            <Link href={`${base}/new`} className={primaryButton}>
              {t("orgs.ev.create")}
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label={t("orgs.ev.title")}
          value={timeframe}
          onChange={changeTimeframe}
          options={(["upcoming", "past", "all"] as const).map((value) => ({
            value,
            label: t(`orgs.ev.tf.${value}`),
          }))}
        />
        <Select
          size="sm"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          label={t("orgs.ev.col.status")}
          options={[
            { value: "", label: t("orgs.ev.status.all") },
            ...(["DRAFT", "PUBLISHED", "CANCELLED"] as const).map((s) => ({
              value: s as string,
              label: t(`orgs.ev.status.${s}`),
            })),
          ]}
        />
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder={t("orgs.ev.search")}
          clearLabel={t("orgs.search.clear")}
          className="order-first w-full sm:order-none sm:ml-auto sm:w-72"
        />
      </div>

      {failed ? (
        <LoadError>{t("orgs.ev.loadError")}</LoadError>
      ) : !data ? (
        <EventCardsSkeleton rows={4} />
      ) : data.items.length === 0 ? (
        query || status ? (
          <EmptyState
            Icon={MagnifierIcon}
            title={
              filtered && data.total === 0
                ? t("orgs.ev.noResults")
                : t("orgs.ev.empty")
            }
            text={t("orgs.ev.noResultsText")}
          />
        ) : (
          <EmptyState
            Icon={CalendarAddIcon}
            title={t("orgs.ev.empty")}
            text={t(
              capabilities.channelPending
                ? "orgs.fv.notice.noEvents"
                : capabilities.channelHome
                  ? "orgs.fv.notice.noEventsLinked"
                  : "orgs.ev.emptyText",
            )}
            action={
              canCreate ? (
                <Link href={`${base}/new`} className={primaryButton}>
                  {t("orgs.ev.create")}
                </Link>
              ) : undefined
            }
          />
        )
      ) : (
        <>
          {months.map((month) => (
            <Group
              key={month.label}
              title={month.label.charAt(0).toUpperCase() + month.label.slice(1)}
            >
              {month.items.map((event) => {
                const when = new Date(event.date);
                const faded =
                  event.status === "CANCELLED" || event.status === "COMPLETED";
                const extras = (
                  <>
                    {event.minAge ? (
                      <Badge>
                        {t("orgs.ev.minAgeChip", { age: event.minAge })}
                      </Badge>
                    ) : null}
                    {!event.isPublic ? (
                      <Badge>{t("orgs.ev.private")}</Badge>
                    ) : null}
                    {event.source === "FOURVENUES" && event.externalRef ? (
                      <Badge
                        tone={
                          event.externalRef.syncState === "ACTIVE"
                            ? "neutral"
                            : event.externalRef.syncState === "MISSING"
                              ? "warning"
                              : "negative"
                        }
                      >
                        {syncStateLabel(event.externalRef.syncState, locale)}
                      </Badge>
                    ) : null}
                  </>
                );
                const ticketsLabel =
                  event.ticketsCount === 1
                    ? t("orgs.ev.ticketsOne")
                    : t("orgs.ev.ticketsCount", { count: event.ticketsCount });
                return (
                  <li key={event.id}>
                    <Link
                      href={`${base}/${event.id}`}
                      className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors duration-150 hover:bg-fill-1 active:bg-fill-2 sm:gap-5 sm:px-5"
                    >
                      <span className="flex w-9 shrink-0 flex-col items-center leading-none">
                        <span className="text-xs text-ink-3">
                          {weekdayFormat.format(when).replace(".", "")}
                        </span>
                        <span className="font-display mt-1.5 text-[22px] font-semibold tracking-[-0.03em] tabular-nums text-ink">
                          {dayFormat.format(when)}
                        </span>
                      </span>
                      <span
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-field bg-fill-2 sm:h-16 sm:w-16 ${faded ? "opacity-60 saturate-50" : ""}`}
                      >
                        {event.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={event.coverImage}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="line-clamp-2 text-base font-semibold leading-5 tracking-[-0.01em] text-ink sm:line-clamp-1">
                          {event.name}
                        </span>
                        <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-ink-2">
                          <span className="shrink-0 tabular-nums">
                            {dateFormat.format(when)}
                          </span>
                          <span aria-hidden className="text-ink-3">
                            ·
                          </span>
                          <span className="truncate">
                            {event.location || t("orgs.venue.pending")}
                          </span>
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1.5 empty:hidden md:hidden">
                          <span className="contents sm:hidden">
                            <StatusBadge status={event.status} />
                            <Badge>
                              <TicketIcon aria-hidden className="h-3.5 w-3.5" />
                              <span aria-hidden>{event.ticketsCount}</span>
                              <span className="sr-only">{ticketsLabel}</span>
                            </Badge>
                          </span>
                          {extras}
                        </span>
                      </span>
                      <span className="hidden items-center justify-end gap-2 md:flex">
                        {extras}
                      </span>
                      <span
                        title={ticketsLabel}
                        className="hidden w-12 items-center justify-end gap-1.5 text-[13px] tabular-nums text-ink-2 sm:flex"
                      >
                        <TicketIcon
                          aria-hidden
                          className="h-4 w-4 text-ink-3"
                        />
                        {event.ticketsCount}
                      </span>
                      <span className="hidden w-[104px] justify-end sm:flex">
                        <StatusBadge status={event.status} />
                      </span>
                      <ChevronRightIcon
                        aria-hidden
                        className="hidden h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 sm:block"
                      />
                    </Link>
                  </li>
                );
              })}
            </Group>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-3">
            <span>{t("orgs.ev.range", { from, to, total: data.total })}</span>
            {pages > 1 ? (
              <span className="flex gap-2">
                <button
                  type="button"
                  className={pillButton}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  {t("orgs.ev.prev")}
                </button>
                <button
                  type="button"
                  className={pillButton}
                  disabled={page >= pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {t("orgs.ev.next")}
                </button>
              </span>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
