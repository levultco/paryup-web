"use client";

import Link from "next/link";
import { UserAvatar } from "@/components/common/UserAvatar";
import { useI18n } from "@/components/i18n/LocaleProvider";

export function FriendInvite({
  code,
  id,
  name,
  image,
  waitlist,
}: {
  code: string;
  id: string;
  name: string;
  image: string | null;
  waitlist: boolean;
}) {
  const { t } = useI18n();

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
          href={`paryup://u/${code}`}
          className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-sm font-semibold text-black transition hover:bg-white/90 active:scale-[0.97]"
        >
          {t("friend.open")}
        </a>
        <Link
          href={waitlist ? "/waitlist" : "/"}
          className="inline-flex h-12 items-center justify-center rounded-full bg-secondary px-7 text-sm font-semibold transition hover:bg-white/10 active:scale-[0.97]"
        >
          {t(waitlist ? "friend.join" : "friend.discover")}
        </Link>
      </div>
    </main>
  );
}
