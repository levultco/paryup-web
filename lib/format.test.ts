import { describe, expect, test } from "bun:test";
import { eventNightLabel } from "@/lib/format";

describe("noche de un evento", () => {
  test("a medianoche pertenece a la noche anterior", () => {
    expect(eventNightLabel("2027-01-02T23:00:00.000Z", 2027)).toBe(
      "noche del sábado 2 de enero",
    );
  });
  test("antes de medianoche conserva su día", () => {
    expect(eventNightLabel("2027-01-02T22:30:00.000Z", 2027)).toBe(
      "sábado 2 de enero",
    );
  });
});
