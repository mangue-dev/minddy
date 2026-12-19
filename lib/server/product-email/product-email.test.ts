import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTranslator } from "next-intl";

import en from "@/messages/en.json";
import fr from "@/messages/fr.json";

/**
 * Product email (MIN-1217): who may receive what, what the emails say, and
 * the unsubscribe token that turns one list off.
 */

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale: locale as never, messages: (locale === "fr" ? fr : en) as typeof en, namespace: namespace as never }),
}));
vi.mock("@/lib/server/app-origin", () => ({ oauthAppOrigin: () => "https://app.example.test" }));
vi.mock("@/lib/server/capabilities", () => ({ capability: () => ({ configured: true }) }));

const { resolveProductEmailPrefs } = await import("@/lib/product-email-prefs");
const { resolveProductEmailEnabled } = await import("@/lib/product-email-config");
const { mintUnsubscribeToken, verifyUnsubscribeToken } = await import("./unsubscribe-token");
const { onboardingPath, renderOnboardingEmail } = await import("./onboarding");
const { alertAllowed, renderUsageLimitEmail, ALERTS_QUIET_AFTER_SIGNUP_MS } = await import("./alerts");
const { announcementSchema, renderAnnouncementEmail } = await import("./announcements");

const USER = "3f2a9c81-0000-4000-8000-000000000001";
const PROJECT = "8b1e04aa-0000-4000-8000-000000000002";

beforeEach(() => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "a".repeat(64));
  vi.stubEnv("MINDDY_DATA_ROOT_KEY", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("product email preferences", () => {
  it("leaves every list on until the account turns one off", () => {
    expect(resolveProductEmailPrefs(undefined)).toEqual({ onboarding: true, alerts: true, announcements: true });
    expect(resolveProductEmailPrefs({ email_announcements: false, email_alerts: "no" }))
      .toEqual({ onboarding: true, alerts: true, announcements: false });
  });
});

describe("whether the instance sends product email", () => {
  it("needs application email and its own sender", () => {
    expect(resolveProductEmailEnabled({ EMAIL_PROVIDER: "resend" }, true)).toBe(false);
    expect(resolveProductEmailEnabled({ EMAIL_PROVIDER: "resend", PRODUCT_EMAIL_FROM: "minddy <hello@example.test>" }, false)).toBe(false);
    expect(resolveProductEmailEnabled({ EMAIL_PROVIDER: "resend", PRODUCT_EMAIL_FROM: "minddy <hello@example.test>" }, true)).toBe(true);
  });

  it("logs to the console in development only", () => {
    expect(resolveProductEmailEnabled({ EMAIL_PROVIDER: "console", NODE_ENV: "development" }, false)).toBe(true);
    expect(resolveProductEmailEnabled({ EMAIL_PROVIDER: "console", NODE_ENV: "production" }, true)).toBe(false);
  });
});

describe("unsubscribe token", () => {
  it("names the account and the list it was minted for", () => {
    const token = mintUnsubscribeToken({ userId: USER, category: "announcements" });
    expect(verifyUnsubscribeToken(token)).toEqual({ userId: USER, category: "announcements" });
  });

  it("refuses an altered, truncated or foreign token", () => {
    const token = mintUnsubscribeToken({ userId: USER, category: "alerts" });
    const [format, , signature] = token.split(".");
    const otherPayload = Buffer.from(JSON.stringify([USER, "onboarding"])).toString("base64url");
    expect(verifyUnsubscribeToken(`${format}.${otherPayload}.${signature}`)).toBeNull();
    expect(verifyUnsubscribeToken(token.slice(0, -2))).toBeNull();
    expect(verifyUnsubscribeToken(`${token}.x`)).toBeNull();
    expect(verifyUnsubscribeToken(null)).toBeNull();

    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "b".repeat(64));
    expect(verifyUnsubscribeToken(token)).toBeNull();
  });
});

