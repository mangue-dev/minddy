import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: { admin: { getUserById: async () => ({
      data: { user: { id: "user-1", email: "u@example.test", user_metadata: {} } }, error: null,
    }) } },
  }),
}));

const { CHANGEABLE_ACCOUNT_SETTINGS, getAccountSettings } = await import("./account-settings");
const { IMPORTABLE_ACCOUNT_SETTINGS, SKIPPED_ACCOUNT_SETTINGS } = await import("./account-importable-settings");
const { NOTIFICATION_CATEGORIES, NOTIFICATION_CATEGORY_META_KEYS } = await import("@/lib/notification-prefs");
const { PRODUCT_EMAIL_CATEGORIES, PRODUCT_EMAIL_CATEGORY_META_KEYS } = await import("@/lib/product-email-prefs");

const importable = new Set(IMPORTABLE_ACCOUNT_SETTINGS.map((setting) => setting.key));

describe("settings the account import restores (MIN-1124)", () => {
  it("lists each key once, with a reason for every deliberate skip", () => {
    expect(importable.size).toBe(IMPORTABLE_ACCOUNT_SETTINGS.length);
    for (const [key, reason] of Object.entries(SKIPPED_ACCOUNT_SETTINGS)) {
      expect(importable.has(key), key).toBe(false);
      expect(reason.length, key).toBeGreaterThan(10);
    }
  });

  it("restores or deliberately skips every key the settings editor accepts", () => {
    const unaccounted = CHANGEABLE_ACCOUNT_SETTINGS.filter(
      (key) => !importable.has(key) && !(key in SKIPPED_ACCOUNT_SETTINGS),
    );
    expect(unaccounted, "restore these in IMPORTABLE_ACCOUNT_SETTINGS or list them in SKIPPED_ACCOUNT_SETTINGS with a reason")
      .toEqual([]);
  });

  it("covers every setting the account editor exposes", async () => {
    const read = await getAccountSettings({ userId: "user-1" });
    if (!read.ok) throw new Error(read.error);
    const settings = read.settings as unknown as Record<string, unknown>;

    // Settings the editor groups under one object are one meta key each.
    const groups: Record<string, string[]> = {
      cycles: [
        "cycles_enabled", "cycle_duration_weeks", "cycle_start_dow", "cycle_intensity",
        "cycle_upcoming_count", "cycle_auto_capture_started", "cycle_auto_capture_completed",
      ],
      notifications: NOTIFICATION_CATEGORIES.map((category) => NOTIFICATION_CATEGORY_META_KEYS[category]),
      emails: PRODUCT_EMAIL_CATEGORIES.map((category) => PRODUCT_EMAIL_CATEGORY_META_KEYS[category]),
    };
    expect(Object.keys(settings.cycles as object)).toHaveLength(groups.cycles.length);
    expect(Object.keys(settings.notifications as object)).toHaveLength(groups.notifications.length);
    expect(Object.keys(settings.emails as object)).toHaveLength(groups.emails.length);

    const unaccounted: string[] = [];
    for (const key of Object.keys(settings)) {
      const keys = groups[key] ?? [key];
      for (const metaKey of keys) {
        if (!importable.has(metaKey) && !(metaKey in SKIPPED_ACCOUNT_SETTINGS)) unaccounted.push(metaKey);
      }
    }
    expect(unaccounted, "restore these in IMPORTABLE_ACCOUNT_SETTINGS or list them in SKIPPED_ACCOUNT_SETTINGS with a reason")
      .toEqual([]);
  });
});
