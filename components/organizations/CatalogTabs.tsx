"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import { Segmented } from "@/components/organizations/promoters-ui";
import { PageHeader } from "@/components/organizations/ui";

/** Cabecera común del catálogo: plantillas de entrada y de evento. */
export function CatalogHeader({
  active,
  action,
}: {
  active: "tickets" | "events" | "reserved";
  action?: React.ReactNode;
}) {
  const { t } = useI18n();
  const { slug } = useOrg();
  const base = `/${slug}/catalog`;
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t("orgs.cat.title")}
        subtitle={t("orgs.cat.subtitle")}
        aside={action}
      />
      <Segmented
        label={t("orgs.cat.title")}
        value={active}
        options={[
          { value: "tickets", label: t("orgs.cat.tabTickets"), href: base },
          {
            value: "events",
            label: t("orgs.cat.tabEvents"),
            href: `${base}/events`,
          },
          {
            value: "reserved",
            label: t("orgs.cat.tabReserved"),
            href: `${base}/reserved`,
          },
        ]}
      />
    </div>
  );
}
