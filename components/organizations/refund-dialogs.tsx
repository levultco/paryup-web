"use client";

import { useEffect, useState } from "react";
import { CheckIcon } from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { Dialog, SwitchRow } from "@/components/organizations/promoters-ui";
import { Select } from "@/components/organizations/select";
import { ListSkeleton } from "@/components/organizations/skeletons";
import {
  dangerButton,
  Notice,
  pillButton,
  primaryButton,
} from "@/components/organizations/ui";
import { intlLocale } from "@/lib/i18n";
import { orgFetch } from "@/lib/org-api";
import {
  type CancellationPreview,
  type OrderRefundOptions,
  canRefundTicket,
  type RefundCall,
  type RefundReason,
  refundErrorKey,
  selectedRefundAmount,
} from "@/lib/refunds";
import { formatMoney } from "@/lib/sales";

const field =
  "w-full rounded-2xl bg-white/[0.07] px-4 py-3 text-[15px] text-white outline-none ring-1 ring-white/10 transition-shadow placeholder:text-white/35 focus:ring-white/40";

export function NoteField({
  label,
  value,
  onChange,
  placeholder,
  maxLength = 500,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm text-white/70">
      {label}
      <textarea
        className={`${field} min-h-24 resize-y`}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="text-white/50">{label}</dt>
      <dd className="tabular-nums text-white">{value}</dd>
    </div>
  );
}

