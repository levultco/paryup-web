import { describe, expect, it } from "bun:test";
import {
  backstageHostFor,
  isAdminPath,
  isBackstageHost,
  mainHostFor,
  panelCleanPath,
} from "./backstage-host";

describe("dirección del panel", () => {
  it.each([
    ["paryup.com", "backstage.paryup.com"],
    ["localhost:3001", "backstage.localhost:3001"],
    ["web-dev.paryup.com", "backstage-web-dev.paryup.com"],
  ])("%s <-> %s", (main, panel) => {
    expect(backstageHostFor(main)).toBe(panel);
    expect(mainHostFor(panel)).toBe(main);
    expect(isBackstageHost(panel)).toBe(true);
    expect(isBackstageHost(main)).toBe(false);
  });
  it("quita www", () => {
    expect(backstageHostFor("www.paryup.com")).toBe("backstage.paryup.com");
  });
});

describe("isAdminPath", () => {
  it("reconoce la administración y sus secciones", () => {
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/fourvenues")).toBe(true);
    expect(isAdminPath(panelCleanPath("/organizations/admin/refunds"))).toBe(true);
  });
  it("no confunde una sala que empieza igual", () => {
    expect(isAdminPath("/administradores")).toBe(false);
    expect(isAdminPath("//admin")).toBe(false);
    expect(isAdminPath("/mi-sala/admin")).toBe(false);
  });
});
