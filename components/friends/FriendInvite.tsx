"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { UserAvatar } from "@/components/common/UserAvatar";
import { inviteStoreUrl } from "@/components/content";
import { useI18n } from "@/components/i18n/LocaleProvider";

const noSubscription = () => () => {};

export function FriendInvite({
  code,
  inviteCode,
  id,
  name,
  image,
  waitlist,
}: {
  code: string;
  /** Código de referido del enlace: se enseña para poder canjearlo a mano. */
  inviteCode: string | null;
  id: string;
  name: string;
  image: string | null;
  waitlist: boolean;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const store = useSyncExternalStore(
    noSubscription,
    () => inviteStoreUrl(navigator.userAgent, inviteCode),
    () => null,
  );

  const copyCode = async () => {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Sin permiso para copiar: el código sigue a la vista.
    }
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-24 text-center">
      <div className="size-28 overflow-hidden rounded-full">
        <UserAvatar id={id} image={image} />
      </div>
      <h1 className="font-display mt-7 max-w-md text-balance break-words text-3xl font-semibold sm:text-4xl">
        {t("friend.title", { name })}
      </h1>
      <p className="mt-3 max-w-sm text-pretty text-base text-white/60">
        {t(waitlist ? "friend.textWaitlist" : "friend.text")}
      </p>
      <div className="mt-9 flex w-full max-w-xs flex-col gap-3">
        <a
          href={`paryup://u/${code}${inviteCode ? `?invite=${inviteCode}` : ""}`}
          className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-sm font-semibold text-black transition hover:bg-white/90 active:scale-[0.97]"
        >
          {t("friend.open")}
        </a>
        {store && !waitlist ? (
          <a
            href={store}
            className="inline-flex h-12 items-center justify-center rounded-full bg-secondary px-7 text-sm font-semibold transition hover:bg-white/10 active:scale-[0.97]"
          >
            {t("friend.download")}
          </a>
        ) : (
          <Link
            href={waitlist ? "/waitlist" : "/"}
            className="inline-flex h-12 items-center justify-center rounded-full bg-secondary px-7 text-sm font-semibold transition hover:bg-white/10 active:scale-[0.97]"
          >
            {t(waitlist ? "friend.join" : "friend.discover")}
          </Link>
        )}
      </div>
      {inviteCode ? (
        <div className="mt-9 max-w-xs">
          <button
            type="button"
            onClick={() => void copyCode()}
            aria-label={t("friend.copyCode", { code: inviteCode })}
            className="font-display text-xl font-semibold tracking-[0.12em] transition hover:text-white/80"
          >
            {inviteCode}
          </button>
          <p aria-live="polite" className="mt-2 text-pretty text-sm text-white/60">
            {t(copied ? "friend.codeCopied" : "friend.codeHint")}
          </p>
        </div>
      ) : null}
    </main>
  );
}