describe("onboarding email", () => {
  it("points to the next step the account has not taken", () => {
    expect(onboardingPath({ projectCount: 0, createdIssueCount: 0, writableProjectId: null })).toBe("project");
    expect(onboardingPath({ projectCount: 1, createdIssueCount: 0, writableProjectId: PROJECT })).toBe("issue");
    expect(onboardingPath({ projectCount: 2, createdIssueCount: 3, writableProjectId: PROJECT })).toBe("extend");
    // A reader of the projects they joined cannot write an issue there.
    expect(onboardingPath({ projectCount: 1, createdIssueCount: 0, writableProjectId: null })).toBe("extend");
  });

  it("opens the new-issue form of the project, with links that unsubscribe from onboarding only", async () => {
    const email = await renderOnboardingEmail({
      userId: USER,
      locale: "en",
      signals: { projectCount: 1, createdIssueCount: 0, writableProjectId: PROJECT },
    });
    expect(email.subject).toBe("Add your first issue");
    expect(email.html).toContain("https://app.example.test/projects/8b1e04aa?new=issue");
    expect(email.text).toContain("https://app.example.test/projects/8b1e04aa?new=issue");

    const pageToken = new URL(/https:\/\/app\.example\.test\/email\/unsubscribe\?token=[^\s"]+/.exec(email.text)![0].replace(/&amp;/g, "&"))
      .searchParams.get("token");
    expect(verifyUnsubscribeToken(pageToken)).toEqual({ userId: USER, category: "onboarding" });
    expect(email.oneClickUnsubscribeUrl).toMatch(/^https:\/\/app\.example\.test\/api\/email\/unsubscribe\?token=/);
  });

  it("is written in the account's language", async () => {
    const email = await renderOnboardingEmail({
      userId: USER,
      locale: "fr",
      signals: { projectCount: 0, createdIssueCount: 0, writableProjectId: null },
    });
    expect(email.subject).toBe("Créez votre premier projet");
    expect(email.html).toContain('lang="fr"');
    expect(email.text).toContain("Créer un projet\u00a0: https://app.example.test/home");
  });
});

describe("usage alerts", () => {
  const now = new Date("2026-12-19T12:00:00Z");

  it("wait out the first week and keep a day between two alerts", () => {
    const fresh = new Date(now.getTime() - ALERTS_QUIET_AFTER_SIGNUP_MS + 60_000);
    const settled = new Date(now.getTime() - ALERTS_QUIET_AFTER_SIGNUP_MS - 60_000);
    expect(alertAllowed({ signedUpAt: fresh, now, alertsInLastGap: 0 })).toBe(false);
    expect(alertAllowed({ signedUpAt: settled, now, alertsInLastGap: 1 })).toBe(false);
    expect(alertAllowed({ signedUpAt: settled, now, alertsInLastGap: 0 })).toBe(true);
  });

  it("say when the usage resets and where to go, by AI source", async () => {
    const managed = await renderUsageLimitEmail({ userId: USER, locale: "en", source: "managed", periodEnd: "2027-01-01T00:00:00Z" });
    expect(managed.text).toContain("paused until January 1, 2027");
    expect(managed.html).toContain("https://app.example.test/billing");
    const plan = await renderUsageLimitEmail({ userId: USER, locale: "en", source: "instancePlan", periodEnd: "2027-01-01T00:00:00Z" });
    expect(plan.html).toContain("https://app.example.test/settings?tab=ai");
    expect(plan.text).toContain("ask an administrator");
  });
});

describe("announcements", () => {
  const base = { id: "code-agent-beta", subject: { en: "The code agent is in beta" }, body: { en: "First paragraph.\n\nSecond <b>paragraph</b>." } };

  it("need English, accept only supported languages and http(s) links", () => {
    expect(announcementSchema.safeParse(base).success).toBe(true);
    expect(announcementSchema.safeParse({ ...base, subject: { fr: "Bêta" } }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, body: { en: "x", ja: "x" } }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, id: "Bad Id" }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, link: { url: "javascript:alert(1)", label: { en: "Open" } } }).success).toBe(false);
  });

  it("render the administrator's text as text, in the account's language when it exists", async () => {
    const announcement = announcementSchema.parse({ ...base, subject: { en: "The code agent is in beta", fr: "L’agent de code est en bêta" } });
    const fallback = await renderAnnouncementEmail({ announcement, userId: USER, locale: "de" });
    expect(fallback.subject).toBe("The code agent is in beta");
    expect(fallback.html).toContain("Second &lt;b&gt;paragraph&lt;/b&gt;.");
    expect(fallback.html).not.toContain("<b>paragraph");
    const french = await renderAnnouncementEmail({ announcement, userId: USER, locale: "fr" });
    expect(french.subject).toBe("L’agent de code est en bêta");
  });
});
