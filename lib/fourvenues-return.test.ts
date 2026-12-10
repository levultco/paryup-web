import { describe, expect, test } from "bun:test";
import { appReturnUrl, keepPolling, returnCopy } from "./fourvenues-return";

describe("vuelta de la pasarela de Fourvenues (web)", () => {
  test("a la app vuelve solo el id del pedido, nunca el token", () => {
    expect(appReturnUrl("cmwfdhl3w000181kpri2xzzrn")).toBe("paryup://checkout/fourvenues/return?o=cmwfdhl3w000181kpri2xzzrn");
    expect(appReturnUrl("<x>")).toBe("paryup://checkout/fourvenues/return");
    expect(appReturnUrl(null)).toBe("paryup://checkout/fourvenues/return");
  });
  test("se sigue preguntando solo mientras no hay resultado", () => {
    expect(keepPolling(null)).toBe(true);
    expect(keepPolling("PROCESSING")).toBe(true);
    for (const s of ["CONFIRMED", "ACTION_REQUIRED", "EXPIRED", "FAILED"] as const) expect(keepPolling(s)).toBe(false);
  });
  test("volver no se presenta como pago confirmado", () => {
    expect(returnCopy("es").title.PROCESSING).toBe("Pago en proceso");
    expect(returnCopy("es").body.PROCESSING).toMatch(/no confirma el pago/);
    expect(returnCopy("en").body.PROCESSING).toMatch(/doesn't confirm the payment/);
  });

  test("una reserva con depósito no usa textos de entradas ni afirma que no hubo cobro", () => {
    const copy = returnCopy("es", "b_abc");
    expect(copy.title.CONFIRMED).toBe("¡Reserva confirmada!");
    expect(Object.values(copy.body).join(" ")).not.toMatch(/entrada|No se te ha cobrado/i);
    expect(returnCopy("es", "abc").body.CONFIRMED).toMatch(/entradas/);
  });
});
