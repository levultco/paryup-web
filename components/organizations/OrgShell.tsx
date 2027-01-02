"use client";

import { ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  CalendarIcon,
  LayersIcon,
  PenIcon,
  SettingsIcon,
  SpeakerIcon,
  UndoIcon,
  UsersGroupIcon,
  WidgetIcon,
} from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { AccountMenu } from "@/components/organizations/AccountMenu";
import { BackstageMark } from "@/components/organizations/BackstageFrame";
import { FourvenuesNotice } from "@/components/organizations/FourvenuesNotice";
import { revealInScroller } from "@/components/organizations/promoters-ui";
import { OrgAvatar, OrgName } from "@/components/organizations/OrgAvatar";
import { useOrganizations } from "@/components/organizations/useOrganizations";
import {
  hasOrgAccess,
  type OrgCapabilities,
  type OrganizationContext,
  type OrganizationProfile,
} from "@/lib/organizations";
import { pillButton } from "@/components/organizations/ui";
import { ShellSkeletonView } from "@/components/organizations/skeletons";

type OrgValue = {
  slug: string;
  org: OrganizationProfile;
  role: OrganizationContext["role"];
  commercialMode: OrganizationContext["commercialMode"];
  fourvenuesLinkStatus: OrganizationContext["fourvenuesLinkStatus"];
  capabilities: OrgCapabilities;
  /** Permiso del rol ∩ capacidad de la modalidad (NATIVE / FOURVENUES). */
  can: (permission: string) => boolean;
  /** Aplica en local los campos guardados para que todas las secciones los vean. */
  patchOrg: (patch: Partial<OrganizationProfile>) => void;
  /** Relee permisos y modalidad (p. ej. al retirar la solicitud de Fourvenues). */
  reload: () => void;
};

const OrgContext = createContext<OrgValue | null>(null);

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error("useOrg must be used within OrgShell");
  return ctx;
}

const NAV: readonly {
  key: string;
  group: "activity" | "organization";
  segment: string;
  Icon: typeof UsersGroupIcon;
  permission?: string;
  /** Sección solo con esta capacidad (catálogo nativo no existe en FOURVENUES). */
  capability?: keyof OrgCapabilities;
}[] = [
  { key: "overview", group: "activity", segment: "", Icon: WidgetIcon },
  { key: "events", group: "activity", segment: "/events", Icon: CalendarIcon },
  {
    key: "catalog",
    group: "activity",
    segment: "/catalog",
    Icon: LayersIcon,
    capability: "nativeTicketing",
  },
  {
    key: "refunds",
    group: "activity",
    segment: "/refunds",
    Icon: UndoIcon,
    permission: "refunds:view",
  },
  { key: "profile", group: "organization", segment: "/profile", Icon: PenIcon },
  {
    key: "team",
    group: "organization",
    segment: "/team",
    Icon: UsersGroupIcon,
  },
  {
    key: "promoters",
    group: "organization",
    segment: "/promoters",
    Icon: SpeakerIcon,
    permission: "promoters:manage",
  },
  {
    key: "settings",
    group: "organization",
    segment: "/settings",
    Icon: SettingsIcon,
  },
];

