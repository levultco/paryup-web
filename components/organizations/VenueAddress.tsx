"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { Card, pillButton, primaryButton } from "@/components/organizations/ui";

export type Loc = {
  id: string;
  name: string;
  address: string;
  latitude?: number;
  longitude?: number;
  isPrimary?: boolean;
};

/** Dónde es el evento. La sala no rellena nada; la promotora lo elige con el selector. */
export function VenueAddress({
  name,
  address,
  hint,
  onUseVenue,
  onChoose,
  isPromoter = false,
}: {
  name: string;
  address?: string | null;
  /** Qué falta cuando aún no hay sitio. */
  hint?: string;
  /** El evento guarda otra dirección: permite pasarlo a la actual de la sala. */
  onUseVenue?: () => void;
  /** Abre el selector de recintos. */
  onChoose?: () => void;
  isPromoter?: boolean;
}) {
  const { t } = useI18n();
  const link =
    "text-[13px] text-white/60 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white";
  return (
    <div>
      {name || address ? (
        <>
          <p className="text-[15px] font-medium text-white">
            {name || address}
          </p>
          {name && address ? (
            <p className="mt-1 text-sm text-white/55">{address}</p>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-white/55">
          {hint ?? t("orgs.venue.pending")}
        </p>
      )}
      {onUseVenue || onChoose ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          {onChoose && isPromoter ? (
            <button type="button" onClick={onChoose} className={pillButton}>
              {t(name || address ? "orgs.venue.change" : "orgs.venue.choose")}
            </button>
          ) : null}
          {onUseVenue ? (
            <button type="button" onClick={onUseVenue} className={link}>
              {t("orgs.ed.useVenue")}
            </button>
          ) : null}
          {onChoose && !isPromoter ? (
            <button type="button" onClick={onChoose} className={link}>
              {t("orgs.venue.other")}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Sin dirección en el perfil no se puede crear un evento. */
export function VenueAddressRequired({
  slug,
  canEditProfile,
}: {
  slug: string;
  canEditProfile: boolean;
}) {
  const { t } = useI18n();
  return (
    <Card title={t("orgs.ed.needAddressTitle")}>
      <p className="max-w-prose text-sm text-white/55">
        {t(
          canEditProfile ? "orgs.ed.needAddressBody" : "orgs.ed.needAddressAsk",
        )}
      </p>
      {canEditProfile ? (
        <Link
          href={`/${slug}/profile?next=event#address`}
          className={`${primaryButton} mt-5`}
        >
          {t("orgs.ed.needAddressCta")}
        </Link>
      ) : null}
    </Card>
  );
}
