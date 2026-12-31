"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Loader2 } from "lucide-react";
import { ParyUpIsoIcon } from "@/public/icons/icons";
import { useAuth } from "@/components/auth/AuthProvider";
import { BackButton } from "@/components/auth/BackButton";
import { CodeField, ResendCode } from "@/components/auth/CodeField";
import { PasswordField } from "@/components/auth/PasswordField";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { FloatingInput } from "@/components/watermelon/floating-input";
import { ShimmerButton } from "@/components/watermelon/shimmer-button";
import { postJson } from "@/lib/post-json";

const API = "/api/session/password-reset";
/** Fallos del correo o la contraseña; el resto son del código. */
const FIELD_ERRORS = ["email", "weak", "suspended"];

type Step = "email" | "code" | "password";

export function PasswordResetScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { t } = useI18n();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);

  const send = async () => {
    setBusy(true);
    setError(null);
    const { ok, data } = await postJson(API, { email });
    setBusy(false);
    if (!ok) setError(data.code ?? "send");
    return ok;
  };

  const checkCode = async () => {
    setBusy(true);
    setError(null);
    const { ok, data } = await postJson(API, { action: "check", email, code });
    setBusy(false);
    if (ok) setStep("password");
    else setError(data.code ?? "generic");
  };

  const confirm = async () => {
    if (password.length < 8) return setError("weak");
    if (password !== repeated) return setError("mismatch");
    setBusy(true);
    setError(null);
    const { ok, data } = await postJson(API, {
      action: "confirm",
      email,
      code,
      password,
    });
    if (!ok) {
      // Si el código ha caducado mientras tanto, hay que volver a pedirlo.
      if (["expired", "attempts", "invalid"].includes(data.code)) {
        setStep("code");
        setCode("");
      }
      setError(data.code ?? "generic");
      setBusy(false);
      return;
    }
    // La contraseña ya está cambiada: si no se puede entrar, se sigue desde el login.
    const failed = await login(email.trim(), password);
    if (failed === "suspended") {
      setError(failed);
      setBusy(false);
      return;
    }
    const search = window.location.search;
    router.replace(`${failed ? "/login" : "/signup/continue"}${search}`);
  };

  const goBack = () => {
    if (step === "email") return router.push(`/login${window.location.search}`);
    setError(null);
    if (step === "password") return setStep("code");
    setStep("email");
    setCode("");
    setResent(false);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (step === "code") return checkCode();
    if (step === "password") return confirm();
    if (await send()) setStep("code");
  };

  const ready = {
    email: email.length > 0,
    code: code.length === 6,
    password: password.length > 0 && repeated.length > 0,
  }[step];
  const copy = {
    email: {
      title: t("reset.title"),
      text: t("reset.subtitle"),
      action: t("reset.send"),
    },
    code: {
      title: t("reset.codeTitle"),
      text: t("reset.sent", { email: email.trim() }),
      action: t("reset.continue"),
    },
    password: {
      title: t("reset.newPassword"),
      text: t("reset.passwordHint"),
      action: t("reset.submit"),
    },
  }[step];
  return (
    <main className="relative flex min-h-dvh items-center justify-center px-5 py-20">
      <BackButton onClick={goBack} disabled={busy} />
      <div className="w-full max-w-[400px]">
        <Link href="/" aria-label="ParyUp">
          <ParyUpIsoIcon className="mb-8 h-10 w-10" />
        </Link>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              {copy.title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">{copy.text}</p>
          </div>
          {step === "email" ? (
            <FloatingInput
              id="reset-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              label={t("login.email")}
              labelClassName="bg-background"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          ) : step === "code" ? (
            <CodeField value={code} onChange={setCode} />
          ) : (
            <>
              <PasswordField
                id="reset-password"
                label={t("reset.newPassword")}
                value={password}
                onChange={setPassword}
                isNew
              />
              <PasswordField
                id="reset-password-repeat"
                label={t("reset.repeatPassword")}
                value={repeated}
                onChange={setRepeated}
                isNew
              />
            </>
          )}
          {error ? (
            <p role="alert" className="-mt-2 text-sm text-red-400">
              {t(
                error === "mismatch"
                  ? "reset.mismatch"
                  : FIELD_ERRORS.includes(error)
                    ? `auth.error.${error}`
                    : `signup.verify.error.${error}`,
              )}
            </p>
          ) : null}
          <ShimmerButton
            type="submit"
            disabled={busy || !ready}
            className="h-12 w-full px-6 py-0 text-sm font-semibold"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {copy.action}
          </ShimmerButton>
          {step === "code" ? (
            <ResendCode
              sent={resent}
              busy={busy}
              onResend={() => void send().then(setResent)}
            />
          ) : null}
        </form>
      </div>
    </main>
  );
}
