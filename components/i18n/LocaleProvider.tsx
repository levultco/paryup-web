"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_PENDING_ATTRIBUTE,
  detectLocale,
  localeCookieDomain,
  translate,
  type Locale,
  type Params,
} from "@/lib/i18n";

type I18nValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Params) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function readCookie() {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

const readLocale = (): Locale => detectLocale(readCookie(), navigator.language);

export function LocaleProvider({ children }: { children: ReactNode }) {
  // El servidor y la primera pasada de hidratación usan español; después pasa al idioma real.
  // LOCALE_BOOT_SCRIPT oculta la página hasta ese cambio si el idioma no es español.
  const locale = useSyncExternalStore(
    subscribe,
    readLocale,
    () => DEFAULT_LOCALE,
  );

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    if (locale === readLocale()) {
      document.documentElement.removeAttribute(LOCALE_PENDING_ATTRIBUTE);
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    const cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    const domain = localeCookieDomain(window.location.hostname);
    if (domain) {
      document.cookie = `${LOCALE_COOKIE}=; path=/; max-age=0`;
      document.cookie = `${cookie}; domain=${domain}`;
    }
    if (readCookie() !== next) document.cookie = cookie;
    listeners.forEach((listener) => listener());
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      setLocale,
      t: (key, params) => translate(locale, key, params),
    }),
    [locale, setLocale],
  );

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within LocaleProvider");
  return ctx;
}
