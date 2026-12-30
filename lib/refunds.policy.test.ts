import { describe, expect, test } from "bun:test";
import {
  canRefundTicket,
  type OrderRefundOptions,
  parsePolicyHours,
  resolveAdminRefundPath,
  resolveRefundPath,
} from "./refunds";

describe("política del organizador", () => {
  test("solo permite leerla y guardarla", () => {
    expect(resolveRefundPath("GET", "policy")).toBe("/org/refund-policy");
    expect(resolveRefundPath("POST", "policy")).toBe("/org/refund-policy");
    expect(resolveRefundPath("DELETE", "policy")).toBeNull();
  });

  test("el plazo son horas enteras de 0 a 90 días", () => {
    expect(parsePolicyHours("0")).toBe(0);
    expect(parsePolicyHours(" 48 ")).toBe(48);
    expect(parsePolicyHours("2160")).toBe(2160);
    for (const bad of ["", "-1", "1.5", "2161", "abc"]) {
      expect(parsePolicyHours(bad)).toBeNull();
    }
  });
});

describe("reembolso de un pedido por el equipo", () => {
  const ticket = (status: string, refundable = true) =>
    ({ id: "t", status, refundable }) as OrderRefundOptions["tickets"][number];
  const options = { usedTicketReasons: ["PLATFORM_FAULT" as const] };

  test("una entrada usada solo se devuelve por motivos que lo permiten", () => {
    expect(canRefundTicket(options, ticket("USED"), "PLATFORM_FAULT")).toBe(
      true,
    );
    expect(canRefundTicket(options, ticket("USED"), "PERSONAL")).toBe(false);
    expect(canRefundTicket(options, ticket("ACTIVE"), "PERSONAL")).toBe(true);
    expect(
      canRefundTicket(options, ticket("USED", false), "PLATFORM_FAULT"),
    ).toBe(false);
  });

  test("las rutas de administración son una lista cerrada", () => {
    expect(resolveAdminRefundPath("GET", "")).toBe("/admin/refunds");
    expect(resolveAdminRefundPath("POST", "r1/approve")).toBe(
      "/admin/refunds/r1/approve",
    );
    expect(resolveAdminRefundPath("POST", "orders/o1")).toBe(
      "/admin/refunds/orders/o1",
    );
    expect(resolveAdminRefundPath("GET", "claims")).toBe(
      "/admin/support/order-claims",
    );
    expect(resolveAdminRefundPath("POST", "claims/c1/status")).toBe(
      "/admin/support/order-claims/c1/status",
    );
    for (const [method, path] of [
      ["GET", "r1/approve"],
      ["POST", "r1/delete"],
      ["DELETE", "orders/o1"],
      ["GET", "orders/../users"],
      ["POST", "claims/c1"],
    ]) {
      expect(resolveAdminRefundPath(method, path)).toBeNull();
    }
  });
});
