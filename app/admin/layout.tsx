import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { backendFetch } from "@/lib/backend";
import { sessionToken } from "@/lib/organizations-server";
import { Header } from "@/screens/header";

// Lee la sesión al entrar: no hay shell estático que validar. Entre pestañas no se repite.
export const instant = false;

/**
 * Solo administradores de ParyUp; al resto la ruta no existe. Aquí solo se decide qué se enseña:
 * el proxy revisa la sesión en cada navegación y el backend exige el rol en cada petición de datos.
 */
async function AdminGate({ children }: { children: ReactNode }) {
  // Fuerza render en petición: las vistas cliente usan Date.now() (framer-motion).
  await connection();
  const token = await sessionToken();
  if (!token) redirect("/login?next=/admin");
  const res = await backendFetch("/authz/bootstrap", { token }).catch(
    () => null,
  );
  if (res?.status === 401) redirect("/login?next=/admin");
  const data = res?.ok ? await res.json().catch(() => null) : null;
  if (data?.user?.globalRole !== "ADMIN") notFound();
  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}

/** Layout compartido: las pestañas permanecen montadas al cambiar de sección. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-[1100px] px-[clamp(1.25rem,3vw,3.5rem)] pb-28 pt-28 md:pt-36">
        <Suspense fallback={null}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </>
  );
}
