import { describe, expect, it } from "vitest";
import { updatePromptCopy, updatePromptChoice } from "./update-prompt";

describe("updatePromptCopy", () => {
  it("names the version about to be installed", () => {
    expect(updatePromptCopy("0.9.5").message).toContain("0.9.5");
  });

  it("puts the installation first, and postponing on Escape", () => {
    const copy = updatePromptCopy("1.0.0");
    expect(copy.buttons[copy.defaultId]).toBe("Install and Relaunch");
    expect(copy.buttons[copy.cancelId]).toBe("Later");
    // Escape should NEVER restart the app under someone's fingers.
    expect(copy.defaultId).not.toBe(copy.cancelId);
  });
});

describe("updatePromptChoice", () => {
  it("installs on the first button only", () => {
    expect(updatePromptChoice(0)).toBe("update");
  });

  it("skips the version on its own button only", () => {
    expect(updatePromptChoice(updatePromptCopy("1.0.0").buttons.indexOf("Skip This Version"))).toBe("skip");
  });

  it("postpones on anything else, a dialog closed without an answer included", () => {
    for (const response of [1, -1, 3]) expect(updatePromptChoice(response)).toBe("later");
  });
});
