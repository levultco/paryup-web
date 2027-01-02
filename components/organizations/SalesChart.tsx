"use client";

import { useEffect, useId, useState } from "react";
import type { PointerEvent } from "react";
import { playSound } from "@/lib/sounds";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import { Segmented } from "@/components/organizations/promoters-ui";
import { Card } from "@/components/organizations/ui";
import { DISCOVERY_TZ } from "@/lib/discovery";
import { intlLocale } from "@/lib/i18n";
import { orgFetch } from "@/lib/org-api";
import {
  buildEmptySalesSeries,
  buildSalesSeries,
  formatMoney,
  type SalesDay,
} from "@/lib/sales";
import { ChartSkeleton } from "@/components/organizations/skeletons";

type Metric = "tickets" | "amount";
type Range = "7" | "30" | "all";

const W = 640;
const H = 220;
const ACCENT = "var(--bs-accent)";

/** Curva suave entre puntos (misma técnica de bezier que el componente de referencia). */
function smooth(pts: ReadonlyArray<readonly [number, number]>) {
  return pts
    .map(([x, y], i) => {
      if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = pts[i - 1];
      const m = (px + x) / 2;
      return `C ${m.toFixed(1)} ${py.toFixed(1)}, ${m.toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

/** Evolución de las ventas: acumulado diario de entradas o ingresos. */
export function SalesChart({ eventId }: { eventId: string }) {
  const { t, locale } = useI18n();
  const { slug } = useOrg();
  const uid = useId().replace(/:/g, "");
  const [days, setDays] = useState<SalesDay[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [metric, setMetric] = useState<Metric>("tickets");
  const [range, setRange] = useState<Range>("30");
  const [hover, setHover] = useState<number | null>(null);
  const [today] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: DISCOVERY_TZ }).format(
      new Date(),
    ),
  );

  useEffect(() => {
    let active = true;
    orgFetch<{ days: SalesDay[] }>(
      slug,
      `events/${eventId}/sales/timeline`,
    ).then((res) => {
      if (!active) return;
      if (res.ok && res.data) setDays(res.data.days);
      else setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [slug, eventId]);

  const loc = intlLocale(locale);
  const windowDays = range === "all" ? null : Number(range);
  // Sin ventas también se dibuja la gráfica (a cero) con su rango de fechas.
  const series = days
    ? days.length === 0
      ? buildEmptySalesSeries(today, windowDays)
      : buildSalesSeries(days, today, windowDays)
    : [];
  const values = series.map((p) =>
    metric === "tickets" ? p.cumTickets : p.cumAmount,
  );
  const show = (v: number) =>
    metric === "tickets"
      ? new Intl.NumberFormat(loc).format(v)
      : formatMoney(v, "EUR", loc);
  const dayFmt = new Intl.DateTimeFormat(loc, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const label = (date: string) => dayFmt.format(new Date(`${date}T00:00:00Z`));

  let body;
  if (failed) {
    body = <p className="text-ink-2">{t("orgs.sl.loadError")}</p>;
  } else if (!days) {
    body = <ChartSkeleton />;
  } else {
    const hi = Math.max(...values, 1);
    const y = (v: number) => H - 16 - (v / hi) * (H - 40);
    const x = (i: number) =>
      series.length === 1 ? W / 2 : (i / (series.length - 1)) * W;
    const pts = values.map((v, i) => [x(i), y(v)] as const);
    const line = smooth(pts);
    const idx = hover ?? series.length - 1;
    const onMove = (e: PointerEvent<HTMLDivElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const next = Math.max(
        0,
        Math.min(
          series.length - 1,
          Math.round(((e.clientX - r.left) / r.width) * (series.length - 1)),
        ),
      );
      if (next !== hover) playSound("notch", 30);
      setHover(next);
    };
    const left = `${(pts[idx][0] / W) * 100}%`;
    const point = series[idx];
    body = (
      <>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-ink-2">
              {hover !== null ? label(point.date) : t("orgs.sl.chart.total")}
            </p>
            <p className="font-display mt-1 text-[36px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {show(values[idx])}
            </p>
          </div>
          <p className="text-xs text-ink-3">
            {t("orgs.sl.chart.day", {
              value: show(metric === "tickets" ? point.tickets : point.amount),
            })}
          </p>
        </div>
        <div
          className="relative mt-4 h-56 touch-pan-y"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={t("orgs.sl.chart.aria", {
            value: show(values[values.length - 1]),
          })}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden
          >
            <defs>
              <linearGradient id={`${uid}-f`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={ACCENT} stopOpacity={0.22} />
                <stop offset="1" stopColor={ACCENT} stopOpacity={0} />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((f) => (
              <line
                key={f}
                x1={0}
                x2={W}
                y1={H * f}
                y2={H * f}
                vectorEffect="non-scaling-stroke"
                strokeDasharray="1 5"
                stroke="var(--bs-hairline-strong)"
              />
            ))}
            <path
              d={`${line} L ${W} ${H} L 0 ${H} Z`}
              fill={`url(#${uid}-f)`}
            />
            <path
              key={`${metric}-${range}`}
              d={line}
              fill="none"
              stroke={ACCENT}
              strokeWidth={2.5}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              className="sales-draw"
            />
          </svg>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-fill-3"
            style={{ left, opacity: hover !== null ? 1 : 0 }}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface"
            style={{
              left,
              top: `${(pts[idx][1] / H) * 100}%`,
              background: ACCENT,
            }}
          />
        </div>
        <div
          className="mt-2 flex justify-between text-xs text-ink-3"
          aria-hidden
        >
          <span>{label(series[0].date)}</span>
          <span>{label(series[series.length - 1].date)}</span>
        </div>
        {days?.length === 0 ? (
          <p className="mt-3 text-sm text-ink-3">{t("orgs.sl.chart.empty")}</p>
        ) : null}
      </>
    );
  }

  return (
    <Card
      title={t("orgs.sl.chart.title")}
      action={
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <Segmented
            label={t("orgs.sl.chart.metric")}
            value={metric}
            onChange={setMetric}
            options={[
              { value: "tickets", label: t("orgs.sl.chart.tickets") },
              { value: "amount", label: t("orgs.sl.chart.revenue") },
            ]}
          />
          <Segmented
            label={t("orgs.sl.chart.range")}
            value={range}
            onChange={setRange}
            options={[
              { value: "7", label: "7d" },
              { value: "30", label: "30d" },
              { value: "all", label: t("orgs.sl.chart.all") },
            ]}
          />
        </div>
      }
    >
      {body}
    </Card>
  );
}
