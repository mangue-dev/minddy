import { describe, expect, it } from "vitest";

import {
  manualDesktopUpdateMessage,
  supportsAutomaticDesktopUpdates,
} from "./update-platform";

describe("supportsAutomaticDesktopUpdates", () => {
  it("keeps the macOS updater enabled", () => {
    expect(supportsAutomaticDesktopUpdates({ platform: "darwin" })).toBe(true);
  });

  // The Linux updater checks only the feed's own digest (MIN-1106).
  it("leaves every Linux update, AppImage included, to the verified release", () => {
    expect(
      supportsAutomaticDesktopUpdates({ platform: "linux", appImagePath: "/opt/minddy.AppImage" })
    ).toBe(false);
    expect(supportsAutomaticDesktopUpdates({ platform: "linux" })).toBe(false);
  });

  it("leaves every Windows update to Microsoft Store", () => {
    expect(supportsAutomaticDesktopUpdates({ platform: "win32" })).toBe(false);
  });
});

describe("manualDesktopUpdateMessage", () => {
  it("explains the verified manual path for distro packages", () => {
    expect(manualDesktopUpdateMessage("linux")).toContain("GPG-verified");
    expect(manualDesktopUpdateMessage("darwin")).toBeNull();
  });

  it("names Microsoft Store as the update owner for Store packages", () => {
    expect(manualDesktopUpdateMessage("win32")).toContain("Microsoft Store");
  });
});
