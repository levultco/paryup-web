import { describe, expect, test } from "bun:test";
import {
  messageTypeNote,
  personLabel,
  resolveModerationPath,
} from "./moderation";

describe("rutas de denuncias y soporte", () => {
  test("solo deja pasar las que usa el panel", () => {
    expect(resolveModerationPath("GET", "reports")).toBe("/admin/reports");
    expect(resolveModerationPath("POST", "reports/r1/open")).toBe(
      "/admin/reports/r1/open",
    );
    expect(resolveModerationPath("POST", "reports/r1/status")).toBe(
      "/admin/reports/r1/status",
    );
    expect(resolveModerationPath("GET", "messages")).toBe(
      "/admin/support/messages",
    );
    expect(resolveModerationPath("POST", "messages/s1/status")).toBe(
      "/admin/support/messages/s1/status",
    );
  });

  test("leer una denuncia nunca es un GET, y nada se sale de su ruta", () => {
    for (const [method, path] of [
      ["GET", "reports/r1/open"],
      ["GET", "reports/r1"],
      ["DELETE", "reports"],
      ["POST", "reports"],
      ["POST", "reports/../users/status"],
      ["POST", "messages/s1/delete"],
    ]) {
      expect(resolveModerationPath(method, path)).toBeNull();
    }
  });
});

test("cuentas borradas y mensajes sin copia se explican", () => {
  expect(personLabel(null)).toBe("Cuenta borrada");
  expect(
    personLabel({ id: "u", name: "Ana", nickname: "ana", image: null }),
  ).toBe("@ana");
  expect(messageTypeNote("IMAGE")).toContain("no guarda una copia");
  expect(messageTypeNote("TEXT")).toBeNull();
});
