"use client";

import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";

export function BackButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="absolute left-5 top-5 z-20 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-[#2c2c30] px-5 text-sm font-semibold text-white transition hover:bg-[#3a3a3f] disabled:cursor-default disabled:opacity-50"
    >
      <ArrowLeft className="h-4 w-4" /> {t("login.back")}
    </button>
  );
}
