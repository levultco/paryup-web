"use client";

import { ChevronsUpDown, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ComponentType, SVGProps } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { UserAvatar } from "@/components/common/UserAvatar";
import {
  ArrowRightUpIcon,
  LoginIcon,
  TicketIcon,
  UserCircleIcon,
} from "@/components/icons/solar";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { APPLE_EASE, Segmented } from "@/components/organizations/promoters-ui";
import type { Locale } from "@/lib/i18n";
import { mainSiteUrl } from "@/lib/site-urls";

const row =
  "flex w-full items-center gap-3 rounded-[12px] px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-fill-2 focus-visible:bg-fill-2 active:bg-fill-3";

function MenuLink({
  path,
  Icon,
  label,
}: {
  path: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
}) {
  return (
    <a href={mainSiteUrl(path)} className={row}>
      <Icon aria-hidden className="h-[18px] w-[18px] shrink-0 text-ink-2" />
      {label}
    </a>
  );
}

export function AccountMenu({ variant }: { variant: "sidebar" | "bar" }) {
  const { user, status, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId || !open) return;
    let active = true;
    fetch("/api/admin/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => active && setIsAdmin(data?.admin === true))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userId, open]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => setShown(true));
    const close = () => {
      setShown(false);
      setOpen(false);
    };
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (status !== "authenticated" || !user) {
    return variant === "bar" ? (
      <span className="skeleton h-9 w-9 rounded-full" />
    ) : (
      <span className="skeleton h-[52px] w-full rounded-inset" />
    );
  }

  const sidebar = variant === "sidebar";
  const toggle = () => {
    setShown(false);
    setOpen((o) => !o);
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={t("header.userMenu")}
        onClick={toggle}
        className={
          sidebar
            ? `flex w-full items-center gap-3 rounded-inset p-2 text-left transition-colors hover:bg-fill-2 ${open ? "bg-fill-2" : ""}`
            : "block rounded-full transition-transform duration-100 active:scale-95"
        }
      >
        <span className="block h-9 w-9 shrink-0 overflow-hidden rounded-full bg-fill-2">
          <UserAvatar id={user.id} image={user.image} />
        </span>
        {sidebar ? (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-medium text-ink">
                {user.name}
              </span>
              <span className="mt-0.5 block truncate text-xs text-ink-3">
                {user.nickname ? `@${user.nickname}` : t("header.account")}
              </span>
            </span>
            <ChevronsUpDown
              aria-hidden
              strokeWidth={1.5}
              className="mr-1 h-4 w-4 shrink-0 text-ink-3"
            />
          </>
        ) : null}
      </button>
      {open ? (
        <div
          className={`bs-material absolute z-50 w-64 rounded-[20px] bg-elevated/90 p-1.5 shadow-pop backdrop-blur-xl backdrop-saturate-150 transition-[opacity,transform] duration-200 motion-reduce:transition-none ${
            sidebar
              ? "bottom-full left-0 mb-2 origin-bottom-left"
              : "right-0 top-full mt-2 origin-top-right"
          }`}
          style={{
            opacity: shown ? 1 : 0,
            transform: shown ? "none" : "scale(0.96)",
            transitionTimingFunction: APPLE_EASE,
          }}
        >
          <MenuLink
            path="/"
            Icon={ArrowRightUpIcon}
            label={t("orgs.account.site")}
          />
          <MenuLink
            path="/profile"
            Icon={UserCircleIcon}
            label={t("menu.profile")}
          />
          <MenuLink
            path="/tickets"
            Icon={TicketIcon}
            label={t("menu.tickets")}
          />
          {isAdmin ? (
            <MenuLink
              path="/admin/fourvenues"
              Icon={(props) => <ShieldCheck strokeWidth={1.5} {...props} />}
              label={t("menu.admin")}
            />
          ) : null}
          <div className="my-1.5 flex items-center justify-between gap-3 border-y border-hairline px-3 py-2.5">
            <span className="text-sm text-ink-2">{t("header.language")}</span>
            <Segmented
              label={t("header.language")}
              value={locale}
              onChange={(next: Locale) => setLocale(next)}
              options={[
                { value: "es", label: "ES" },
                { value: "en", label: "EN" },
              ]}
            />
          </div>
          <button type="button" className={row} onClick={() => void logout()}>
            <LoginIcon
              aria-hidden
              className="h-[18px] w-[18px] shrink-0 text-ink-2"
            />
            {t("menu.logout")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
