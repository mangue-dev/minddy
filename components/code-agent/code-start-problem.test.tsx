// @vitest-environment jsdom

import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeBridge: () => ({}) }));
vi.mock("@/lib/use-ai-availability", () => ({ useAiRoleAvailable: () => true }));
vi.mock("@/lib/desktop/use-window-material", () => ({ useDesktopWindowMaterial: () => ({ state: null }) }));
vi.mock("@/lib/runtime-config-provider", () => ({ useRuntimeConfig: () => ({ edition: "self-hosted" }) }));
vi.mock("@/lib/use-public-reachability", () => ({ useCanShareLinks: () => true }));
vi.mock("./code-folder-browser", () => ({ CodeFolderBrowser: () => null, useHereRepoFolderChooser: () => ({ browser: null }) }));

import { SETTINGS_SECTION_PARAM, SETTINGS_SECTIONS, useSettingsSections, type SettingsSection } from "@/lib/settings-sections";
import { CODE_AGENTS_SETTINGS_HREF, CodeStartProblem } from "./code-start-problem";

it("opens the settings on the tab that holds the code agents (MIN-1297)", () => {
  let sections: SettingsSection[] = [];
  function Probe() {
    sections = useSettingsSections();
    return null;
  }
  renderToStaticMarkup(<Probe />);
  const section = sections.find(({ id }) => id === SETTINGS_SECTIONS.accountCodeAgents)!;
  const link = new URL(CODE_AGENTS_SETTINGS_HREF, "https://minddy.test").searchParams;
  expect(link.get("tab")).toBe(section.tab);
  expect(link.get(SETTINGS_SECTION_PARAM)).toBe(section.id);
});

it("does not send the person to the settings for an added agent its conversation has lost (MIN-1281)", () => {
  const show = (opened: boolean) => renderToStaticMarkup(
    <CodeStartProblem reason="account_missing" cli="acp" agentName="Qwen" projectId={null} opened={opened} />,
  );
  expect(show(true)).toContain("addedAgentGone");
  expect(show(true)).not.toContain(CODE_AGENTS_SETTINGS_HREF.replaceAll("&", "&amp;"));
  expect(show(false)).toContain("accountMissing");
});
