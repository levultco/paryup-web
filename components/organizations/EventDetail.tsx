"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { EventAccess } from "@/components/organizations/EventAccess";
import { EventAttendees } from "@/components/organizations/EventAttendees";
import { FourvenuesEventStats } from "@/components/organizations/FourvenuesEventStats";
import { EventSales } from "@/components/organizations/EventSales";
import { SalesChart } from "@/components/organizations/SalesChart";
import { EventChangeDialog } from "@/components/organizations/refund-dialogs";
import { StatusBadge } from "@/components/organizations/EventsList";
import { useOrg } from "@/components/organizations/OrgShell";
import { Notice, pillButton } from "@/components/organizations/ui";
import { DISCOVERY_TZ } from "@/lib/discovery";
import type { EventStatus } from "@/lib/events-admin";
import { intlLocale } from "@/lib/i18n";
import { orgFetch } from "@/lib/org-api";
import { ORG_PERMISSIONS } from "@/lib/organizations";
import { EventCardsSkeleton } from "@/components/organizations/skeletons";
import { ArrowLeftIcon } from "@/components/icons/solar";

type EventSummary = {
  name?: string;
  coverImage?: string | null;
  date?: string;
  location?: string | null;
  status: EventStatus;
  source?: "NATIVE" | "FOURVENUES";
};

/** Vista principal de un evento: estadísticas. La edición vive en /settings. */
export function EventDetail({ eventId }: { eventId: string }) {
  const { t, locale } = useI18n();
  const { slug, can } = useOrg();
  const base = `/${slug}/events`;
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const [notified, setNotified] = useState<number | null>(null);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    orgFetch<EventSummary | { event: EventSummary }>(
      slug,
      `events/${eventId}`,
    ).then((res) => {
      if (!active) return;
      if (!res.ok || !res.data) return setFailed(true);
      const data = res.data as { event?: EventSummary };
      setEvent((data.event ?? res.data) as EventSummary);
    });
    return () => {
      active = false;
    };
  }, [slug, eventId]);

  const dateFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: DISCOVERY_TZ,
  });

  if (failed) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Link
          href={base}
          className="inline-flex items-center gap-1 text-sm text-white/55 hover:text-white"
        >
          <ArrowLeftIcon aria-hidden className="h-4 w-4" />
          {t("orgs.ed.back")}
        </Link>
        <p className="text-white/55">{t("orgs.ev.err.notFound")}</p>
      </div>
    );
  }
  if (!event) {
    return <EventCardsSkeleton rows={1} />;
  }

  const published = event.status !== "DRAFT";
  const showAccess = published && can(ORG_PERMISSIONS.accessRequestsManage);
  const showSales = published && can(ORG_PERMISSIONS.statsView);
  const showAttendees = published && can(ORG_PERMISSIONS.accessControlView);
  const fourvenues = event.source === "FOURVENUES";
  const canDeclareChange =
    !fourvenues &&
    event.status === "PUBLISHED" &&
    !!event.date &&
    new Date(event.date).getTime() > now &&
    can(ORG_PERMISSIONS.eventsEdit) &&
    can(ORG_PERMISSIONS.refundsManage);

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={base}
        className="inline-flex w-fit items-center gap-1 text-sm text-white/55 transition-colors hover:text-white"
      >
        <ArrowLeftIcon aria-hidden className="h-4 w-4" />
        {t("orgs.ed.back")}
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <span className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-white/10">
          {event.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.coverImage}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : null}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="font-display truncate text-4xl font-semibold text-white">
            {event.name}
          </h1>
          <p className="truncate text-sm text-white/45">
            {[
              event.date ? dateFormat.format(new Date(event.date)) : null,
              event.location || t("orgs.venue.pending"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <StatusBadge status={event.status} />
        {canDeclareChange ? (
          <button
            type="button"
            className={pillButton}
            onClick={() => setChangeOpen(true)}
          >
            {t("orgs.rf.change.button")}
          </button>
        ) : null}
        {!fourvenues ? (
          <Link href={`${base}/${eventId}/settings`} className={pillButton}>
            {t("orgs.ev.viewSettings")}
          </Link>
        ) : null}
      </div>

      {notified !== null ? (
        <Notice tone="success">
          {t("orgs.rf.change.done", { count: notified })}
        </Notice>
      ) : null}
      {canDeclareChange ? (
        <EventChangeDialog
          slug={slug}
          eventId={eventId}
          open={changeOpen}
          onClose={() => setChangeOpen(false)}
          onDone={(count) => {
            setChangeOpen(false);
            setNotified(count);
          }}
        />
      ) : null}

      {!published ? (
        <p className="rounded-3xl border border-dashed border-white/15 p-8 text-center text-white/55">
          {t("orgs.ev.draftStats")}
        </p>
      ) : null}
      {fourvenues && published ? (
        <FourvenuesEventStats eventId={eventId} />
      ) : null}
      {!fourvenues &&
      published &&
      !showAccess &&
      !showSales &&
      !showAttendees ? (
        <p className="text-white/55">{t("orgs.ev.noStatsAccess")}</p>
      ) : null}

      {!fourvenues && showSales ? <SalesChart eventId={eventId} /> : null}
      {!fourvenues && showSales ? <EventSales eventId={eventId} /> : null}
      {!fourvenues && showAccess ? <EventAccess eventId={eventId} /> : null}
      {!fourvenues && showAttendees ? (
        <EventAttendees eventId={eventId} />
      ) : null}
    </div>
  );
}