export function OrderRefundDialog({
  call,
  orderId,
  onClose,
  onDone,
}: {
  call: RefundCall;
  orderId: string | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  return (
    <Dialog
      open={orderId !== null}
      onClose={onClose}
      title={t("orgs.rf.order.title")}
    >
      {orderId ? (
        <OrderRefundForm
          key={orderId}
          call={call}
          orderId={orderId}
          onClose={onClose}
          onDone={onDone}
        />
      ) : null}
    </Dialog>
  );
}

function OrderRefundForm({
  call,
  orderId,
  onClose,
  onDone,
}: {
  call: RefundCall;
  orderId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t, locale } = useI18n();
  const loc = intlLocale(locale);
  const [options, setOptions] = useState<OrderRefundOptions | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [reason, setReason] = useState<RefundReason | "">("");
  const [includeFee, setIncludeFee] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    call<OrderRefundOptions>(`/orders/${orderId}`).then(
      (res) => {
        if (!active) return;
        if (!res.ok || !res.data) return setError(t(refundErrorKey(res)));
        setOptions(res.data);
        const available = res.data.tickets.filter((x) => x.refundable);
        if (available.length === 1) setSelected([available[0].id]);
      },
    );
    return () => {
      active = false;
    };
  }, [call, orderId, t]);

  if (!options)
    return error ? (
      <Notice tone="error">{error}</Notice>
    ) : (
      <ListSkeleton rows={2} avatar={false} />
    );

  const withFee = reason !== "PERSONAL" || includeFee;
  const amount = selectedRefundAmount(options, selected, withFee);
  const money = (cents: number) => formatMoney(cents, options.currency, loc);
  const available = options.tickets.some((x) => x.refundable);

  const pickReason = (next: RefundReason) => {
    setReason(next);
    setSelected((prev) =>
      prev.filter((id) =>
        options.tickets.some(
          (ticket) => ticket.id === id && canRefundTicket(options, ticket, next),
        ),
      ),
    );
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await call(`/orders/${orderId}`, {
      method: "POST",
      body: {
        ticketIds: selected,
        reason,
        includeFee: withFee,
        ...(note.trim() ? { note: note.trim() } : {}),
      },
    });
    setBusy(false);
    if (!res.ok) return setError(t(refundErrorKey(res)));
    onDone();
  };

  return (
    <div className="flex flex-col gap-5">
      {!available ? (
        <p className="text-sm text-white/55">{t("orgs.rf.order.none")}</p>
      ) : (
        <>
          <ul className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl bg-white/[0.04]">
            {options.tickets.map((ticket) => {
              const checked = selected.includes(ticket.id);
              return (
                <li key={ticket.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    disabled={!canRefundTicket(options, ticket, reason)}
                    onClick={() =>
                      setSelected((prev) =>
                        checked
                          ? prev.filter((id) => id !== ticket.id)
                          : [...prev, ticket.id],
                      )
                    }
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span
                      aria-hidden
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${checked ? "bg-[#f4efe6] text-[#1b1916]" : "ring-1 ring-white/30"}`}
                    >
                      {checked ? <CheckIcon className="h-3 w-3" /> : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-white">
                      {ticket.name}
                      {ticket.status !== "ACTIVE" || !ticket.refundable ? (
                        <span className="text-white/45">
                          {" · "}
                          {t(
                            ticket.refundable || ticket.status !== "ACTIVE"
                              ? `orgs.rf.ticket.${ticket.status}`
                              : "orgs.rf.ticket.open",
                          )}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-sm tabular-nums text-white/70">
                      {money(ticket.ticketAmount)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Select
            value={reason}
            onChange={pickReason}
            label={t("orgs.rf.reason")}
            placeholder={t("orgs.rf.reasonPick")}
            options={options.reasons.map((value) => ({
              value,
              label: t(`orgs.rf.r.${value}`),
            }))}
          />
          {reason === "PERSONAL" ? (
            <SwitchRow
              label={t("orgs.rf.includeFee")}
              hint={t("orgs.rf.includeFeeHint")}
              checked={includeFee}
              onChange={setIncludeFee}
            />
          ) : null}
          <NoteField
            label={t("orgs.rf.noteOptional")}
            value={note}
            onChange={setNote}
          />
          <p className="text-sm text-white/50">{t("orgs.rf.order.warning")}</p>
        </>
      )}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={pillButton} onClick={onClose}>
          {t("orgs.ed.keep")}
        </button>
        {available ? (
          <button
            type="button"
            className={primaryButton}
            disabled={busy || !reason || amount <= 0}
            aria-busy={busy}
            onClick={submit}
          >
            {busy
              ? t("orgs.rf.sending")
              : amount > 0
                ? t("orgs.rf.refundAmount", { amount: money(amount) })
                : t("orgs.rf.refund")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function CancelEventDialog({
  slug,
  eventId,
  open,
  onClose,
  onDone,
}: {
  slug: string;
  eventId: string;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onClose={onClose} title={t("orgs.ed.cancelEvent")}>
      {open ? (
        <CancelEventForm
          slug={slug}
          eventId={eventId}
          onClose={onClose}
          onDone={onDone}
        />
      ) : null}
    </Dialog>
  );
}

function CancelEventForm({
  slug,
  eventId,
  onClose,
  onDone,
}: {
  slug: string;
  eventId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t, locale } = useI18n();
  const loc = intlLocale(locale);
  const [preview, setPreview] = useState<CancellationPreview | null>(null);
  const [version, setVersion] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    orgFetch<CancellationPreview>(
      slug,
      `refunds/events/${eventId}/preview`,
    ).then((res) => {
      if (!active) return;
      if (!res.ok || !res.data) return setError(t(refundErrorKey(res)));
      setPreview(res.data);
    });
    return () => {
      active = false;
    };
  }, [slug, eventId, version, t]);

  if (!preview)
    return error ? (
      <Notice tone="error">{error}</Notice>
    ) : (
      <ListSkeleton rows={2} avatar={false} />
    );

  const money = (cents: number) => formatMoney(cents, preview.currency, loc);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await orgFetch(slug, `refunds/events/${eventId}/cancel`, {
      method: "POST",
      body: { expectedAmount: preview.amount },
    });
    setBusy(false);
    if (res.ok) return onDone();
    setError(t(refundErrorKey(res)));
    setAccepted(false);
    if ((res.data as { code?: string } | null)?.code === "REFUND_TOTAL_CHANGED")
      setVersion((v) => v + 1);
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-white/60">
        {t(
          preview.amount > 0
            ? "orgs.rf.cancel.intro"
            : "orgs.rf.cancel.introFree",
        )}
      </p>
      <dl className="flex flex-col gap-2.5 rounded-2xl bg-white/[0.04] p-4">
        {preview.amount > 0 ? (
          <>
            <Row
              label={t("orgs.rf.cancel.buyers")}
              value={String(preview.buyers)}
            />
            <Row
              label={t("orgs.rf.cancel.tickets")}
              value={money(preview.ticketAmount)}
            />
            <Row
              label={t("orgs.rf.cancel.fee")}
              value={money(preview.feeAmount)}
            />
            <Row
              label={t("orgs.rf.cancel.total")}
              value={money(preview.amount)}
            />
          </>
        ) : null}
        <Row
          label={t("orgs.rf.cancel.voided")}
          value={String(
            preview.activeTickets + preview.listEntries + preview.requests,
          )}
        />
      </dl>
      {preview.amount > 0 ? (
        <p className="text-sm text-white/50">
          {t("orgs.rf.cancel.balance", {
            amount: money(preview.ticketAmount),
          })}
        </p>
      ) : null}
      <SwitchRow
        label={t("orgs.rf.cancel.accept")}
        checked={accepted}
        onChange={setAccepted}
      />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={pillButton} onClick={onClose}>
          {t("orgs.ed.keep")}
        </button>
        <button
          type="button"
          className={dangerButton}
          disabled={busy || !accepted}
          aria-busy={busy}
          onClick={submit}
        >
          {busy
            ? t("orgs.rf.sending")
            : preview.amount > 0
              ? t("orgs.rf.cancel.confirm", { amount: money(preview.amount) })
              : t("orgs.ed.cancelEvent")}
        </button>
      </div>
    </div>
  );
}

export function EventChangeDialog({
  slug,
  eventId,
  open,
  onClose,
  onDone,
}: {
  slug: string;
  eventId: string;
  open: boolean;
  onClose: () => void;
  onDone: (notified: number) => void;
}) {
  const { t } = useI18n();
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await orgFetch<{ notified: number }>(
      slug,
      `refunds/events/${eventId}/change`,
      { method: "POST", body: { description: description.trim() } },
    );
    setBusy(false);
    if (!res.ok || !res.data) return setError(t(refundErrorKey(res)));
    setDescription("");
    onDone(res.data.notified);
  };

  return (
    <Dialog open={open} onClose={onClose} title={t("orgs.rf.change.title")}>
      <div className="flex flex-col gap-5">
        <p className="text-sm text-white/60">{t("orgs.rf.change.intro")}</p>
        <NoteField
          label={t("orgs.rf.change.label")}
          placeholder={t("orgs.rf.change.placeholder")}
          value={description}
          onChange={setDescription}
          maxLength={200}
        />
        {error ? <Notice tone="error">{error}</Notice> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={pillButton} onClick={onClose}>
            {t("orgs.ed.keep")}
          </button>
          <button
            type="button"
            className={primaryButton}
            disabled={busy || description.trim().length < 5}
            aria-busy={busy}
            onClick={submit}
          >
            {t(busy ? "orgs.rf.sending" : "orgs.rf.change.send")}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
