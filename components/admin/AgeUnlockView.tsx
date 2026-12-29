"use client";

import { type FormEvent, useState } from "react";
import { primaryButton } from "@/components/organizations/ui";

type Result = { tone: "success" | "error"; text: string };

export function AgeUnlockView() {
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setResult(null);
    const res = await fetch("/api/admin/age-unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code.trim() }),
    }).catch(() => null);
    setSaving(false);
    if (res?.ok) {
      setResult({
        tone: "success",
        text: `Bloqueo ${code.trim().toUpperCase()} quitado. Al volver a abrir ParyUp podrá poner su fecha otra vez.`,
      });
      setCode("");
      return;
    }
    setResult({
      tone: "error",
      text:
        res?.status === 400
          ? "Ese código no es válido. Revisa que esté bien copiado."
          : "No se pudo quitar el bloqueo. Inténtalo de nuevo.",
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-4xl font-semibold text-white">
          Desbloqueo por edad
        </h1>
        <p className="mt-1 max-w-[60ch] text-sm text-white/45">
          Para quien puso mal su fecha al registrarse. Escribe el código que
          aparece en su móvil. Solo quita el bloqueo: tendrá que volver a poner
          su fecha.
        </p>
      </header>

      <form
        onSubmit={submit}
        className="flex max-w-[560px] flex-col gap-3 rounded-[28px] bg-raised p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
      >
        <label htmlFor="age-unlock-code" className="text-sm text-white/70">
          Código de bloqueo
        </label>
        <div className="flex flex-wrap gap-3">
          <input
            id="age-unlock-code"
            className="h-11 min-w-0 flex-1 rounded-2xl bg-white/[0.07] px-4 text-base uppercase tracking-widest text-white outline-none ring-1 ring-white/10 transition-shadow placeholder:text-white/35 focus:ring-white/40"
            placeholder="ABCD-EFGH"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            maxLength={12}
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="submit"
            className={primaryButton}
            disabled={saving || !code.trim()}
          >
            {saving ? "Quitando…" : "Quitar bloqueo"}
          </button>
        </div>
        <p
          aria-live="polite"
          className={`text-sm ${result?.tone === "error" ? "text-red-300" : "text-emerald-300"}`}
        >
          {result?.text}
        </p>
      </form>
    </div>
  );
}
