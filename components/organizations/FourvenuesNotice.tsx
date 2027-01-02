"use client";

import Link from "next/link";
import { LinkIcon } from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import { pillButton } from "@/components/organizations/ui";
import { ORG_PERMISSIONS } from "@/lib/organizations";

/**
 * Estado de la solicitud de Fourvenues en el resumen: en revisión (organización que nació con ella)
 * o no aprobada (ya trabaja con ParyUp).
 */
export function FourvenuesNotice({ kind }: { kind: "pending" | "rejected" }) {
  const { t } = useI18n();
  const { slug, can } = useOrg();
  return (
    <section
      role="status"
      className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6"
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-field ${
          kind === "pending"
            ? "bg-warning-soft text-warning"
            : "bg-fill-2 text-ink-2"
        }`}
      >
        <LinkIcon aria-hidden className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-semibold text-ink">
          {t(`orgs.fv.notice.${kind}Title`)}
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-2">
          {t(`orgs.fv.notice.${kind}Text`)}
        </p>
      </div>
      {can(ORG_PERMISSIONS.fourvenuesLinkManage) ? (
        <Link
          href={`/${slug}/settings?section=integrations`}
          className={`${pillButton} self-start sm:self-center`}
        >
          {t("orgs.fv.notice.view")}
        </Link>
      ) : null}
    </section>
  );
}
