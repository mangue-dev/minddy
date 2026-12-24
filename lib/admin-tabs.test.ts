import { describe, expect, it } from "vitest";

import { ADMIN_SECTIONS } from "./admin-sections";
import {
  adminSectionVisible,
  giftSectionVisible,
  instanceFeatureOrder,
  movedToVariablesTab,
  resolveAdminTab,
  themeCapabilities,
  visibleAdminTabs,
} from "./admin-tabs";

describe("visibleAdminTabs", () => {
  it("shows every tab while the capabilities are unknown", () => {
    expect(visibleAdminTabs(null)).toEqual(["accounts", "costs", "ai", "instance", "variables"]);
  });

  it("keeps costs when OpenRouter is linked", () => {
    expect(visibleAdminTabs(true)).toContain("costs");
  });

  it("drops the costs tab without an OpenRouter key", () => {
    expect(visibleAdminTabs(false)).toEqual(["accounts", "ai", "instance", "variables"]);
  });
});

describe("the model roles of the AI tab (MIN-1297)", () => {
  const visible = (id: string, instance: { cloud: boolean; sharedAi: boolean | null }) =>
    adminSectionVisible({ id, tab: "ai" }, visibleAdminTabs(instance.sharedAi, instance.cloud), instance);

  it("lead nowhere on a self-hosted instance until it has a provider", () => {
    const without = { cloud: false, sharedAi: false };
    const roles = [
      ADMIN_SECTIONS.modelsAssistant, ADMIN_SECTIONS.modelsEmbeddings,
      ADMIN_SECTIONS.modelsVoice, ADMIN_SECTIONS.modelsDecision,
    ];
    expect(roles.filter((id) => visible(id, without))).toEqual([]);
    expect(roles.filter((id) => visible(id, { cloud: false, sharedAi: true }))).toEqual(roles);
    expect(roles.filter((id) => visible(id, { cloud: false, sharedAi: null }))).toEqual(roles);
    // What still works without one: adding it, and the members' own keys.
    expect(visible(ADMIN_SECTIONS.modelsByok, without)).toBe(true);
    expect(visible("ai-providers", without)).toBe(true);
  });

  it("stay on minddy Cloud", () => {
    expect(visible(ADMIN_SECTIONS.modelsAssistant, { cloud: true, sharedAi: false })).toBe(true);
  });
});

describe("Instance and Variables tabs (MIN-847, MIN-1146, MIN-1185)", () => {
  it("always shows the Instance tab, and the Variables tab on a self-hosted instance", () => {
    expect(visibleAdminTabs(true, false)).toEqual(["accounts", "costs", "ai", "instance", "variables"]);
    expect(visibleAdminTabs(true, true)).toEqual(["accounts", "costs", "ai", "instance"]);
  });

  it("shows the Variables tab on minddy Cloud once its file turns editing on (MIN-654)", () => {
    expect(visibleAdminTabs(true, true, true)).toEqual(["accounts", "costs", "ai", "instance", "variables"]);
    const variables = { id: "instance-variables", tab: "variables" as const };
    expect(adminSectionVisible(variables, visibleAdminTabs(true, true, true), { cloud: true, sharedAi: true })).toBe(true);
  });

  it("lists the variables section on a self-hosted instance, overrides on or off", () => {
    const variables = { id: "instance-variables", tab: "variables" as const };
    expect(adminSectionVisible(variables, visibleAdminTabs(true, false), { cloud: false, sharedAi: true })).toBe(true);
    expect(adminSectionVisible(variables, visibleAdminTabs(true, true), { cloud: true, sharedAi: true })).toBe(false);
    expect(adminSectionVisible({ id: "costs-summary", tab: "costs" }, visibleAdminTabs(false), { cloud: false, sharedAi: true })).toBe(false);
  });

  it("keeps the health but not the server operations on minddy Cloud", () => {
    const tabs = visibleAdminTabs(true, true);
    const cloud = { cloud: true, sharedAi: true };
    expect(adminSectionVisible({ id: "instance-health", tab: "instance" }, tabs, cloud)).toBe(true);
    expect(adminSectionVisible({ id: "instance-backups", tab: "instance" }, tabs, cloud)).toBe(false);
    expect(adminSectionVisible({ id: "instance-maintenance", tab: "instance" }, tabs, cloud)).toBe(false);
    expect(adminSectionVisible({ id: "instance-backups", tab: "instance" }, tabs, { cloud: false, sharedAi: true })).toBe(true);
  });

  it("sends a link to the variables of the Instance tab to the Variables tab", () => {
    expect(movedToVariablesTab("instance", "#instance-variables")).toBe(true);
    expect(movedToVariablesTab("instance", "#instance-variable-GITHUB_APP_ID")).toBe(true);
    expect(movedToVariablesTab("instance", "#instance-backups")).toBe(false);
    expect(movedToVariablesTab("instance", "")).toBe(false);
    expect(movedToVariablesTab("variables", "#instance-variables")).toBe(false);
  });

  it("names the group of the Variables tab that turns each feature on", () => {
    expect(themeCapabilities("email")).toEqual(["authEmail", "transactionalEmail"]);
    expect(themeCapabilities("forges")).toEqual(["github", "gitlab"]);
    expect(themeCapabilities("ai")).toEqual(["instanceAi"]);
    expect(themeCapabilities("site")).toEqual([]);
  });
});

describe("resolveAdminTab (MIN-829)", () => {
  it("sends the spend-guard notification's finances tab to costs", () => {
    expect(resolveAdminTab("finances")).toBe("costs");
  });

  it("sends the former overview and users tabs to accounts", () => {
    expect(resolveAdminTab("overview")).toBe("accounts");
    expect(resolveAdminTab("users")).toBe("accounts");
  });

  it("keeps current tabs and ignores unknown values", () => {
    expect(resolveAdminTab("ai")).toBe("ai");
    // The Models tab of earlier releases (MIN-852).
    expect(resolveAdminTab("models")).toBe("ai");
    expect(resolveAdminTab("billing")).toBeNull();
    expect(resolveAdminTab(null)).toBeNull();
  });
});

describe("giftSectionVisible", () => {
  it("stays visible while billing state is unknown", () => {
    expect(giftSectionVisible(null, false)).toBe(true);
  });

  it("follows the billing capability", () => {
    expect(giftSectionVisible(true, false)).toBe(true);
    expect(giftSectionVisible(false, false)).toBe(false);
  });

  it("always stays for an override in progress", () => {
    expect(giftSectionVisible(false, true)).toBe(true);
  });
});

describe("instanceFeatureOrder (MIN-1151)", () => {
  it("lists minddy Cloud's own features on Cloud, never the instance AI", () => {
    const cloud = instanceFeatureOrder(true);
    expect(cloud).toEqual(expect.arrayContaining(["managedAi", "managedBilling", "apns", "wns"]));
    expect(cloud).not.toContain("instanceAi");
  });

  it("lists only what a self-hosted instance can turn on", () => {
    const selfHosted = instanceFeatureOrder(false);
    expect(selfHosted).toContain("instanceAi");
    for (const id of ["managedAi", "managedBilling", "apns", "wns"]) expect(selfHosted).not.toContain(id);
  });
});
