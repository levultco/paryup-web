"use client";

import { UndoIcon } from "@/components/icons/solar";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import {
  Avatar,
  Dialog,
  SwitchRow,
} from "@/components/organizations/promoters-ui";
import { NoteField } from "@/components/organizations/refund-dialogs";
import { Select } from "@/components/organizations/select";
import { ListSkeleton } from "@/components/organizations/skeletons";
import {
  pillButton,
  primaryButton,
  dangerButton,
  Notice,
  EmptyState,
  LoadError,
} from "@/components/organizations/ui";
import { DISCOVERY_TZ } from "@/lib/discovery";
import { intlLocale } from "@/lib/i18n";
import {
  type Refund,
  type RefundCall,
  type RefundsPage,
  type RefundStatus,
  REFUND_FILTERS,
  refundErrorKey,
} from "@/lib/refunds";
import { formatMoney } from "@/lib/sales";

const TONE: Partial<Record<RefundStatus, string>> = {
  REQUESTED: "bg-warning-soft text-warning",
  SUCCEEDED: "bg-positive-soft text-positive",
  FAILED: "bg-negative-soft text-negative",
};

type Decision = { refund: Refund; action: "approve" | "reject" };

export function RefundsPanel({
  call,
  canManage,
  admin = false,
}: {
  call: RefundCall;
  canManage: boolean;
  admin?: boolean;
}) {
  const { t, locale } = useI18n();
  const loc = intlLocale(locale);
  const [filter, setFilter] = useState<RefundStatus | "">("REQUESTED");
  const [items, setItems] = useState<Refund[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [retrying, setRetrying] = useState<string | null>(null);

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
      if (filter) params.set("status", filter);
      if (after) params.set("cursor", after);
      const res = await call<RefundsPage>(params.size ? `?${params}` : "");
      if (!res.ok || !res.data) {
        setItems((prev) => prev ?? []);
        return setError(t("orgs.rf.loadError"));
      }
      setError(null);
      setItems((prev) =>
        after && prev ? [...prev, ...res.data!.items] : res.data!.items,
      );
      setCursor(res.data.nextCursor);
    },
    [call, filter, t],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const decide = (refund: Refund, action: Decision["action"]) => {
    setDecision({ refund, action });
    setDialogOpen(true);
  };

  const retry = async (refund: Refund) => {
    setRetrying(refund.id);
    const res = await call(`/${refund.id}/retry`, { method: "POST", body: {} });
    setRetrying(null);
    if (!res.ok) return setError(t(refundErrorKey(res)));
    await load();
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Select
          size="sm"
          value={filter}
          onChange={(value) => {
            setItems(null);
            setFilter(value);
          }}
          label={t("orgs.ev.col.status")}
          options={REFUND_FILTERS.map((value) => ({
            value,
            label: value ? t(`orgs.rf.s.${value}`) : t("orgs.sl.all"),
          }))}
        />
      </div>
      {error && items?.length !== 0 ? (
        <Notice tone="error">{error}</Notice>
      ) : null}
      {items === null ? (
        <ListSkeleton rows={3} />
      ) : items.length === 0 ? (
        error ? (
          <LoadError>{error}</LoadError>
        ) : (
          <EmptyState
            Icon={UndoIcon}
            title={t(
              filter === "REQUESTED" ? "orgs.rf.emptyOpen" : "orgs.rf.empty",
            )}
            text={t("orgs.rf.emptyText")}
          />
        )
      ) : (
        <ul className="divide-y divide-hairline overflow-hidden rounded-card bg-surface shadow-card">
          {items.map((r) => {
            const money = (cents: number) => formatMoney(cents, r.currency, loc);
            const byParyup = !admin && !r.organizerCanDecide;
            const canDecide =
              canManage &&
              !byParyup &&
              (r.status === "REQUESTED" || (admin && r.status === "REJECTED"));
            return (
              <li key={r.id} className="flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <Avatar id={r.buyer.id} image={r.buyer.image} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="truncate text-[15px] font-medium text-ink">
                      {r.buyer.name ?? "—"}
                    </p>
                    <p className="truncate text-sm text-ink-2">
                      {[
                        admin ? r.organization?.name : null,
                        r.event.name,
                        `${r.tickets.length}× ${[...new Set(r.tickets.map((x) => x.name))].join(", ")}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="text-xs text-ink-3">
                      {t(`orgs.rf.r.${r.reason}`)} ·{" "}
                      {date.format(new Date(r.createdAt))}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="text-[15px] font-semibold tabular-nums text-ink">
                      {money(r.amount)}
                    </span>
                    <span
                      className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium ${TONE[r.status] ?? "bg-fill-2 text-ink-2"}`}
                    >
                      {t(`orgs.rf.s.${r.status}`)}
                    </span>
                  </div>
                </div>
                {r.buyerNote ? (
                  <p className="whitespace-pre-line break-words rounded-inset bg-fill-1 px-4 py-3 text-sm text-ink">
                    {r.buyerNote}
                  </p>
                ) : null}
                {r.possibleDuplicate &&
                r.reason === "DUPLICATE_PURCHASE" &&
                r.status === "REQUESTED" ? (
                  <p className="text-sm text-warning">
                    {t("orgs.rf.duplicateHint")}
                  </p>
                ) : null}
                {!r.includesFee && r.status !== "REJECTED" ? (
                  <p className="text-xs text-ink-3">{t("orgs.rf.feeKept")}</p>
                ) : null}
                {r.decidedBy || r.decisionNote ? (
                  <p className="break-words text-xs text-ink-3">
                    {[
                      r.decidedBy && r.decidedAt
                        ? t("orgs.rf.decidedBy", {
                            name: r.decidedBy,
                            date: date.format(new Date(r.decidedAt)),
                          })
                        : null,
                      r.decisionNote,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
                {r.status === "FAILED" ? (
                  <p className="text-sm text-negative">
                    {t("orgs.rf.failed")}
                    {admin && r.failureMessage ? ` ${r.failureMessage}` : ""}
                  </p>
                ) : null}
                {admin && typeof r.stripeCostAmount === "number" ? (
                  <p className="text-xs text-ink-3">
                    {t("orgs.rf.cost", {
                      amount: money(r.stripeCostAmount),
                      who: t(
                        r.costBearer === "ORGANIZER"
                          ? "orgs.rf.cost.ORGANIZER"
                          : "orgs.rf.cost.PARYUP",
                      ),
                    })}
                  </p>
                ) : null}
                {byParyup && r.status === "REQUESTED" ? (
                  <p className="text-sm text-ink-2">
                    {t("orgs.rf.err.paryup")}
                  </p>
                ) : null}
                {canDecide || (canManage && r.status === "FAILED") ? (
                  <div className="flex flex-wrap gap-2">
                    {canDecide ? (
                      <>
                        <button
                          type="button"
                          className={primaryButton}
                          onClick={() => decide(r, "approve")}
                        >
                          {t("orgs.rf.approve")}
                        </button>
                        {r.status === "REQUESTED" ? (
                          <button
                            type="button"
                            className={pillButton}
                            onClick={() => decide(r, "reject")}
                          >
                            {t("orgs.rf.reject")}
                          </button>
                        ) : null}
                      </>
                    ) : (
                      <button
                        type="button"
                        className={pillButton}
                        disabled={retrying === r.id}
                        onClick={() => void retry(r)}
                      >
                        {t("orgs.rf.retry")}
                      </button>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {cursor ? (
        <button
          type="button"
          className={`${pillButton} self-start`}
          onClick={() => void load(cursor)}
        >
          {t("orgs.sl.loadMore")}
        </button>
      ) : null}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={t(
          decision?.action === "reject" ? "orgs.rf.reject" : "orgs.rf.approve",
        )}
      >
        {decision ? (
          <DecisionForm
            key={`${decision.refund.id}-${decision.action}`}
            decision={decision}
            call={call}
            admin={admin}
            onClose={() => setDialogOpen(false)}
            onDone={() => {
              setDialogOpen(false);
              void load();
            }}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

function DecisionForm({
  decision: { refund, action },
  call,
  admin,
  onClose,
  onDone,
}: {
  decision: Decision;
  call: RefundCall;
  admin: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const [note, setNote] = useState("");
  const [includeFee, setIncludeFee] = useState(refund.includesFee);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reject = action === "reject";

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await call(`/${refund.id}/${action}`, {
      method: "POST",
      body: {
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(reject ? {} : { includeFee }),
      },
    });
    setBusy(false);
    if (!res.ok) return setError(t(refundErrorKey(res)));
    onDone();
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-ink-2">
        {t(
          reject
            ? "orgs.rf.rejectIntro"
            : admin
              ? "orgs.rf.approveIntroAdmin"
              : "orgs.rf.approveIntro",
        )}
      </p>
      {!reject && refund.feeOptional ? (
        <SwitchRow
          label={t("orgs.rf.includeFee")}
          hint={t("orgs.rf.includeFeeHint")}
          checked={includeFee}
          onChange={setIncludeFee}
        />
      ) : null}
      <NoteField
        label={t(reject ? "orgs.rf.rejectNote" : "orgs.rf.noteOptional")}
        value={note}
        onChange={setNote}
      />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={pillButton} onClick={onClose}>
          {t("orgs.ed.keep")}
        </button>
        <button
          type="button"
          className={reject ? dangerButton : primaryButton}
          disabled={busy || (reject && note.trim().length < 5)}
          aria-busy={busy}
          onClick={submit}
        >
          {t(
            busy
              ? "orgs.rf.sending"
              : reject
                ? "orgs.rf.reject"
                : "orgs.rf.approve",
          )}
        </button>
      </div>
    </div>
  );
}
