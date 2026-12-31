import { describe, expect, it } from "bun:test";
import { isAdminPath, panelCleanPath } from "./backstage-host";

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
