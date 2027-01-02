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
import {
  BackLink,
  pillButton,
  quietButton,
  Notice,
  EmptyState,
} from "@/components/organizations/ui";
import { DISCOVERY_TZ } from "@/lib/discovery";
import type { EventStatus } from "@/lib/events-admin";
import { intlLocale } from "@/lib/i18n";
import { orgFetch } from "@/lib/org-api";
import { ORG_PERMISSIONS } from "@/lib/organizations";
import { PenIcon } from "@/components/icons/solar";
import { EventDetailSkeleton } from "@/components/organizations/skeletons";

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
        <BackLink href={base}>{t("orgs.ed.back")}</BackLink>
        <p className="text-ink-2">{t("orgs.ev.err.notFound")}</p>
      </div>
    );
  }
  if (!event) {
    return <EventDetailSkeleton />;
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
      <BackLink href={base}>{t("orgs.ed.back")}</BackLink>

      <header className="flex flex-wrap items-center gap-x-6 gap-y-5">
        <span className="h-28 w-[90px] shrink-0 overflow-hidden rounded-inset bg-fill-2 shadow-card">
          {event.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.coverImage}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : null}
        </span>
        <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-2">
          <StatusBadge status={event.status} />
          <h1 className="font-display line-clamp-2 text-[28px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[34px]">
            {event.name}
          </h1>
          <p className="text-[15px] leading-6 text-ink-2">
            {[
              event.date ? dateFormat.format(new Date(event.date)) : null,
              event.location || t("orgs.venue.pending"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canDeclareChange ? (
            <button
              type="button"
              className={quietButton}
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
      </header>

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
        <EmptyState Icon={PenIcon} title={t("orgs.ev.draftStats")} />
      ) : null}
      {fourvenues && published ? (
        <FourvenuesEventStats eventId={eventId} />
      ) : null}
      {!fourvenues &&
      published &&
      !showAccess &&
      !showSales &&
      !showAttendees ? (
        <p className="text-ink-2">{t("orgs.ev.noStatsAccess")}</p>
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
