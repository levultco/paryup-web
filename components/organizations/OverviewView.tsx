"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarAddIcon,
  CalendarDateIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  PenIcon,
  SettingsIcon,
  UsersGroupIcon,
} from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import {
  channelEventDetail,
  FourvenuesOperations,
  FourvenuesStatus,
} from "@/components/organizations/FourvenuesOverview";
import { FourvenuesNotice } from "@/components/organizations/FourvenuesNotice";
import { useOrg } from "@/components/organizations/OrgShell";
import { Flash } from "@/components/organizations/flash";
import { Group } from "@/components/organizations/promoters-ui";
import {
  SectionTitle,
  PageHeader,
  primaryButton,
  Badge,
  RolePill,
  Metrics,
  EmptyState,
  LoadError,
} from "@/components/organizations/ui";
import type { ManagedEventsPage } from "@/lib/events-admin";
import type { FourvenuesHome } from "@/lib/fourvenues-home";
import { orgFetch } from "@/lib/org-api";
import { DISCOVERY_TZ } from "@/lib/discovery";
import { intlLocale } from "@/lib/i18n";
import {
  ORG_PERMISSIONS,
  type OrganizationOverview,
} from "@/lib/organizations";
import {
  OverviewSkeleton,
  ListSkeleton,
} from "@/components/organizations/skeletons";

/** Anillo de progreso del perfil. */
function Ring({ done, total }: { done: number; total: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const complete = done === total;
  return (
    <span className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90" aria-hidden>
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          strokeWidth="5"
          className="stroke-hairline"
        />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - done / total)}
          className={`transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none ${complete ? "stroke-positive" : "stroke-accent"}`}
        />
      </svg>
      <span className="absolute text-[13px] font-semibold tabular-nums text-ink">
        {done}/{total}
      </span>
    </span>
  );
}

function NextEvent({
  event,
  href,
}: {
  event: {
    name: string;
    date: string;
    coverImage: string | null;
    detail: string;
  };
  href: string;
}) {
  const { t, locale } = useI18n();
  const [now] = useState(() => Date.now());
  const days = Math.round((new Date(event.date).getTime() - now) / 86_400_000);
  const when = new Intl.RelativeTimeFormat(intlLocale(locale), {
    numeric: "auto",
  }).format(Math.max(0, days), "day");
  return (
    <Link
      href={href}
      className="group flex h-full min-h-[236px] overflow-hidden rounded-card bg-surface shadow-card transition-[background-color] duration-200 hover:bg-elevated"
    >
      <span className="relative w-[34%] max-w-[238px] shrink-0 overflow-hidden bg-fill-2">
        {event.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.coverImage}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-ink-3">
            <CalendarDateIcon aria-hidden className="h-8 w-8" />
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col p-5 sm:p-7">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-ink-2">
          {t("orgs.ov.next")}
          <Badge tone="accent">{when}</Badge>
        </span>
        <span className="font-display mt-4 line-clamp-3 text-[26px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[32px]">
          {event.name}
        </span>
        <span className="mt-2.5 line-clamp-2 text-[15px] leading-6 text-ink-2">
          {event.detail}
        </span>
        <span className="mt-auto flex items-center gap-1.5 pt-6 text-sm font-medium text-ink">
          {t("orgs.ov.openEvent")}
          <ChevronRightIcon
            aria-hidden
            className="h-4 w-4 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </span>
      </span>
    </Link>
  );
}

