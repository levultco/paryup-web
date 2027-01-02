"use client";

import Link from "next/link";
import { LinkIcon } from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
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
      className="flex flex-col gap-5 rounded-[28px] bg-raised p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] sm:flex-row sm:items-center sm:p-6"
    >
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
          kind === "pending"
            ? "bg-[#ffd60a]/15 text-[#ffd60a]"
            : "bg-white/10 text-white/70"
        }`}
      >
        <LinkIcon aria-hidden className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-white">
          {t(`orgs.fv.notice.${kind}Title`)}
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-white/60">
          {t(`orgs.fv.notice.${kind}Text`)}
        </p>
      </div>
      {can(ORG_PERMISSIONS.fourvenuesLinkManage) ? (
        <Link
          href={`/${slug}/settings?section=integrations`}
          className="inline-flex h-10 shrink-0 items-center self-start rounded-full bg-white/[0.1] px-5 text-sm font-medium text-white transition-[background-color,transform] duration-100 hover:bg-white/[0.18] active:scale-[0.97] sm:self-center"
        >
          {t("orgs.fv.notice.view")}
        </Link>
      ) : null}
    </section>
  );
}
