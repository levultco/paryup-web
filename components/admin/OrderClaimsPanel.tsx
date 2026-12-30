"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { Avatar } from "@/components/organizations/promoters-ui";
import { OrderRefundDialog } from "@/components/organizations/refund-dialogs";
import { Select } from "@/components/organizations/select";
import { ListSkeleton } from "@/components/organizations/skeletons";
import {
  Notice,
  pillButton,
  primaryButton,
} from "@/components/organizations/ui";
import { DISCOVERY_TZ } from "@/lib/discovery";
import { intlLocale } from "@/lib/i18n";
import type { OrderClaim, OrderClaimsPage, RefundCall } from "@/lib/refunds";
import { formatMoney } from "@/lib/sales";

export function OrderClaimsPanel({ call }: { call: RefundCall }) {
  const { locale } = useI18n();
  const loc = intlLocale(locale);
  const [filter, setFilter] = useState<"open" | "resolved">("open");
  const [items, setItems] = useState<OrderClaim[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refundOrder, setRefundOrder] = useState<string | null>(null);

  const date = new Intl.DateTimeFormat(loc, {
    timeZone: DISCOVERY_TZ,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  const load = useCallback(
    async (after?: string | null) => {
      const params = new URLSearchParams();
      if (filter === "resolved") params.set("resolved", "true");
      if (after) params.set("cursor", after);
      const res = await call<OrderClaimsPage>(
        `/claims${params.size ? `?${params}` : ""}`,
      );
      if (!res.ok || !res.data) {
        setItems((prev) => prev ?? []);
        return setError("No se pudieron cargar las reclamaciones.");
      }
      setError(null);
      setItems((prev) =>
        after && prev ? [...prev, ...res.data!.items] : res.data!.items,
      );
      setCursor(res.data.nextCursor);
    },
    [call, filter],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const mark = async (claim: OrderClaim) => {
    const res = await call(`/claims/${claim.id}/status`, {
      method: "POST",
      body: { status: claim.status === "RESOLVED" ? "OPEN" : "RESOLVED" },
    });
    if (!res.ok) return setError("No se pudo guardar. Inténtalo de nuevo.");
    await load();
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold text-white">
          Reclamaciones de pedidos
        </h2>
        <Select
          size="sm"
          value={filter}
          onChange={(value) => {
            setItems(null);
            setFilter(value);
          }}
          label="Estado de la reclamación"
          options={[
            { value: "open", label: "Por resolver" },
            { value: "resolved", label: "Resueltas" },
          ]}
        />
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {items === null ? (
        <ListSkeleton rows={2} />
      ) : items.length === 0 ? (
        error ? null : (
          <p className="rounded-[28px] bg-raised p-8 text-center text-sm text-white/50">
            No hay reclamaciones aquí.
          </p>
        )
      ) : (
        <ul className="divide-y divide-white/[0.07] overflow-hidden rounded-[28px] bg-raised shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
          {items.map((claim) => (
            <li key={claim.id} className="flex flex-col gap-3 p-5">
              <div className="flex flex-wrap items-start gap-3">
                <Avatar id={claim.user.id} image={claim.user.image} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="truncate text-[15px] font-medium text-white">
                    {claim.user.name ?? "—"}
                  </p>
                  <p className="truncate text-sm text-white/50">
                    {claim.order.organization.name} · {claim.order.event.name}
                  </p>
                  <p className="text-xs text-white/40">
                    {date.format(new Date(claim.createdAt))} ·{" "}
                    <a
                      className="underline underline-offset-2 hover:text-white"
                      href={`mailto:${claim.user.email}`}
                    >
                      {claim.user.email}
                    </a>
                  </p>
                </div>
                <span className="tabular-nums text-white">
                  {formatMoney(
                    claim.order.totalAmount,
                    claim.order.currency,
                    loc,
                  )}
                </span>
              </div>
              <p className="whitespace-pre-line break-words rounded-2xl bg-white/[0.04] px-4 py-3 text-sm text-white/75">
                {claim.message}
              </p>
              <div className="flex flex-wrap gap-2">
                {claim.order.status === "PAID" &&
                claim.order.totalAmount > 0 ? (
                  <button
                    type="button"
                    className={primaryButton}
                    onClick={() => setRefundOrder(claim.order.id)}
                  >
                    Reembolsar
                  </button>
                ) : null}
                <button
                  type="button"
                  className={pillButton}
                  onClick={() => void mark(claim)}
                >
                  {claim.status === "RESOLVED"
                    ? "Volver a abrir"
                    : "Marcar como resuelta"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {cursor ? (
        <button
          type="button"
          className={`${pillButton} self-start`}
          onClick={() => void load(cursor)}
        >
          Cargar más
        </button>
      ) : null}
      <OrderRefundDialog
        call={call}
        orderId={refundOrder}
        onClose={() => setRefundOrder(null)}
        onDone={() => {
          setRefundOrder(null);
          void load();
        }}
      />
    </section>
  );
}
