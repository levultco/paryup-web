"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { CheckIcon, LockIcon } from "@/components/icons/solar";
import { ParyUpIsoIcon } from "@/public/icons/icons";

type Phase =
  | "loading"
  | "invalid"
  | "offline"
  | "login"
  | "ready"
  | "waiting"
  | "slow"
  | "paid";

const SUPPORT_EMAIL = "paryup@paryup.com";
/** Los mismos días que `TRIAL_DAYS` en el backend: aquí solo para mostrar la fecha del primer cobro. */
const TRIAL_DAYS = 30;

const btn =
  "mt-8 inline-flex h-14 lg:mt-10 w-full items-center justify-center gap-2.5 rounded-full bg-white px-7 text-base font-semibold text-black transition-[transform,background-color] duration-150 ease-out hover:bg-white/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-50";

/** El nombre va lo más grande que cabe sin partir palabras: «Vertigo» no es «Sala Medianoche». */
function nameSize(name: string) {
  const longest = Math.max(0, ...name.split(/\s+/).map((w) => w.length));
  if (longest > 14 || name.length > 34)
    return "text-[clamp(1.9rem,3.6vw,3.5rem)]";
  if (longest > 8 || name.length > 16)
    return "text-[clamp(2.6rem,5.6vw,5.5rem)]";
  return "text-[clamp(3.25rem,8.5vw,8.5rem)]";
}

function firstChargeDate() {
  const date = new Date();
  date.setDate(date.getDate() + TRIAL_DAYS);
  return date.toLocaleDateString("es-ES", { day: "numeric", month: "long" });
}

function Title({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-display text-balance text-[clamp(2rem,3.4vw,2.9rem)] font-semibold leading-[1.05]">
      {children}
    </h2>
  );
}

function Text({ children }: { children: ReactNode }) {
  return (
    <p className="mt-4 max-w-[46ch] text-pretty text-base leading-relaxed text-white/65">
      {children}
    </p>
  );
}

/** Un momento de la prueba: cuándo, qué pasa y, si toca, cuánto se paga. */
function Step({
  when,
  text,
  amount,
  detail,
  now,
  last,
}: {
  when: string;
  text: string;
  amount?: string;
  detail?: string;
  now?: boolean;
  last?: boolean;
}) {
  return (
    <li className="relative flex gap-5 pb-6 last:pb-0 lg:pb-8">
      {last ? null : (
        <span
          aria-hidden
          className={`absolute bottom-0 left-[5.5px] top-2 w-px ${now ? "bg-gradient-to-b from-[#30d158] to-white/20" : "bg-white/20"}`}
        />
      )}
      <span
        aria-hidden
        className={`relative mt-1.5 h-3 w-3 shrink-0 rounded-full ${now ? "bg-[#30d158]" : "bg-black ring-2 ring-inset ring-white/40"}`}
      />
      <div className="min-w-0 flex-1">
        <p className="text-base font-semibold">{when}</p>
        <p className="mt-1 text-[15px] leading-snug text-white/60">{text}</p>
      </div>
      {amount ? (
        <p className="shrink-0 text-right">
          <span className="font-display text-2xl font-semibold leading-none tabular-nums">
            {amount}
          </span>
          {detail ? (
            <span className="mt-1 block text-[13px] text-white/60">
              {detail}
            </span>
          ) : null}
        </p>
      ) : null}
    </li>
  );
}

