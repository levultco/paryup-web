import Link from "next/link";
import type { ReactNode } from "react";
import { AccountMenu } from "@/components/organizations/AccountMenu";
import { ParyUpIsoIcon } from "@/public/icons/icons";

export function BackstageMark() {
  return (
    <span className="flex items-center gap-2.5">
      <ParyUpIsoIcon aria-hidden className="h-[22px] w-auto text-ink" />
      <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
        Backstage
      </span>
    </span>
  );
}

export function BackstageFrame({ children }: { children: ReactNode }) {
  return (
    <div className="bs-app min-h-dvh">
      <header className="flex h-[72px] items-center justify-between px-5 sm:px-8">
        <Link href="/?all=1" className="rounded-full">
          <BackstageMark />
        </Link>
        <AccountMenu variant="bar" />
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 pb-24 pt-8 sm:px-8 md:pt-16">
        {children}
      </main>
    </div>
  );
}
