import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { defaultAvatarAccent, defaultAvatarUrl } from "./default-avatar";

test("a cada usuario le toca el mismo avatar que en la app", () => {
  expect(defaultAvatarUrl("90358afb-d116-41cb-ab59-5f4b0ec0c724")).toBe(
    "/avatars/user-19.webp",
  );
  expect(defaultAvatarUrl("8ad277e4a8cd496d8d55f972a105eef7")).toBe(
    "/avatars/user-21.webp",
  );
});

test("todos los avatares tienen imagen y color", () => {
  for (let i = 0; i < 200; i++) {
    expect(existsSync(`public${defaultAvatarUrl(`u${i}`)}`)).toBe(true);
    expect(defaultAvatarAccent(`u${i}`)).toMatch(/^#[0-9A-F]{6}$/i);
  }
});
