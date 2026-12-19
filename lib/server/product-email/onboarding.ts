import "server-only";

import { getTranslations } from "next-intl/server";

import { getServiceClient } from "@/lib/supabase-service";
import { projectPath, withQuery } from "@/lib/app-urls";
import type { Locale } from "@/i18n/config";

import { productEmailEnabled, productEmailOrigin } from "./config";
import { deliverOnce } from "./deliveries";
import { renderProductEmail, type RenderedProductEmail } from "./layout";
import { emailLocale, productEmailFooter, unsubscribeLinks } from "./recipient";
import { sendProductEmail } from "./send";

/**
 * The onboarding email (MIN-1217): one email, an hour after sign-up, that
 * points to the next step that keeps people using minddy. It reads only what
 * the person can see in the app (whether they have a project, whether they
 * created an issue) and never says more than that.
 *
 * An hour leaves the person to finish setting up undisturbed. Past two days
 * the email no longer reads as a welcome, so an account the cron missed for
 * that long gets none.
 */

export const ONBOARDING_EMAIL_DELAY_MS = 60 * 60_000;
export const ONBOARDING_EMAIL_WINDOW_MS = 48 * 60 * 60_000;
export const ONBOARDING_DEDUPE_KEY = "onboarding:welcome";
const BATCH = 100;

export type OnboardingPath = "project" | "issue" | "extend";

export interface OnboardingSignals {
  projectCount: number;
  createdIssueCount: number;
  /** The latest project the account can write in, or null. */
  writableProjectId: string | null;
}

/**
 * No project yet: create one. A project to write in but no issue of their
 * own: write the first. Otherwise (they created issues, or they only read
 * the projects they joined): the ways to use minddy outside the browser.
 */
export function onboardingPath(signals: OnboardingSignals): OnboardingPath {
  if (signals.projectCount === 0) return "project";
  if (signals.createdIssueCount === 0 && signals.writableProjectId) return "issue";
  return "extend";
}

export async function renderOnboardingEmail(params: {
  userId: string;
  locale: Locale;
  signals: OnboardingSignals;
  origin?: string;
}): Promise<RenderedProductEmail & { oneClickUnsubscribeUrl: string }> {
  const origin = params.origin ?? productEmailOrigin();
  const path = onboardingPath(params.signals);
  const t = await getTranslations({ locale: params.locale, namespace: "ProductEmail.onboarding" });
  const links = unsubscribeLinks(params.userId, "onboarding", origin);
  const footer = await productEmailFooter(params.locale, "onboarding", links, origin);
  const common = { locale: params.locale, origin, footer };

  const rendered = path === "project"
    ? renderProductEmail({
      ...common,
      subject: t("project.subject"),
      preheader: t("project.preheader"),
      title: t("project.title"),
      paragraphs: [t("project.body")],
      // Home shows a new account the first-run screen, which creates the project.
      cta: { label: t("project.cta"), href: `${origin}/home` },
    })
    : path === "issue"
      ? renderProductEmail({
        ...common,
        subject: t("issue.subject"),
        preheader: t("issue.preheader"),
        title: t("issue.title"),
        paragraphs: [t("issue.body")],
        // `?new=issue` opens the new-issue form on the project board.
        cta: {
          label: t("issue.cta"),
          href: `${origin}${withQuery(projectPath(params.signals.writableProjectId!), { new: "issue" })}`,
        },
      })
      : renderProductEmail({
        ...common,
        subject: t("extend.subject"),
        preheader: t("extend.preheader"),
        title: t("extend.title"),
        paragraphs: [t("extend.body")],
        items: [
          { title: t("extend.mcpTitle"), body: t("extend.mcpBody"), link: { label: t("extend.mcpLink"), href: `${origin}/docs/minddy-mcp` } },
          { title: t("extend.appsTitle"), body: t("extend.appsBody"), link: { label: t("extend.appsLink"), href: `${origin}/docs/applications` } },
        ],
      });
  return { ...rendered, oneClickUnsubscribeUrl: links.oneClick };
}

interface CandidateRow {
  user_id: string;
  email: string;
  locale: string | null;
  project_count: number | string;
  created_issue_count: number | string;
  writable_project_id: string | null;
}

export interface OnboardingRunResult {
  candidates: number;
  sent: number;
  skipped: number;
  failed: number;
}

/**
 * Sends the onboarding email to every account due for it. Safe to run while
 * another run is going: each delivery is claimed before its email leaves.
 */
export async function sendDueOnboardingEmails(now = new Date(), deadline = Date.now() + 240_000): Promise<OnboardingRunResult> {
  const result: OnboardingRunResult = { candidates: 0, sent: 0, skipped: 0, failed: 0 };
  if (!productEmailEnabled()) return result;
  const service = getServiceClient();
  const { data, error } = await service.rpc("product_email_onboarding_candidates", {
    p_signed_up_after: new Date(now.getTime() - ONBOARDING_EMAIL_WINDOW_MS).toISOString(),
    p_signed_up_before: new Date(now.getTime() - ONBOARDING_EMAIL_DELAY_MS).toISOString(),
    p_limit: BATCH,
  });
  if (error) {
    console.error("[product-email] onboarding_candidates_failed", { code: error.code });
    return result;
  }
  const rows = (data ?? []) as CandidateRow[];
  result.candidates = rows.length;
  for (const row of rows) {
    if (Date.now() > deadline) break;
    const locale = emailLocale(row.locale);
    const signals: OnboardingSignals = {
      projectCount: Number(row.project_count) || 0,
      createdIssueCount: Number(row.created_issue_count) || 0,
      writableProjectId: row.writable_project_id,
    };
    const outcome = await deliverOnce(
      service,
      { userId: row.user_id, category: "onboarding", kind: `onboarding_${onboardingPath(signals)}`, dedupeKey: ONBOARDING_DEDUPE_KEY },
      async () => {
        const email = await renderOnboardingEmail({ userId: row.user_id, locale, signals });
        return sendProductEmail({ to: row.email, ...email });
      },
    );
    result[outcome === "sent" ? "sent" : outcome === "skipped" ? "skipped" : "failed"] += 1;
  }
  return result;
}