function QuickLink({
  href,
  Icon,
  label,
  trailing,
}: {
  href: string;
  Icon: typeof UsersGroupIcon;
  label: string;
  trailing?: string;
}) {
  return (
    <li className="min-w-0">
      <Link
        href={href}
        className="group flex h-full items-center gap-3.5 p-4 transition-colors hover:bg-fill-1 active:bg-fill-2 sm:px-5"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-tile bg-fill-2 text-ink-2 transition-colors group-hover:text-ink">
          <Icon aria-hidden className="h-[18px] w-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium leading-5 text-ink">
            {label}
          </span>
          {trailing ? (
            <span className="block text-[13px] leading-5 text-ink-2">
              {trailing}
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}

/** Resumen de la organización. Con Fourvenues añade la conexión y lo hecho desde ParyUp. */
export function OverviewView() {
  const justCreated = useSearchParams().get("created") === "1";
  const { t, locale } = useI18n();
  const { slug, org, role, can, capabilities, fourvenuesLinkStatus } = useOrg();
  const pending = capabilities.channelPending;
  const channel = capabilities.channelHome;
  const [data, setData] = useState<OrganizationOverview | null>(null);
  const [failed, setFailed] = useState(false);
  const [upcoming, setUpcoming] = useState<
    ManagedEventsPage["items"][number] | null
  >();
  // undefined: cargando · null: su rol no puede verlo o no se pudo cargar.
  const [home, setHome] = useState<FourvenuesHome | null>();
  const [homeFailed, setHomeFailed] = useState(false);

  useEffect(() => {
    if (!channel) return;
    let active = true;
    orgFetch<FourvenuesHome>(slug, "fourvenues/home").then((res) => {
      if (!active) return;
      setHome((res.ok && res.data) || null);
      setHomeFailed(!res.ok && res.status !== 403);
    });
    return () => {
      active = false;
    };
  }, [slug, channel]);

  useEffect(() => {
    let active = true;
    orgFetch<OrganizationOverview>(slug, "overview").then((res) => {
      if (!active) return;
      if (res.ok && res.data) setData(res.data);
      else setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (channel) return;
    let active = true;
    orgFetch<ManagedEventsPage>(
      slug,
      "events/manage?limit=1&timeframe=upcoming&status=PUBLISHED",
    ).then((res) => {
      if (active) setUpcoming((res.ok && res.data?.items[0]) || null);
    });
    return () => {
      active = false;
    };
  }, [slug, channel]);

  const base = `/${slug}`;
  const loading =
    !data || (channel ? home === undefined : upcoming === undefined);
  const canEdit = can(ORG_PERMISSIONS.profileEdit);
  const number = new Intl.NumberFormat(intlLocale(locale));
  const day = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: DISCOVERY_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const hasLinks =
    !!org.socialLinks &&
    Object.values(org.socialLinks).some(
      (v) => typeof v === "string" && v.trim(),
    );
  const fields = [
    { key: "logo", done: !!org.logo },
    { key: "banner", done: !!org.banner },
    { key: "bio", done: !!org.bio?.trim() },
    // Una promotora no tiene una dirección propia que enseñar.
    ...(org.type === "PROMOTER"
      ? []
      : [{ key: "address", done: !!org.address?.trim() } as const]),
    { key: "links", done: hasLinks },
  ] as const;
  const missing = fields.filter((f) => !f.done);

  const canCreate = can(ORG_PERMISSIONS.eventsCreate);
  const created = useMemo(
    () =>
      justCreated
        ? { tone: "success" as const, text: t("orgs.panel.created") }
        : null,
    [justCreated, t],
  );
  const doneCount = fields.length - missing.length;
  // Con el catálogo de Fourvenues interesa lo que viene, no la fecha más lejana.
  const events = home
    ? home.catalog.nextEvents.map((e) => ({
        ...e,
        upcoming: true,
        detail: channelEventDetail(e, locale),
      }))
    : (data?.recentEvents ?? []).map((e) => ({
        ...e,
        detail: [day.format(new Date(e.date)), e.location]
          .filter(Boolean)
          .join(" · "),
      }));

  const startFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: DISCOVERY_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
  const next = home
    ? events[0]
    : upcoming
      ? {
          ...upcoming,
          detail: [
            startFormat.format(new Date(upcoming.date)),
            upcoming.location,
          ]
            .filter(Boolean)
            .join(" · "),
        }
      : undefined;
  const listed = home ? events.slice(1) : events;

  return (
    <div className="flex flex-col gap-8">
      <Flash message={created} />

      <PageHeader
        title={t("orgs.panel.overviewTitle")}
        subtitle={[
          org.address,
          t("orgs.panel.since", {
            date: new Intl.DateTimeFormat(intlLocale(locale), {
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date(org.createdAt)),
          }),
        ]
          .filter(Boolean)
          .join(" · ")}
        aside={
          <RolePill>
            {t("orgs.panel.yourRole")}: {t(`orgs.role.${role}`)}
          </RolePill>
        }
      />

      {pending ? (
        <FourvenuesNotice kind="pending" />
      ) : canCreate &&
        fourvenuesLinkStatus === "REJECTED" &&
        data &&
        data.upcomingEvents + data.pastEvents === 0 &&
        data.recentEvents.length === 0 ? (
        // Solo hasta que crea su primer evento: después ya no aporta nada.
        <FourvenuesNotice kind="rejected" />
      ) : null}

      {failed ? (
        <LoadError>{t("orgs.ov.error")}</LoadError>
      ) : (
        <section
          className={`grid gap-4 ${next || loading ? "xl:grid-cols-[minmax(0,1fr)_21rem]" : ""}`}
          aria-busy={loading}
        >
          {loading ? (
            <OverviewSkeleton />
          ) : (
            <>
              {next ? (
                <NextEvent event={next} href={`${base}/events/${next.id}`} />
              ) : null}
              <Metrics
                stacked={!!next}
                items={[
                  {
                    label: t("orgs.panel.upcoming"),
                    value: number.format(data.upcomingEvents),
                    href: `${base}/events`,
                  },
                  {
                    label: t("orgs.panel.past"),
                    value: number.format(data.pastEvents),
                    href: `${base}/events`,
                  },
                  {
                    label: t(
                      data.followersCount === 1
                        ? "orgs.panel.followerOne"
                        : "orgs.panel.followers",
                    ),
                    value: number.format(data.followersCount),
                  },
                ]}
              />
            </>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-4">
        <div className="flex min-w-0 flex-col gap-8">
          {failed ? null : loading ? (
            <ListSkeleton rows={3} avatar={false} />
          ) : listed.length > 0 ? (
            <Group
              title={t(home ? "orgs.panel.upcoming" : "orgs.ov.recent")}
              aside={
                <Link
                  href={`${base}/events`}
                  className="text-[13px] font-medium text-accent-ink hover:underline"
                >
                  {t("orgs.ov.allEvents")}
                </Link>
              }
            >
              {listed.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`${base}/events/${e.id}`}
                    className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-fill-1 active:bg-fill-2 sm:px-5"
                  >
                    <span
                      className={`h-12 w-12 shrink-0 overflow-hidden rounded-field bg-fill-2 ${e.upcoming ? "" : "opacity-60 saturate-50"}`}
                    >
                      {e.coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={e.coverImage}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-medium text-ink">
                        {e.name}
                      </span>
                      <span className="line-clamp-2 text-[13px] leading-5 text-ink-2 sm:line-clamp-1">
                        {e.detail}
                      </span>
                    </span>
                    {home ? null : (
                      <Badge
                        tone={e.upcoming ? "positive" : "neutral"}
                        dot={e.upcoming}
                      >
                        {e.upcoming
                          ? t("orgs.panel.badgeUpcoming")
                          : t("orgs.panel.badgePast")}
                      </Badge>
                    )}
                    <ChevronRightIcon
                      aria-hidden
                      className="hidden h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 sm:block"
                    />
                  </Link>
                </li>
              ))}
            </Group>
          ) : next ? null : (
            <EmptyState
              Icon={CalendarAddIcon}
              title={t("orgs.panel.emptyEventsTitle")}
              text={t(
                pending
                  ? "orgs.fv.notice.noEvents"
                  : !channel
                    ? "orgs.panel.emptyEventsText"
                    : !home || home.link?.status === "ACTIVE"
                      ? "orgs.fvHome.noEvents"
                      : "orgs.fvHome.noEventsInactive",
              )}
              action={
                canCreate ? (
                  <Link href={`${base}/events/new`} className={primaryButton}>
                    {t("orgs.ev.create")}
                  </Link>
                ) : undefined
              }
            />
          )}
          {home ? <FourvenuesOperations home={home} /> : null}
          <section>
            <SectionTitle>{t("orgs.ov.quick")}</SectionTitle>
            <ul className="grid divide-y divide-hairline overflow-hidden rounded-card bg-surface shadow-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <QuickLink
                href={`${base}/team`}
                Icon={UsersGroupIcon}
                label={t("orgs.ov.team")}
                trailing={
                  !data
                    ? "…"
                    : data.membersCount === 1
                      ? t("orgs.ov.membersOne")
                      : t("orgs.ov.membersMany", { count: data.membersCount })
                }
              />
              <QuickLink
                href={`${base}/profile`}
                Icon={PenIcon}
                label={t("orgs.ov.editProfile")}
              />
              <QuickLink
                href={`${base}/settings`}
                Icon={SettingsIcon}
                label={t("orgs.ov.settings")}
              />
            </ul>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          {home ? (
            <FourvenuesStatus
              home={home}
              slug={slug}
              canManage={can(ORG_PERMISSIONS.fourvenuesLinkManage)}
            />
          ) : homeFailed ? (
            <p className="rounded-card bg-surface p-5 text-sm text-ink-2 shadow-card">
              {t("orgs.fvHome.loadError")}
            </p>
          ) : null}
          <section className="rounded-card bg-surface p-5 shadow-card">
            <div className="flex items-center gap-4">
              <Ring done={doneCount} total={fields.length} />
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-ink">
                  {t("orgs.ov.profileStatus")}
                </h2>
                {missing.length === 0 || !canEdit ? (
                  <p className="mt-0.5 text-[13px] leading-5 text-ink-2">
                    {t(
                      missing.length === 0
                        ? "orgs.ov.complete"
                        : "orgs.ov.readOnlyHint",
                    )}
                  </p>
                ) : null}
              </div>
            </div>
            <ul className="mt-4 flex flex-col">
              {fields.map((f) => (
                <li
                  key={f.key}
                  className="flex items-center gap-3 py-2 text-sm"
                >
                  {f.done ? (
                    <CheckCircleIcon
                      aria-hidden
                      className="h-5 w-5 shrink-0 text-positive"
                    />
                  ) : (
                    <span className="m-px h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] border-dashed border-ink-3" />
                  )}
                  <span className={f.done ? "text-ink" : "text-ink-2"}>
                    {t(`orgs.field.${f.key}`)}
                  </span>
                  {!f.done && canEdit ? (
                    <Link
                      href={`${base}/profile#${f.key}`}
                      className="ml-auto inline-flex h-8 items-center rounded-full bg-fill-2 px-3.5 text-[13px] font-medium text-ink transition-[background-color,transform] duration-100 hover:bg-fill-3 active:scale-95"
                    >
                      {t("orgs.ov.fix")}
                    </Link>
                  ) : f.done ? null : (
                    <span className="ml-auto text-xs text-ink-3">
                      {t("orgs.ov.missing")}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
