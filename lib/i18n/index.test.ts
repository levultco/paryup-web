import { describe, expect, test } from "bun:test";
import {
  detectLocale,
  LOCALE_BOOT_SCRIPT,
  LOCALE_PENDING_ATTRIBUTE,
  localeCookieDomain,
} from "./index";

function boot(cookie: string, language: string | undefined) {
  const attributes = new Set<string>();
  const timers: (() => void)[] = [];
  const html = {
    lang: "es",
    setAttribute: (name: string) => attributes.add(name),
    removeAttribute: (name: string) => attributes.delete(name),
  };
  new Function("document", "navigator", "setTimeout", LOCALE_BOOT_SCRIPT)(
    { cookie, documentElement: html },
    { language },
    (run: () => void) => timers.push(run),
  );
  return { html, attributes, timers };
}

describe("idioma antes de pintar", () => {
  test("coincide siempre con el idioma que usará la página", () => {
    for (const cookie of [null, "es", "en", "EN-gb", "fr", ""]) {
      for (const language of [
        "es-ES",
        "en-US",
        "en",
        "fr-FR",
        "est",
        undefined,
      ]) {
        const expected = detectLocale(cookie, language);
        const { html, attributes } = boot(
          cookie === null ? "otra=1" : `otra=1; paryup_lang=${cookie}`,
          language,
        );
        expect(html.lang).toBe(expected);
        expect(attributes.has(LOCALE_PENDING_ATTRIBUTE)).toBe(
          expected !== "es",
        );
      }
    }
  });

  test("si la página no llega a arrancar, se muestra igualmente", () => {
    const { attributes, timers } = boot("", "en-US");
    timers.forEach((run) => run());
    expect(attributes.size).toBe(0);
  });
});

test("el idioma elegido se comparte entre la web y Backstage", () => {
  expect(localeCookieDomain("paryup.com")).toBe("paryup.com");
  expect(localeCookieDomain("www.paryup.com")).toBe("paryup.com");
  expect(localeCookieDomain("backstage.paryup.com")).toBe("paryup.com");
  for (const host of ["localhost", "backstage.localhost", "127.0.0.1"]) {
    expect(localeCookieDomain(host)).toBeNull();
  }
});
