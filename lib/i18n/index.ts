import { en } from "@/lib/i18n/en";
import { es, type MessageKey } from "@/lib/i18n/es";

export type Locale = "es" | "en";
export const LOCALES: Locale[] = ["es", "en"];
export const DEFAULT_LOCALE: Locale = "es";
export const LOCALE_COOKIE = "paryup_lang";

export type { MessageKey };

const dictionaries: Record<Locale, Record<string, string>> = { es, en };

export function normalizeLocale(
  value: string | null | undefined,
): Locale | null {
  const text = value?.trim().toLowerCase();
  if (!text) return null;
  if (text === "es" || text.startsWith("es-")) return "es";
  if (text === "en" || text.startsWith("en-")) return "en";
  return null;
}

/** La cookie manda; sin ella se usa el idioma del navegador (inglés si es `en*`, si no español). */
export function detectLocale(
  cookie: string | null | undefined,
  browser: string | null | undefined,
): Locale {
  return normalizeLocale(cookie) ?? normalizeLocale(browser) ?? DEFAULT_LOCALE;
}

export const LOCALE_PENDING_ATTRIBUTE = "data-locale-pending";

export const LOCALE_BOOT_SCRIPT = `(function(){try{
var m=document.cookie.match(/(?:^|; )${LOCALE_COOKIE}=([^;]*)/);
var n=function(v){v=(v||"").trim().toLowerCase();return /^es(-|$)/.test(v)?"es":/^en(-|$)/.test(v)?"en":null};
var l=n(m&&decodeURIComponent(m[1]))||n(navigator.language)||"${DEFAULT_LOCALE}";
if(l==="${DEFAULT_LOCALE}")return;
var h=document.documentElement;h.lang=l;h.setAttribute("${LOCALE_PENDING_ATTRIBUTE}","");
setTimeout(function(){h.removeAttribute("${LOCALE_PENDING_ATTRIBUTE}")},3000);
}catch(e){}})()`;

export function localeCookieDomain(hostname: string): string | null {
  const main = hostname.toLowerCase().replace(/^(www|backstage)\./, "");
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(main) &&
    !main.endsWith(".localhost")
    ? main
    : null;
}

export type Params = Record<string, string | number>;

/** Texto traducido; `{nombre}` se sustituye por `params.nombre`. Si falta, cae al español. */
export function translate(
  locale: Locale,
  key: string,
  params?: Params,
): string {
  const template = dictionaries[locale][key] ?? dictionaries.es[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** BCP 47 para `Intl` (fechas, números). */
export const intlLocale = (locale: Locale) =>
  locale === "en" ? "en-GB" : "es-ES";
