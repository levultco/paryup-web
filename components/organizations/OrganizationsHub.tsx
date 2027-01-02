"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { ArrowRightIcon, ChevronRightIcon } from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { ShimmerButton } from "@/components/watermelon/shimmer-button";
import { OrgAvatar, OrgName } from "@/components/organizations/OrgAvatar";
import { PendingInvites } from "@/components/organizations/PendingInvites";
import { pillButton, Badge } from "@/components/organizations/ui";
import { mainSiteUrl } from "@/lib/site-urls";
import { useOrganizations } from "@/components/organizations/useOrganizations";
import type { OrgRole } from "@/lib/organizations";
import { HubSkeletonView } from "@/components/organizations/skeletons";

/** Punto de entrada: decide entre bienvenida, panel directo o selector. */
export function OrganizationsHub() {
  const router = useRouter();
  const showAll = useSearchParams().get("all") === "1";
  const { t } = useI18n();
  const state = useOrganizations();

  const orgs = state.status === "ready" ? state.organizations : [];
  const canCreate = state.status === "ready" && state.canCreateOrganization;
  const limitReached =
    state.status === "ready" &&
    state.canCreateOrganization &&
    state.ownedOrganizations >= state.maxOrganizations;
  const invites = state.status === "ready" ? state.pendingInvites : [];
  const single =
    state.status === "ready" &&
    orgs.length === 1 &&
    !showAll &&
    invites.length === 0;
  const firstSlug = orgs[0]?.organization.slug;
  const noAccess =
    state.status === "ready" &&
    orgs.length === 0 &&
    !canCreate &&
    invites.length === 0;

  useEffect(() => {
    if (state.status === "unauthenticated") {
      router.replace("/login?next=/");
    } else if (single) {
      router.replace(`/${firstSlug}`);
    } else if (noAccess) {
      // Backstage es solo para quien tiene organización o permiso: la landing explica cómo conseguirlo.
      window.location.replace(mainSiteUrl("/backstage"));
    }
  }, [state.status, single, noAccess, firstSlug, router]);

  if (state.status === "error") {
    return (
      <p className="px-6 py-40 text-center text-ink-2">{t("orgs.loadError")}</p>
    );
  }
  if (state.status !== "ready" || single || noAccess)
    return <HubSkeletonView />;

  if (orgs.length === 0 && !canCreate) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-8 py-16">
        <PendingInvites invites={invites} />
      </div>
    );
  }

  if (orgs.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center py-16 text-center">
        <PendingInvites invites={invites} />
        <h1 className="font-display text-5xl font-semibold leading-[1.05] text-ink sm:text-6xl">
          {t("orgs.welcomeLead")}
          <span className="text-ink-3">{t("orgs.welcomeAccent")}</span>
        </h1>
        <p className="mt-5 max-w-md text-lg text-ink-2">
          {t("orgs.welcomeText")}
        </p>
        <Link href="/new" className="mt-10">
          <ShimmerButton type="button">
            {t("orgs.welcomeCta")}
            <ArrowRightIcon className="h-4 w-4" />
          </ShimmerButton>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <PendingInvites invites={invites} />
      <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.025em] text-ink">
        {t("orgs.pickTitle")}
      </h1>
      <p className="mt-2 text-ink-2">{t("orgs.pickSubtitle")}</p>
      <ul className="mt-8 divide-y divide-hairline overflow-hidden rounded-card bg-surface shadow-card">
        {orgs.map((m) => (
          <li key={m.organizationId}>
            <Link
              href={`/${m.organization.slug}`}
              className="group flex items-center gap-4 px-4 py-4 sm:px-5 transition-[background-color,transform] duration-200 ease-out hover:bg-fill-1 active:bg-fill-2"
            >
              <OrgAvatar org={m.organization} size={48} />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5 leading-tight">
                <span className="flex text-base font-semibold text-ink">
                  <OrgName org={m.organization} />
                </span>
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <span className="truncate text-ink-3">
                    @{m.organization.slug}
                  </span>
                </span>
              </span>
              <Badge>{t(`orgs.role.${m.role as OrgRole}`)}</Badge>
              <ChevronRightIcon
                aria-hidden
                className="h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </Link>
          </li>
        ))}
      </ul>
      {limitReached && state.status === "ready" ? (
        <p className="mt-6 text-sm text-ink-2">
          {t("orgs.limitReached", {
            owned: state.ownedOrganizations,
            max: state.maxOrganizations,
          })}
        </p>
      ) : canCreate ? (
        <Link href="/new" className={`${pillButton} mt-6`}>
          {t("orgs.createAnother")}
        </Link>
      ) : null}
    </div>
  );
}
