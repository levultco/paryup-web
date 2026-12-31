import { describe, expect, test } from "bun:test";
import { inviteStoreUrl } from "./content";

const stores = {
  ios: "https://apps.apple.com/app/id1",
  android: "https://play.google.com/store/apps/details?id=com.deiividd.paryup",
};

describe("inviteStoreUrl", () => {
  test("Google Play recibe el código en el referrer", () => {
    const url = new URL(inviteStoreUrl("Android 16", "AB2C9XYZ", stores)!);
    expect(url.searchParams.get("id")).toBe("com.deiividd.paryup");
    expect(url.searchParams.get("referrer")).toBe("invite=AB2C9XYZ");
  });

  test("la App Store va sin código, y sin tienda no hay enlace", () => {
    expect(inviteStoreUrl("iPhone", "AB2C9XYZ", stores)).toBe(stores.ios);
    expect(inviteStoreUrl("Macintosh", "AB2C9XYZ", stores)).toBeNull();
    expect(
      inviteStoreUrl("iPhone", null, { ios: "#", android: "#" }),
    ).toBeNull();
  });
});
