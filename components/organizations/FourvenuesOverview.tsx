"use client";

import Link from "next/link";
import {
  CalendarDateIcon,
  LinkIcon,
  TicketIcon,
  UsersGroupIcon,
} from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { Group } from "@/components/organizations/promoters-ui";
import { externalPrice, externalWhen } from "@/lib/external-events";
import {
  activityKey,
  channelEmptyKey,
  channelOperations,
  syncPhaseKey,
  syncState,
  type FourvenuesHome,
} from "@/lib/fourvenues-home";
import { intlLocale, type Locale } from "@/lib/i18n";

const card =
  "rounded-[28px] bg-raised shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]";

/** Próximo evento importado, con la fecha y la hora del local y su precio si lo tiene. */
export function channelEventDetail(
  event: FourvenuesHome["catalog"]["nextEvents"][number],
  locale: Locale,
) {
  const ref = event.externalRef;
  const when = ref
    ? externalWhen(event.date, event.endDate, ref, locale)
    : null;
  const price = ref
    ? externalPrice({ ...ref, hasAvailableRates: null }, locale)
    : null;
  return [when?.dateLabel, when?.start, price ?? event.location]
    .filter(Boolean)
    .join(" · ");
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3.5">
      <span className="text-[15px] text-white/90">{label}</span>
      <span className="text-right text-sm tabular-nums text-white/55">
        {value}
      </span>
    </li>
  );
}

/** Estado de la conexión y del catálogo importado. */
export function FourvenuesStatus({
  home,
  slug,
  canManage,
}: {
  home: FourvenuesHome;
  slug: string;
  canManage: boolean;
}) {
  const { t, locale } = useI18n();
  const { link, catalog } = home;
  if (!link) return null;
  const active = link.status === "ACTIVE";
  const sync = syncState(link.lastSyncAt, link.lastSyncStatus);
  const phaseKey = syncPhaseKey(link.sync);
  const dateTime = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const syncText = phaseKey
    ? t(phaseKey, {
        date: link.sync?.at ? dateTime.format(new Date(link.sync.at)) : "",
      })
    : t(sync.key, sync.params);
  const head = (
    <>
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          active
            ? "bg-[#30d158]/15 text-[#30d158]"
            : "bg-[#ffd60a]/15 text-[#ffd60a]"
        }`}
      >
        <LinkIcon aria-hidden className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium text-white">
          {t(`orgs.fv.status.${link.status}` as never)}
        </span>
        <span className="block text-[13px] text-white/50">{syncText}</span>
      </span>
    </>
  );
  return (
    <Group title="Fourvenues">
      <li>
        {canManage ? (
          <Link
            href={`/${slug}/settings?section=integrations`}
            className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-white/[0.05] active:bg-white/[0.08]"
          >
            {head}
          </Link>
        ) : (
          <span className="flex items-center gap-3.5 px-4 py-3.5">{head}</span>
        )}
      </li>
      <Row label={t("orgs.fvHome.host")} value={link.host.name} />
      <Row
        label={t("orgs.fvHome.withRates")}
        value={String(catalog.withOnSaleRates)}
      />
      {catalog.needsConfirmation > 0 ? (
        <Row
          label={t("orgs.fvHome.needsConfirmation")}
          value={String(catalog.needsConfirmation)}
        />
      ) : null}
      {catalog.unavailable > 0 ? (
        <Row
          label={t("orgs.fvHome.unavailable")}
          value={String(catalog.unavailable)}
        />
      ) : null}
    </Group>
  );
}

/** Lo hecho desde ParyUp en los eventos del local. Nunca cifras globales de Fourvenues. */
export function FourvenuesOperations({ home }: { home: FourvenuesHome }) {
  const { t, locale } = useI18n();
  const { channel } = home;
  const emptyKey = channelEmptyKey(channel);
  const operations = channelOperations(home.activity).slice(0, 5);
  const day = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "short",
  });
  const number = new Intl.NumberFormat(intlLocale(locale));
  const metrics = channel.totals
    ? [
        ...(channel.enabled.tickets || channel.totals.tickets > 0
          ? [{ key: "tickets", Icon: TicketIcon } as const]
          : []),
        { key: "lists", Icon: UsersGroupIcon } as const,
        { key: "bookings", Icon: CalendarDateIcon } as const,
      ]
    : [];

  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-4 text-[13px] font-medium uppercase tracking-[0.04em] text-white/40">
        {t("orgs.fvHome.channelTitle")}
      </h2>
      <div className={`overflow-hidden ${card}`}>
        {emptyKey ? (
          <div className="flex items-center gap-4 p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/70">
              <TicketIcon aria-hidden className="h-6 w-6" />
            </span>
            <p className="max-w-xl text-sm leading-6 text-white/55">
              {t(emptyKey)}
            </p>
          </div>
        ) : (
          <>
            {channel.totals ? (
              <div className="flex gap-8 p-5">
                {metrics.map(({ key, Icon }) => (
                  <div key={key} className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px] text-white/50">
                      <Icon aria-hidden className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        {t(`orgs.fvHome.${key}`)}
                      </span>
                    </span>
                    <span className="font-display mt-2 block text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-white">
                      {number.format(channel.totals![key])}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
            {channel.bookingBreakdown && channel.totals?.bookings ? (
              <p className="px-5 pb-5 text-[13px] text-white/50">
                {t("orgs.fvHome.bookingBreakdown", channel.bookingBreakdown)}
              </p>
            ) : null}
            {operations.length > 0 ? (
              <ul className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                {operations.map((item) => {
                  const a = activityKey(item);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 text-[15px]"
                    >
                      <span className="min-w-0 truncate text-white/80">
                        {t(a.key, a.params)}
                      </span>
                      <time
                        dateTime={item.at}
                        className="shrink-0 text-[13px] text-white/45"
                      >
                        {day.format(new Date(item.at))}
                      </time>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
