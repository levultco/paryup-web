"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeftIcon } from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { CreateOrganizationPhotos } from "@/components/organizations/CreateOrganizationPhotos";
import {
  CreateOrganizationForm,
  type OrgDraft,
} from "@/components/organizations/CreateOrganizationForm";
import type { PendingActivation } from "@/lib/organizations";
import { useOrganizations } from "@/components/organizations/useOrganizations";
import { FormSkeleton } from "@/components/organizations/skeletons";

const pillClass =
  "inline-flex h-10 w-fit items-center gap-1.5 rounded-full bg-fill-2 pl-3 pr-4 text-sm font-medium text-ink ring-1 ring-hairline transition-[background-color,transform] duration-100 hover:bg-fill-3 active:scale-95";

function BackPill({ href, onClick }: { href?: string; onClick?: () => void }) {
  const { t } = useI18n();
  const content = (
    <>
      <ArrowLeftIcon className="h-4 w-4" />
      {t("orgs.form.back")}
    </>
  );
  return href ? (
    <Link href={href} className={pillClass}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={pillClass}>
      {content}
    </button>
  );
}

/** Solo accesible con permiso; el backend lo vuelve a comprobar al crear. */
export function NewOrganizationView() {
  const router = useRouter();
  const { t } = useI18n();
  const state = useOrganizations();
  const [draft, setDraft] = useState<OrgDraft | null>(null);
  const [chosen, setChosen] = useState<PendingActivation | null>(null);
  const [step, setStep] = useState<"data" | "photos">("data");
  const denied = state.status === "ready" && !state.canCreateOrganization;

  useEffect(() => {
    if (state.status === "unauthenticated") {
      router.replace("/login?next=/new");
    } else if (denied) {
      // El inicio del panel decide: su organización, el selector o la landing si no tiene acceso.
      router.replace("/");
    }
  }, [state.status, denied, router]);

  if (state.status === "error") {
    return (
      <p className="px-6 py-40 text-center text-ink-2">{t("orgs.loadError")}</p>
    );
  }
  if (state.status !== "ready" || denied) {
    return (
      <div className="mx-auto max-w-md">
        <FormSkeleton sections={1} />
      </div>
    );
  }

  const pending = state.pendingActivations;
  // Con una sola alta pagada no hay nada que preguntar.
  const activation = chosen ?? (pending.length === 1 ? pending[0] : null);

  if (step === "photos" && draft) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-8">
        <BackPill onClick={() => setStep("data")} />
        <CreateOrganizationPhotos
          slug={draft.slug}
          name={draft.name}
          leadId={activation?.leadId}
          onBack={() => setStep("data")}
        />
      </div>
    );
  }

  const limitReached = state.ownedOrganizations >= state.maxOrganizations;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-8">
      {chosen ? (
        <BackPill
          onClick={() => {
            setChosen(null);
            setDraft(null);
          }}
        />
      ) : (
        <BackPill href="/?all=1" />
      )}
      {limitReached ? (
        <p className="rounded-card bg-surface shadow-card p-6 text-ink-2">
          {t("orgs.limitReached", {
            owned: state.ownedOrganizations,
            max: state.maxOrganizations,
          })}
        </p>
      ) : pending.length > 1 && !activation ? (
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.025em] text-ink">
              {t("orgs.form.title")}
            </h1>
            <p className="mt-2 text-ink-2">{t("orgs.form.choose")}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {pending.map((p) => (
              <li key={p.leadId}>
                <button
                  type="button"
                  onClick={() => setChosen(p)}
                  className="w-full rounded-card bg-surface p-5 text-left shadow-card transition-[background-color,transform] duration-100 hover:bg-fill-2 active:scale-[0.99]"
                >
                  <span className="block text-[15px] font-medium text-ink">
                    {p.venue}
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-2">
                    {p.type ? t(`orgs.type.${p.type}`) : p.city}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <CreateOrganizationForm
          key={activation?.leadId ?? "none"}
          defaultName={activation?.venue}
          initial={draft}
          onNext={(d) => {
            setDraft(d);
            setStep("photos");
          }}
        />
      )}
    </div>
  );
}
