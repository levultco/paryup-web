"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { SwitchRow } from "@/components/organizations/promoters-ui";
import { Notice, primaryButton } from "@/components/organizations/ui";
import {
  parsePolicyHours,
  type RefundCall,
  type RefundPolicy,
  refundErrorKey,
} from "@/lib/refunds";

export function RefundPolicyCard({
  call,
  canManage,
}: {
  call: RefundCall;
  canManage: boolean;
}) {
  const { t } = useI18n();
  const [saved, setSaved] = useState<RefundPolicy | null>(null);
  const [accepts, setAccepts] = useState(true);
  const [hours, setHours] = useState("0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    call<RefundPolicy>("/policy").then((res) => {
      if (!active) return;
      if (!res.ok || !res.data) return setError(t("orgs.rf.loadError"));
      setSaved(res.data);
      setAccepts(res.data.acceptsPersonal);
      setHours(String(res.data.deadlineHours));
    });
    return () => {
      active = false;
    };
  }, [call, t]);

  if (!saved) return error ? <Notice tone="error">{error}</Notice> : null;

  const parsed = parsePolicyHours(hours);
  const next = accepts ? parsed : saved.deadlineHours;
  const changed =
    accepts !== saved.acceptsPersonal ||
    (accepts && parsed !== saved.deadlineHours);

  const submit = async () => {
    if (next === null) return;
    setBusy(true);
    setError(null);
    const res = await call<RefundPolicy>("/policy", {
      method: "POST",
      body: { acceptsPersonal: accepts, deadlineHours: next },
    });
    setBusy(false);
    if (!res.ok || !res.data) return setError(t(refundErrorKey(res)));
    setSaved(res.data);
    setDone(true);
  };

  return (
    <section className="flex flex-col gap-4 rounded-[28px] bg-raised p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
      <div>
        <h2 className="text-[17px] font-semibold text-white">
          {t("orgs.rf.policy.title")}
        </h2>
        <p className="mt-1 text-sm text-white/50">
          {t("orgs.rf.policy.intro")}
        </p>
      </div>
      <SwitchRow
        label={t("orgs.rf.policy.accepts")}
        checked={accepts}
        disabled={!canManage}
        onChange={(value) => {
          setAccepts(value);
          setDone(false);
        }}
      />
      {accepts ? (
        <label className="flex flex-wrap items-center gap-3 text-sm text-white/70">
          {t("orgs.rf.policy.deadline")}
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={hours}
            disabled={!canManage}
            aria-invalid={parsed === null}
            onChange={(event) => {
              setHours(event.target.value);
              setDone(false);
            }}
            className="w-24 rounded-2xl bg-white/[0.07] px-4 py-2.5 text-[15px] tabular-nums text-white outline-none ring-1 ring-white/10 focus:ring-white/40 disabled:opacity-50"
          />
          {t("orgs.rf.policy.hours")}
        </label>
      ) : null}
      <p className="text-xs text-white/45">{t("orgs.rf.policy.note")}</p>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {done ? (
        <Notice tone="success">{t("orgs.rf.policy.saved")}</Notice>
      ) : null}
      {canManage && changed ? (
        <button
          type="button"
          className={`${primaryButton} self-start`}
          disabled={busy || next === null}
          aria-busy={busy}
          onClick={submit}
        >
          {t(busy ? "orgs.rf.sending" : "orgs.rf.policy.save")}
        </button>
      ) : null}
    </section>
  );
}
