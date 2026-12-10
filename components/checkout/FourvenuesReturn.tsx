"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { appReturnUrl, isBookingReturn, keepPolling, returnCopy, type ReturnStatus } from "@/lib/fourvenues-return";

const POLL_MS = 5000;
const MAX_POLLS = 24; // ~2 min; después basta con «Mis entradas»

/**
 * Página de vuelta de la pasarela de Fourvenues. Nunca da el pago por hecho: muestra lo que el
 * backend ha verificado con la API. Quita el token de la barra de direcciones en cuanto lo lee y
 * devuelve al usuario a la app (que cierra el navegador seguro al recibir paryup://).
 */
export function FourvenuesReturn({
  orderId,
  token,
  fromError,
}: {
  orderId: string | null;
  token: string | null;
  fromError: boolean;
}) {
  const { locale } = useI18n();
  const copy = returnCopy(locale, orderId);
  const [status, setStatus] = useState<ReturnStatus | null>(null);
  const [missing, setMissing] = useState(!orderId || !token);
  const polls = useRef(0);
  const tokenRef = useRef(token);

  // Token fuera de la URL visible (historial, capturas, compartir) y vuelta a la app una vez.
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.history.replaceState(null, "", window.location.pathname + (orderId ? `?o=${encodeURIComponent(orderId)}` : ""));
    window.location.href = appReturnUrl(orderId);
  }, [orderId]);

  useEffect(() => {
    if (!orderId || !tokenRef.current) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      polls.current += 1;
      try {
        const res = await fetch("/api/external/fourvenues/return-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ o: orderId, t: tokenRef.current }),
          cache: "no-store",
        });
        if (!active) return;
        if (res.status === 404 || res.status === 400) {
          setMissing(true);
          return;
        }
        const next = res.ok ? ((await res.json()) as { status: ReturnStatus }).status : null;
        if (next) setStatus(next);
        if (keepPolling(next) && polls.current < MAX_POLLS) timer = setTimeout(check, POLL_MS);
      } catch {
        if (active && polls.current < MAX_POLLS) timer = setTimeout(check, POLL_MS);
      }
    };
    void check();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [orderId]);

  const shown: ReturnStatus = status ?? "PROCESSING";
  return (
    <section className="rounded-[28px] bg-raised p-6 ring-1 ring-white/[0.08]" aria-live="polite">
      <h1 className="font-display text-2xl font-semibold text-white">{missing ? copy.title.PROCESSING : copy.title[shown]}</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/65">{missing ? copy.unknown : copy.body[shown]}</p>
      {fromError && !missing && shown === "PROCESSING" ? <p className="mt-2 text-sm text-white/50">{copy.fromError}</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={appReturnUrl(orderId)}
          className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-white/90"
        >
          {copy.openApp}
        </a>
        {/* La web no lista reservas de Fourvenues: solo se ven en la app. */}
        {isBookingReturn(orderId) ? null : (
          <Link href="/tickets" className="rounded-full bg-white/10 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/15">
            {copy.tickets}
          </Link>
        )}
      </div>
    </section>
  );
}
