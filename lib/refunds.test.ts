import { describe, expect, test } from "bun:test";
import {
  refundErrorKey,
  resolveRefundPath,
  selectedRefundAmount,
} from "./refunds";

describe("rutas de reembolsos", () => {
  test("traduce solo las operaciones permitidas", () => {
    expect(resolveRefundPath("GET", "")).toBe("/org/refunds");
    expect(resolveRefundPath("POST", "r1/approve")).toBe(
      "/org/refunds/r1/approve",
    );
    expect(resolveRefundPath("POST", "orders/o1")).toBe(
      "/org/orders/o1/refunds",
    );
    expect(resolveRefundPath("POST", "events/e1/cancel")).toBe(
      "/org/events/e1/cancel-with-refunds",
    );
  });

  test("rechaza métodos, acciones y rutas ajenas", () => {
    expect(resolveRefundPath("POST", "")).toBeNull();
    expect(resolveRefundPath("GET", "r1/approve")).toBeNull();
    expect(resolveRefundPath("POST", "r1/delete")).toBeNull();
    expect(resolveRefundPath("GET", "orders/../admin")).toBeNull();
    expect(resolveRefundPath("DELETE", "r1")).toBeNull();
  });
});

test("el importe solo suma las entradas elegidas y la comisión si se incluye", () => {
  const ticket = (id: string) => ({
    id,
    name: "General",
    status: "ACTIVE" as const,
    ticketAmount: 1000,
    feeAmount: 70,
    refundable: true,
  });
  const options = { tickets: [ticket("a"), ticket("b"), ticket("c")] };
  expect(selectedRefundAmount(options, ["a", "c"], false)).toBe(2000);
  expect(selectedRefundAmount(options, ["a", "c"], true)).toBe(2140);
  expect(selectedRefundAmount(options, [], true)).toBe(0);
});

test("los errores conocidos tienen su propio mensaje", () => {
  const error = (status: number, code?: string) =>
    refundErrorKey({ ok: false, status, data: code ? { code } : null });
  expect(error(409, "REFUND_TOTAL_CHANGED")).toBe("orgs.rf.err.total");
  expect(error(403)).toBe("orgs.ev.err.forbidden");
  expect(error(500, "OTRO")).toBe("orgs.ev.err.generic");
});
