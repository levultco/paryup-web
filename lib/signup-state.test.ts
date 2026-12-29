import { describe, expect, it } from "bun:test";
import {
  isAdult,
  isBasicProfileComplete,
  maskBirthDate,
  nextSignupStep,
  parseBirthDate,
} from "./signup-state";

describe("signup-state", () => {
  const at = "2026-01-01T00:00:00.000Z";
  it("perfil básico exige marca, nombre y usuario válidos", () => {
    expect(isBasicProfileComplete({ name: "Ana", nickname: "ana_1", basicProfileCompletedAt: at })).toBe(true);
    expect(isBasicProfileComplete({ name: "Ana", nickname: "ana_1", basicProfileCompletedAt: null })).toBe(false);
    expect(isBasicProfileComplete({ name: " ", nickname: "ana_1", basicProfileCompletedAt: at })).toBe(false);
    expect(isBasicProfileComplete({ name: "Ana", nickname: "a b", basicProfileCompletedAt: at })).toBe(false);
  });
  it("primero verifica el correo, después el perfil", () => {
    expect(nextSignupStep({ emailVerified: false, basicProfileComplete: false })).toBe("verify");
    expect(nextSignupStep({ emailVerified: true, basicProfileComplete: false })).toBe("profile");
    expect(nextSignupStep({ emailVerified: true, basicProfileComplete: true })).toBeNull();
  });
  it("da formato a la fecha y rechaza las imposibles", () => {
    expect(maskBirthDate("04051998")).toBe("04/05/1998");
    expect(maskBirthDate("0405")).toBe("04/05");
    expect(parseBirthDate("04/05/1998")).toBe("1998-05-04");
    expect(parseBirthDate("31/02/1998")).toBeNull();
    expect(parseBirthDate("04/05/0998")).toBeNull();
    expect(parseBirthDate("04/05")).toBeNull();
  });
  it("exige 18 años cumplidos", () => {
    const now = new Date("2026-12-28T12:00:00.000Z");
    expect(isAdult("2008-12-28", now)).toBe(true);
    expect(isAdult("2008-12-29", now)).toBe(false);
  });
});
