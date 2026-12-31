import { describe, expect, test } from "bun:test";
import {
  messageTypeNote,
  personLabel,
  resolveModerationPath,
  suspensionWarnings,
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
    expect(resolveModerationPath("POST", "reports/r1/suspend")).toBe(
      "/admin/reports/r1/suspend",
    );
    expect(resolveModerationPath("GET", "suspended")).toBe(
      "/admin/reports/suspended",
    );
    expect(resolveModerationPath("POST", "reports/suspended/u1/restore")).toBe(
      "/admin/reports/suspended/u1/restore",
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
      ["GET", "reports/r1/suspend"],
      ["POST", "suspended"],
      ["POST", "reports/suspended/../restore"],
    ]) {
      expect(resolveModerationPath(method, path)).toBeNull();
    }
  });
});

test("cuentas borradas, vídeos y consecuencias se explican", () => {
  expect(personLabel(null)).toBe("Cuenta borrada");
  expect(
    personLabel({ id: "u", name: "Ana", nickname: "ana", image: null }),
  ).toBe("@ana");
  expect(messageTypeNote("VIDEO")).toContain("No se puede ver");
  const account = { id: "u", admin: false, suspendedAt: null };
  expect(
    suspensionWarnings({ ...account, upcomingTickets: 0, organizations: 0 }),
  ).toEqual([]);
  expect(
    suspensionWarnings({ ...account, upcomingTickets: 2, organizations: 1 }),
  ).toEqual([
    "Tiene 2 entradas para próximos eventos y no podrá abrirlas en la app.",
    "Es dueño de 1 organización y no podrá gestionarla.",
  ]);
  expect(messageTypeNote("TEXT")).toBeNull();
});
