"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";
import { FloatingInput } from "@/components/watermelon/floating-input";

export function CodeField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  return (
    <FloatingInput
      id="verify-code"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      label={t("signup.verify.code")}
      labelClassName="bg-background"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
    />
  );
}

export function ResendCode({
  sent,
  busy,
  onResend,
}: {
  sent: boolean;
  busy: boolean;
  onResend: () => void;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="text-sm text-white/60 underline-offset-4 hover:text-white hover:underline disabled:opacity-50"
      disabled={busy}
      onClick={onResend}
    >
      {t(sent ? "signup.verify.resent" : "signup.verify.resend")}
    </button>
  );
}
