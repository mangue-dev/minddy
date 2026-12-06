import { describe, expect, it } from "vitest";
import { accountAppearanceChange, readAccountAppearance } from "./account-appearance-sync";

describe("accountAppearanceChange", () => {
  const seen = readAccountAppearance({ theme: "dark", theme_dark: "nord-dark" });

  it("reports nothing when the account has not moved", () => {
    const change = accountAppearanceChange(seen, { theme: "dark", theme_dark: "nord-dark", locale: "fr" });
    expect(change.theme).toBeNull();
    expect(change.appearance).toBeNull();
  });

  it("reports the mode and the palettes that moved", () => {
    const change = accountAppearanceChange(seen, { theme: "light", theme_dark: "nord-dark", theme_transparency: false });
    expect(change.theme).toBe("light");
    expect(change.appearance).toEqual({ light: "minddy-light", dark: "nord-dark", transparency: false });
    expect(change.seen.theme).toBe("light");
  });

  it("never invents a mode for an account that lost or never had one", () => {
    const change = accountAppearanceChange(seen, { theme: "sepia", theme_dark: "nord-dark" });
    expect(change.theme).toBeNull();
    expect(change.seen.theme).toBeNull();
  });
});
