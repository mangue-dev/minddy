import { describe, expect, it } from "vitest";

import {
  categoryOfNotification,
  categoryOfNotificationType,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_META_KEYS,
  resolveNotificationPrefs,
} from "./notification-prefs";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";

/**
 * The two contracts of an inbox toggle, neither of which is visible when trying
 * the app: the line must fall under the correct category, and the category must
 * have something to say on the screen.
 */

describe("categoryOfNotification", () => {
  it("files a ROUTINE notification under “routine”, whatever its type", () => {
    // A routine reports its run with the agent's types: on the type alone,
    // cutting “Routines” would miss the next morning's failure.
    expect(categoryOfNotification({ type: "agent_failed", routine_id: "r1" })).toBe("routine");
    expect(categoryOfNotification({ type: "agent_question", routine_id: "r1" })).toBe("routine");

    // The same type without a routine stays an agent notification.
    expect(categoryOfNotification({ type: "agent_failed" })).toBe("agent");
    expect(categoryOfNotification({ type: "agent_question", routine_id: null })).toBe("agent");
  });

  it("gives each pull request event a switch of its own (MIN-1341)", () => {
    const types = ["pr_opened", "pr_review_requested", "pr_approved", "pr_changes_requested", "pr_merged", "pr_checks_failed"] as const;
    for (const type of types) {
      const prefs = resolveNotificationPrefs({ [`notif_${type}`]: false });
      expect(types.filter((other) => !prefs[categoryOfNotificationType(other)!])).toEqual([type]);
    }
  });
});

describe("resolveNotificationPrefs", () => {
  it("tout est allumé sur un compte qui n'a rien touché", () => {
    const prefs = resolveNotificationPrefs(null);
    for (const category of NOTIFICATION_CATEGORIES) expect(prefs[category]).toBe(true);
  });

  it("seul un `false` explicite coupe, et il ne coupe que sa catégorie", () => {
    const prefs = resolveNotificationPrefs({ notif_routine: false });
    expect(prefs.routine).toBe(false);
    expect(prefs.agent).toBe(true);
    expect(prefs.prOpened).toBe(true);
  });

  it("lets the former pull request switch decide for the events never set since (MIN-1341)", () => {
    const prefs = resolveNotificationPrefs({ notif_pull_request: false, notif_pr_checks_failed: true });
    expect([prefs.prOpened, prefs.prMerged, prefs.prChecksFailed, prefs.comment]).toEqual([false, false, true, true]);
  });
});

describe("chaque catégorie a de quoi s'afficher", () => {
  it("une clé de metadata, et un libellé + une description dans les deux langues", () => {
    for (const category of NOTIFICATION_CATEGORIES) {
      expect(NOTIFICATION_CATEGORY_META_KEYS[category]).toMatch(/^notif_/);
      for (const [locale, messages] of [
        ["en", en],
        ["fr", fr],
      ] as const) {
        const settings = messages.NotificationSettings as Record<string, string>;
        expect(settings[`${category}Label`], `${locale} ${category}Label`).toBeTruthy();
        expect(settings[`${category}Desc`], `${locale} ${category}Desc`).toBeTruthy();
      }
    }
  });
});

describe("Numo notes (MIN-914)", () => {
  it("fall under their own switch, even when they link to a routine", () => {
    expect(categoryOfNotification({ type: "numo_message", routine_id: "routine" }))
      .toBe("numo");
    expect(resolveNotificationPrefs({ notif_numo: false }).numo).toBe(false);
  });

  it("puts a backfill's grouped line under the assignment switch (MIN-903)", () => {
    expect(categoryOfNotification({ type: "smart_assign_batch" })).toBe("assigned");
  });
});
