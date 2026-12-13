import { describe, expect, it } from "vitest";

import { adminSectionVisible, giftSectionVisible, instanceFeatureOrder, resolveAdminTab, visibleAdminTabs } from "./admin-tabs";

describe("visibleAdminTabs", () => {
  it("shows every tab while the capabilities are unknown", () => {
    expect(visibleAdminTabs(null)).toEqual(["accounts", "costs", "ai", "instance"]);
  });

  it("keeps costs when OpenRouter is linked", () => {
    expect(visibleAdminTabs(true)).toContain("costs");
  });

  it("drops the costs tab without an OpenRouter key", () => {
    expect(visibleAdminTabs(false)).toEqual(["accounts", "ai", "instance"]);
  });
});

describe("Instance tab (MIN-847, MIN-1146)", () => {
  it("always exists: it shows the instance's health", () => {
    expect(visibleAdminTabs(true)).toEqual(["accounts", "costs", "ai", "instance"]);
  });

  it("lists the variables section only where the environment file allows the overrides", () => {
    const tabs = visibleAdminTabs(true);
    const variables = { id: "instance-variables", tab: "instance" as const };
    const health = { id: "instance-health", tab: "instance" as const };
    const selfHosted = { overrides: false, cloud: false };
    expect(adminSectionVisible(variables, tabs, { overrides: true, cloud: false })).toBe(true);
    expect(adminSectionVisible(variables, tabs, selfHosted)).toBe(false);
    expect(adminSectionVisible(health, tabs, selfHosted)).toBe(true);
    expect(adminSectionVisible({ id: "costs-summary", tab: "costs" }, visibleAdminTabs(false), selfHosted)).toBe(false);
  });

  it("keeps the health but not the server operations on minddy Cloud", () => {
    const tabs = visibleAdminTabs(true);
    const cloud = { overrides: false, cloud: true };
    expect(adminSectionVisible({ id: "instance-health", tab: "instance" }, tabs, cloud)).toBe(true);
    expect(adminSectionVisible({ id: "instance-backups", tab: "instance" }, tabs, cloud)).toBe(false);
    expect(adminSectionVisible({ id: "instance-maintenance", tab: "instance" }, tabs, cloud)).toBe(false);
    expect(adminSectionVisible({ id: "instance-backups", tab: "instance" }, tabs, { overrides: false, cloud: false })).toBe(true);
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
