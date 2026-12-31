"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { FloatingInput } from "@/components/watermelon/floating-input";

export function PasswordField({
  id,
  label,
  value,
  onChange,
  isNew,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  isNew?: boolean;
}) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  return (
    <FloatingInput
      id={id}
      type={shown ? "text" : "password"}
      autoComplete={isNew ? "new-password" : "current-password"}
      label={label}
      labelClassName="bg-background"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
      trailing={
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? t("login.hidePassword") : t("login.showPassword")}
          className="flex h-9 w-9 items-center justify-center rounded-full text-white/50 transition hover:text-white"
        >
          {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  );
}
