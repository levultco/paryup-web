"use client";

import { useCallback } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import { RefundPolicyCard } from "@/components/organizations/RefundPolicyCard";
import { RefundsPanel } from "@/components/organizations/RefundsPanel";
import { PageHeader } from "@/components/organizations/ui";
import { orgFetch } from "@/lib/org-api";
import { ORG_PERMISSIONS } from "@/lib/organizations";
import type { RefundCall } from "@/lib/refunds";

export function RefundsView() {
  const { t } = useI18n();
  const { slug, can } = useOrg();
  const call = useCallback<RefundCall>(
    (path, init) => orgFetch(slug, `refunds${path}`, init),
    [slug],
  );
  if (!can(ORG_PERMISSIONS.refundsView))
    return <p className="text-white/55">{t("orgs.ev.err.forbidden")}</p>;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("orgs.nav.refunds")} subtitle={t("orgs.rf.subtitle")} />
      <RefundPolicyCard call={call} canManage={can(ORG_PERMISSIONS.refundsManage)} />
      <RefundsPanel call={call} canManage={can(ORG_PERMISSIONS.refundsManage)} />
    </div>
  );
}