export function OrgShell({
  slug,
  children,
}: {
  slug: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const mobileNav = useRef<HTMLElement>(null);
  const attachMobileNav = useCallback((node: HTMLElement | null) => {
    mobileNav.current = node;
    revealInScroller(node, "[aria-current=page]");
  }, []);
  useEffect(() => {
    revealInScroller(mobileNav.current, "[aria-current=page]");
  }, [pathname]);
  const { status } = useAuth();
  const { t } = useI18n();
  const access = useOrganizations();
  const [ctx, setCtx] = useState<OrganizationContext | null>(null);
  const [state, setState] = useState<"loading" | "notFound" | "error">(
    "loading",
  );
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (status === "unauthenticated") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCtx(null);
      router.replace("/login");
      return;
    }
    if (status !== "authenticated") return;

    let active = true;
    fetch(`/api/organizations/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) router.replace("/login");
        else if (res.status === 404) router.replace("/");
        else if (!res.ok) setState("error");
        else setCtx(await res.json());
      })
      .catch(() => active && setState("error"));
    return () => {
      active = false;
    };
  }, [status, slug, router, version]);

  // La solicitud la resuelve ParyUp desde otro sitio: al volver a la pestaña se comprueba.
  const waiting = ctx?.capabilities.channelPending === true;
  useEffect(() => {
    if (!waiting) return;
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [waiting, reload]);

  const patchOrg = useCallback((patch: Partial<OrganizationProfile>) => {
    setCtx((c) =>
      c ? { ...c, organization: { ...c.organization, ...patch } } : c,
    );
  }, []);

  // Aviso del plan Backstage: prueba en curso o modo limitado por impago.
  const planNotice = (() => {
    if (access.status !== "ready") return null;
    const m = access.organizations.find((o) => o.organization.slug === slug);
    if (m?.role !== "OWNER" && m?.role !== "MANAGER") return null;
    if (m?.backstagePlanStatus === "LIMITED") {
      return (
        <div className="mb-6 rounded-inset bg-negative-soft px-5 py-4 text-sm leading-6 text-ink-2">
          <p className="font-medium text-negative">Tu plan está en modo limitado</p>
          <p className="mt-1">
            No se pudo cobrar la suscripción. No puedes crear eventos nuevos ni
            usar promotores, pero tus datos y lo ya vendido siguen intactos.
            Actualiza tu método de pago para recuperar todo.
          </p>
        </div>
      );
    }
    if (m?.backstagePlanStatus === "TRIAL" && m.backstageTrialEndsAt) {
      const days = Math.max(
        0,
        Math.ceil(
          (new Date(m.backstageTrialEndsAt).getTime() - Date.now()) / 86_400_000,
        ),
      );
      // Durante la prueba el detalle vive en Ajustes; aquí solo avisa al propietario al final.
      if (m.role !== "OWNER" || days > 7) return null;
      return (
        <div className="mb-6 rounded-inset bg-fill-1 px-5 py-3 text-sm text-ink-2">
          Prueba de Backstage: te {days === 1 ? "queda 1 día" : `quedan ${days} días`}.
          Revisa tu suscripción en{" "}
          <Link href={`/${slug}/settings`} className="underline underline-offset-2 hover:text-ink">
            Ajustes
          </Link>
          .
        </div>
      );
    }
    return null;
  })();

  const value = useMemo<OrgValue | null>(
    () =>
      ctx
        ? {
            slug,
            org: ctx.organization,
            role: ctx.role,
            commercialMode: ctx.commercialMode,
            fourvenuesLinkStatus: ctx.fourvenuesLinkStatus,
            capabilities: ctx.capabilities,
            can: (p) => hasOrgAccess(ctx.permissions, ctx.capabilities, p),
            patchOrg,
            reload,
          }
        : null,
    [ctx, slug, patchOrg, reload],
  );

  if (!value) {
    if (state === "loading") return <ShellSkeletonView />;
    return (
      <div className="px-6 py-32 text-center">
        <p className="text-ink-2">
          {state === "notFound"
            ? t("orgs.panel.notFound")
            : t("orgs.loadError")}
        </p>
        <Link
          href="/?all=1"
          className={`${pillButton} mt-6`}
        >
          {t("orgs.title")}
        </Link>
      </div>
    );
  }

  const base = `/${slug}`;
  const isVisible = (n: (typeof NAV)[number]) =>
    (!n.permission || value.can(n.permission)) &&
    (!n.capability || value.capabilities[n.capability]);
  // En espera de Fourvenues, un enlace directo a una herramienta nativa explica por qué no está.
  const blocked =
    value.capabilities.channelPending &&
    (pathname.startsWith(`${base}/events/new`) ||
      NAV.some(
        (n) =>
          n.segment && pathname.startsWith(`${base}${n.segment}`) && !isVisible(n),
      ));
  const canSwitch =
    access.status === "ready" &&
    (access.organizations.length > 1 || access.canCreateOrganization);

  const items = NAV.filter(isVisible).map((n) => {
    const href = `${base}${n.segment}`;
    return {
      ...n,
      href,
      label: t(`orgs.nav.${n.key}`),
      active: n.segment === "" ? pathname === base : pathname.startsWith(href),
    };
  });
  const groups = (["activity", "organization"] as const).map((id) => ({
    id,
    items: items.filter((n) => n.group === id),
  }));
  const identity = (
    <>
      <OrgAvatar org={value.org} size={36} />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="flex text-sm font-semibold text-ink">
          <OrgName org={value.org} />
        </span>
        <span className="mt-0.5 block truncate text-xs text-ink-3">
          @{value.org.slug}
        </span>
      </span>
    </>
  );
  const switcher = canSwitch ? (
    <Link
      href="/?all=1"
      title={t("orgs.panel.switch")}
      aria-label={`${value.org.name}. ${t("orgs.panel.switch")}`}
      className="flex min-w-0 items-center gap-3 rounded-inset p-2 transition-colors hover:bg-fill-2 active:bg-fill-3 lg:bg-fill-1"
    >
      {identity}
      <ChevronsUpDown
        aria-hidden
        strokeWidth={1.5}
        className="mr-1 h-4 w-4 shrink-0 text-ink-3"
      />
    </Link>
  ) : (
    <div className="flex min-w-0 items-center gap-3 rounded-inset p-2 lg:bg-fill-1">
      {identity}
    </div>
  );

  return (
    <OrgContext value={value}>
      <div className="lg:flex">
        <aside className="sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] w-[264px] shrink-0 flex-col rounded-panel bg-sidebar p-3 shadow-card lg:flex">
          <Link href={base} className="mx-2 mb-4 mt-2 w-fit rounded-tile">
            <BackstageMark />
          </Link>
          {switcher}
          <nav
            aria-label={t("orgs.nav.label")}
            className="bs-scroll -mx-1 mt-5 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-1 pb-4"
          >
            {groups.map((g) => (
              <div key={g.id}>
                <p className="mb-1.5 px-3 text-xs font-medium text-ink-3">
                  {t(`orgs.nav.group.${g.id}`)}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {g.items.map(({ key, href, label, active, Icon }) => (
                    <li key={key}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`flex h-10 items-center gap-3 rounded-field px-3 text-sm transition-[background-color,color,box-shadow] duration-150 ${
                          active
                            ? "bg-selected font-medium text-ink shadow-thumb"
                            : "text-ink-2 hover:bg-fill-1 hover:text-ink active:bg-fill-2"
                        }`}
                      >
                        <Icon
                          aria-hidden
                          className={`h-[18px] w-[18px] shrink-0 ${active ? "text-accent-ink" : ""}`}
                        />
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="border-t border-hairline pt-2">
            <AccountMenu variant="sidebar" />
          </div>
        </aside>

        <div className="bs-material sticky top-0 z-40 border-b border-hairline bg-canvas/85 backdrop-blur-xl backdrop-saturate-150 lg:hidden">
          <div className="flex items-center justify-between gap-3 px-3 pt-2 sm:px-6">
            <div className="min-w-0">{switcher}</div>
            <AccountMenu variant="bar" />
          </div>
          <nav
            ref={attachMobileNav}
            aria-label={t("orgs.nav.label")}
            className="flex gap-1 overflow-x-auto px-3 pb-2.5 pt-2 [scrollbar-width:none] sm:px-6"
          >
            {items.map(({ key, href, label, active, Icon }) => (
              <Link
                key={key}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm transition-colors ${
                  active
                    ? "bg-selected font-medium text-ink shadow-thumb"
                    : "text-ink-2 active:bg-fill-2"
                }`}
              >
                <Icon
                  aria-hidden
                  className={`h-4 w-4 ${active ? "text-accent-ink" : ""}`}
                />
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <main className="min-w-0 flex-1 px-4 pb-24 pt-7 sm:px-6 lg:px-10 lg:pt-10 xl:px-12">
          <div className="mx-auto w-full max-w-[1240px]">
            {planNotice}
            {blocked ? <FourvenuesNotice kind="pending" /> : children}
          </div>
        </main>
      </div>
    </OrgContext>
  );
}
