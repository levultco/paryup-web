"use client";

import { OrderClaimsPanel } from "@/components/admin/OrderClaimsPanel";
import { RefundsPanel } from "@/components/organizations/RefundsPanel";
import { PageHeader } from "@/components/organizations/ui";
import { adminCall } from "@/lib/admin-call";

const call = adminCall("/api/admin/refunds");

export function RefundsAdminView() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reembolsos"
        subtitle="Todas las salas. Puedes aprobar una solicitud que la sala haya rechazado y resolver las reclamaciones que llegan por soporte."
      />
      <OrderClaimsPanel call={call} />
      <RefundsPanel call={call} canManage admin />
    </div>
  );
}