/** Pantalla del enlace que recibe la sala tras la demo: pago y, después, crear su organización. */
export function ActivationView() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const returnedFromStripe = params.get("paid") === "1";
  const [phase, setPhase] = useState<Phase>("loading");
  const [venue, setVenue] = useState("");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    let tries = 0;
    const load = async () => {
      try {
        const res = await fetch(
          `/api/backstage-activation?token=${encodeURIComponent(token)}`,
        );
        if (!alive) return;
        if (!res.ok) return setPhase(res.status >= 500 ? "offline" : "invalid");
        const info = await res.json();
        setVenue(info.venue ?? "");
        if (info.paid) {
          setOrgId(info.organizationId ?? null);
          return setPhase("paid");
        }
        if (returnedFromStripe) {
          // Stripe tarda unos segundos en confirmar el pago al servidor. Si se alarga, se avisa:
          // nunca se vuelve a pedir el método de pago a quien acaba de darlo.
          if (tries++ >= 20) return setPhase("slow");
          setPhase("waiting");
          return void setTimeout(load, 2000);
        }
        const me = await fetch("/api/organizations");
        if (!alive) return;
        setPhase(me.status === 401 ? "login" : "ready");
      } catch {
        if (alive) setPhase("offline");
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, [token, returnedFromStripe]);

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/backstage-activation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        setError(data?.message ?? "No se pudo iniciar el pago. Inténtalo de nuevo.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const reload = () => window.location.reload();
  const here = `/backstage/activar?token=${encodeURIComponent(token)}`;
  const busyPhase = phase === "loading" || phase === "waiting";

  return (
    <main className="grid min-h-dvh bg-black text-white lg:grid-cols-[1.05fr_1fr]">
      <header className="relative flex min-h-[32dvh] flex-col justify-between overflow-hidden p-6 sm:p-10 lg:min-h-dvh lg:p-14">
        <Image
          src="/hero/5.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 52vw, 100vw"
          className="object-cover object-[50%_42%]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/40"
        />
        <p className="relative flex items-center gap-2.5 text-base font-semibold">
          <ParyUpIsoIcon aria-hidden className="h-7 w-7" />
          ParyUp Backstage
        </p>
        <h1
          className={`font-display relative mt-14 text-balance font-bold leading-[0.98] [overflow-wrap:anywhere] ${nameSize(venue)}`}
        >
          {venue || "Backstage"}
        </h1>
      </header>

      <section className="flex items-center px-6 pb-10 pt-7 sm:px-10 lg:px-[clamp(3rem,6vw,7rem)] lg:py-14">
        <div aria-live="polite" className="w-full max-w-[520px]">
          {busyPhase && (
            <p className="flex items-center gap-3 text-base text-white/65">
              <Loader2
                aria-hidden
                className="h-5 w-5 animate-spin motion-reduce:animate-none"
              />
              {phase === "waiting"
                ? "Confirmando tu método de pago…"
                : "Abriendo tu invitación…"}
            </p>
          )}

          {phase === "invalid" && (
            <>
              <Title>Este enlace ya no funciona</Title>
              <Text>
                Ha caducado o no es correcto. Escríbenos y te enviamos uno
                nuevo.
              </Text>
              <a href={`mailto:${SUPPORT_EMAIL}`} className={btn}>
                Escribir a {SUPPORT_EMAIL}
              </a>
            </>
          )}

          {phase === "offline" && (
            <>
              <Title>No hemos podido abrir la invitación</Title>
              <Text>Comprueba tu conexión y vuelve a intentarlo.</Text>
              <button type="button" className={btn} onClick={reload}>
                Reintentar
              </button>
            </>
          )}

          {phase === "slow" && (
            <>
              <Title>La confirmación está tardando</Title>
              <Text>
                Stripe ha recibido tus datos, pero aún no nos lo ha confirmado.
                No hace falta que los añadas otra vez: espera un momento y
                comprueba de nuevo.
              </Text>
              <button type="button" className={btn} onClick={reload}>
                Comprobar de nuevo
              </button>
            </>
          )}

          {phase === "login" && (
            <>
              <Title>Entra para activar tu sala</Title>
              <Text>
                Usa tu cuenta de ParyUp: la organización quedará a tu nombre. Al
                entrar volverás aquí.
              </Text>
              <Link
                href={`/login?next=${encodeURIComponent(here)}`}
                className={btn}
              >
                Iniciar sesión
              </Link>
              <p className="mt-5 text-center text-[15px] text-white/60">
                ¿Aún no tienes cuenta?{" "}
                <Link
                  href={`/signup?next=${encodeURIComponent(here)}`}
                  className="font-medium text-white underline underline-offset-4"
                >
                  Crear cuenta
                </Link>
              </p>
            </>
          )}

          {phase === "ready" && (
            <>
              <Title>Empieza con 30 días de prueba</Title>
              <ol className="mt-8 lg:mt-10">
                <Step
                  now
                  when="Hoy"
                  text="Añades tu método de pago. No se cobra nada."
                  amount="0 €"
                />
                <Step
                  when="Durante la prueba"
                  text="Creas tu organización y usas Backstage."
                />
                <Step
                  last
                  when={firstChargeDate()}
                  text="Primer cobro. Si cancelas antes, no pagas nada."
                  amount="400 €"
                  detail="al mes + IVA"
                />
              </ol>
              {error && (
                <p role="alert" className="mt-6 text-[15px] text-red-400">
                  {error}
                </p>
              )}
              <button
                type="button"
                className={btn}
                disabled={busy}
                onClick={pay}
              >
                {busy && (
                  <Loader2
                    aria-hidden
                    className="h-5 w-5 animate-spin motion-reduce:animate-none"
                  />
                )}
                {busy ? "Abriendo Stripe…" : "Añadir método de pago"}
              </button>
              <p className="mt-5 flex items-start justify-center gap-2 text-[13px] leading-snug text-white/60">
                <LockIcon aria-hidden className="mt-px h-4 w-4 shrink-0" />
                Pago seguro con Stripe. ¿Ya tienes otra organización activa?
                Esta cuesta 320 € al mes + IVA.
              </p>
            </>
          )}

          {phase === "paid" && (
            <>
              <span className="bs-pop mb-7 flex h-14 w-14 items-center justify-center rounded-full bg-[#30d158] text-black">
                <CheckIcon aria-hidden className="h-7 w-7" />
              </span>
              <Title>
                {orgId
                  ? "Tu organización ya está creada"
                  : "Tu prueba ha empezado"}
              </Title>
              <Text>
                {orgId
                  ? "Gestiónala desde Backstage."
                  : "Solo falta crear tu organización para empezar a usar Backstage."}
              </Text>
              <Link
                href={orgId ? "/organizations" : "/organizations/new"}
                className={btn}
              >
                {orgId ? "Ir a mis organizaciones" : "Crear mi organización"}
              </Link>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
