import { Suspense } from "react";
import type { ReactNode } from "react";
import { OrgShell } from "@/components/organizations/OrgShell";

// Panel con sesión y datos cargados en cliente: no hay shell estático que validar.
export const instant = false;

export const metadata = {
  title: "Panel de organización",
  robots: { index: false },
};

// `params` es dato de runtime: se lee dentro de Suspense para no bloquear el prerender.
async function Shell({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: ReactNode;
}) {
  const { slug } = await params;
  return <OrgShell slug={slug}>{children}</OrgShell>;
}

export default function OrganizationLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="bs-app min-h-dvh">
      <Suspense fallback={null}>
        <Shell params={params}>{children}</Shell>
      </Suspense>
    </div>
  );
}
