import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const instance = vi.hoisted(() => ({ canShare: true }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeBridge: () => null }));
vi.mock("@/lib/use-ai-availability", () => ({ useAiRoleAvailable: () => true }));
vi.mock("@/lib/desktop/use-window-material", () => ({ useDesktopWindowMaterial: () => ({ state: null }) }));
vi.mock("@/lib/runtime-config-provider", () => ({ useRuntimeConfig: () => ({ edition: "self-hosted" }) }));
vi.mock("@/lib/use-public-reachability", () => ({ useCanShareLinks: () => instance.canShare }));

import {
  PROJECT_SETTINGS_TAB_ALIASES,
  canOpenProjectSettingsTab,
  isSettingsTabShown,
  projectSectionAudience,
  useSettingsSections,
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
  "code",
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

  it("leaves members and readers the General, Members and Code tabs only", () => {
    expect(PROJECT_TABS.filter((tab) => canOpenProjectSettingsTab(tab, false))).toEqual([
      "general",
      "members",
      "code",
    ]);
  });

  it("reserves sections on owner-only tabs to the owner in search", () => {
    expect(projectSectionAudience("categories", undefined)).toBe("owner");
    expect(projectSectionAudience("integrations", undefined)).toBe("owner");
    expect(projectSectionAudience("members", undefined)).toBeUndefined();
    expect(projectSectionAudience("general", undefined)).toBeUndefined();
    expect(projectSectionAudience("code", undefined)).toBeUndefined();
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

describe("search on an instance nobody else can open (MIN-1297)", () => {
  afterEach(() => { instance.canShare = true; });
  const ids = () => {
    let sections: string[] = [];
    renderToStaticMarkup(createElement(function Probe() {
      sections = useSettingsSections().map(({ id }) => id);
      return null;
    }));
    return sections;
  };

  it("lists the project's folder without a desktop app, for the folders of a runner (MIN-1321)", () => {
    expect(ids()).toContain("project-code-repo");
  });

  it("leaves out the sharing sections and keeps the feedback API", () => {
    expect(ids()).toEqual(expect.arrayContaining(["project-shares", "project-feedback-board"]));
    instance.canShare = false;
    const local = ids();
    expect(local).not.toContain("project-shares");
    expect(local).not.toContain("project-feedback-board");
    expect(local).toContain("project-feedback-api");
  });
});
