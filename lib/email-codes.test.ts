import { describe, expect, test } from "bun:test";
import { cleanEmail, codeErrorFrom, visitorIpHeaders } from "./email-codes";

describe("códigos por correo", () => {
  test("cada fallo del backend tiene su explicación", () => {
    expect(codeErrorFrom(429, {})).toBe("wait");
    expect(codeErrorFrom(400, { message: "Código expirado." })).toBe("expired");
    expect(
      codeErrorFrom(400, {
        message: "Demasiados intentos. Pide un código nuevo.",
      }),
    ).toBe("attempts");
    expect(codeErrorFrom(400, { message: "Código inválido." })).toBe("invalid");
    expect(codeErrorFrom(500, null)).toBe("generic");
  });

  test("el correo se normaliza y la IP solo se toma de Cloudflare", () => {
    expect(cleanEmail("  Ana@Test.COM ")).toBe("ana@test.com");
    expect(cleanEmail(3)).toBe("");
    const request = (headers: Record<string, string>) =>
      new Request("https://paryup.com", { headers });
    expect(
      visitorIpHeaders(request({ "cf-connecting-ip": "8.8.8.8" })),
    ).toEqual({ "X-Forwarded-For": "8.8.8.8" });
    expect(visitorIpHeaders(request({ "x-forwarded-for": "1.1.1.1" }))).toEqual(
      {},
    );
  });
});
