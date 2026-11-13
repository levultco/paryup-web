import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Header } from "@/screens/header";
import { FourvenuesReturn } from "@/components/checkout/FourvenuesReturn";

// La URL lleva un token de un solo uso: ni se indexa ni viaja en el Referer.
export const metadata: Metadata = {
  title: "Tu compra",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const ID = /^[\w-]{1,64}$/;
const TOKEN = /^[\w-]{16,100}$/;

/**
 * Vuelta de la pasarela de Fourvenues (redirect_url / error_url del checkout). No confirma nada:
 * consulta el estado al backend (que lo verifica con la API de Fourvenues) y devuelve al usuario a
 * la app. /checkout/fourvenues/return y /checkout/fourvenues/error.
 */
export default async function FourvenuesReturnPage({
  params,
  searchParams,
}: {
  params: Promise<{ outcome: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { outcome } = await params;
  if (outcome !== "return" && outcome !== "error") notFound();
  const raw = await searchParams;
  const o = typeof raw.o === "string" && ID.test(raw.o) ? raw.o : null;
  const t = typeof raw.t === "string" && TOKEN.test(raw.t) ? raw.t : null;
  return (
    <>
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-xl px-[clamp(1.25rem,3vw,3.5rem)] pb-28 pt-32 md:pt-40">
        <FourvenuesReturn orderId={o} token={t} fromError={outcome === "error"} />
      </main>
    </>
  );
}
