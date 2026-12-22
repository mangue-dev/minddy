import { describe, expect, it } from "vitest";
import {
  PROJECT_SETTINGS_TAB_ALIASES,
  canOpenProjectSettingsTab,
  isSettingsTabShown,
  projectSectionAudience,
  type ProjectSettingsTab,
} from "./settings-sections";

const PROJECT_TABS: ProjectSettingsTab[] = [
  "general",
  "categories",
  "members",
  "recurrences",
  "smart-fill",
  "feedback",
  "git",
  "import",
  "integrations",
  "shares",
];

describe("project settings access (MIN-962)", () => {
  it("opens every tab to the owner", () => {
    expect(PROJECT_TABS.filter((tab) => canOpenProjectSettingsTab(tab, true))).toEqual(
      PROJECT_TABS,
    );
  });

  it("leaves members and readers the General and Members tabs only", () => {
    expect(PROJECT_TABS.filter((tab) => canOpenProjectSettingsTab(tab, false))).toEqual([
      "general",
      "members",
    ]);
  });

  it("reserves sections on owner-only tabs to the owner in search", () => {
    expect(projectSectionAudience("categories", undefined)).toBe("owner");
    expect(projectSectionAudience("integrations", undefined)).toBe("owner");
    expect(projectSectionAudience("members", undefined)).toBeUndefined();
    expect(projectSectionAudience("general", undefined)).toBeUndefined();
  });

  it("keeps an explicit audience, such as Leave for members", () => {
    expect(projectSectionAudience("general", "member")).toBe("member");
  });
});

describe("the project Smart Fill tab (MIN-1251)", () => {
  it("opens for links to the two tabs it replaced", () => {
    expect(PROJECT_SETTINGS_TAB_ALIASES["smart-assign"]).toBe("smart-fill");
    expect(PROJECT_SETTINGS_TAB_ALIASES["ai-instructions"]).toBe("smart-fill");
  });
});

describe("AI settings tabs without AI (MIN-851)", () => {
  it("hides the tabs of AI features from an account without AI", () => {
    for (const tab of ["smart-fill", "numo"] as const) {
      expect(isSettingsTabShown(tab, false)).toBe(false);
      expect(isSettingsTabShown(tab, true)).toBe(true);
    }
  });

  it("keeps the AI tab itself, where a key is added", () => {
    expect(isSettingsTabShown("ai", false)).toBe(true);
    expect(isSettingsTabShown("general", false)).toBe(true);
  });
});
