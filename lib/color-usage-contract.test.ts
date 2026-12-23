import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Color usage in the product's code (MIN-1102). Colors come from the tokens of
 * app/tokens.css; the accent the account picks is the interface's one color,
 * so no code paints minddy's lavender or reads the `brand` alias directly.
 */
const ROOT = resolve(import.meta.dirname, "..");

/** The public site and its pastels, the admin and the changelog: not the app. */
const EXEMPT = /(^|\/)(\(marketing\)|\(legal\)|\(documentation\)|marketing|admin|documentation)\/|changelog/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

const ALL_FILES = ["app", "components", "lib"]
  .flatMap((dir) => sourceFiles(join(ROOT, dir)))
  .map((path) => ({ file: relative(ROOT, path), text: readFileSync(path, "utf8") }));
const FILES = ALL_FILES.filter(({ file }) => !EXEMPT.test(file));

describe("the accent is the interface's one color", () => {
  /** Where minddy's lavender may still be spelled out, with the reason. */
  const LAVENDER_ALLOWED: Record<string, string> = {
    // The settings swatch of the default palette.
    "lib/theme-presets.ts": "swatch",
    // Shown before any server answers: no account palette to read.
    "lib/desktop/shell-ui.ts": "offline shell",
    // An email cannot know the recipient's palette: the default accent,
    // shared by the invitation and product emails.
    "lib/server/email-theme.ts": "email",
    // PNG sharing images of the public pages: the renderer reads no CSS token.
    "lib/server/share-image/theme.ts": "sharing images",
  };

  it("never paints the lavender outside app/tokens.css", () => {
    const offenders = FILES.filter(
      ({ file, text }) => !(file in LAVENDER_ALLOWED) && /#(7059c4|b6a5f0)\b/i.test(text),
    ).map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it("reads the accent through `primary`, not the `brand` alias", () => {
    const BRAND_UTILITY =
      /\b(?:text|bg|border|ring|fill|stroke|outline|from|to|via|decoration|divide|caret|shadow)-brand\b|var\(--brand\)/;
    const offenders = FILES.filter(({ text }) => BRAND_UTILITY.test(text)).map(({ file }) => file);
    expect(offenders).toEqual([]);
  });
});

describe("lines stay opaque", () => {
  it("uses the subtle and faint tokens rather than a translucent border", () => {
    // `border-border/60` takes the color of what lies under it, so it changes
    // wherever it crosses another line (MIN-1257).
    const TRANSLUCENT_LINE = /\b(?:border|ring|divide|outline)(?:-[trblxyse])?-(?:border|input)(?:-[a-z]+)*\/\d+/;
    const offenders = ALL_FILES.filter(({ text }) => TRANSLUCENT_LINE.test(text)).map(({ file }) => file);
    expect(offenders).toEqual([]);
  });
});

describe("raw palette classes only shrink", () => {
  const RAW =
    /\b(?:text|bg|border|ring|fill|stroke|from|to|via|outline|decoration|divide|shadow|caret|accent)-(?:red|green|emerald|amber|yellow|orange|sky|blue|violet|purple|indigo|rose|teal|lime|cyan|pink|fuchsia)-\d{2,3}\b/g;

  /**
   * Files that still use Tailwind's raw hues, and how many. Most are
   * categories (a resource type, a forge state, a context kind); success,
   * warning and danger have tokens (`text-success`, `text-warning-strong`,
   * `text-destructive`). Lower a count when a file migrates; a new file uses
   * tokens or a status / priority / category color.
   */
  const BASELINE: Record<string, number> = {
  "app/(app)/trash/page.tsx": 18,
  "app/f/[token]/feedback-bits.tsx": 12,
  "components/app-shell-chrome.tsx": 1,
  "components/app-sidebar.tsx": 1,
  "components/assistant/chat-input.tsx": 2,
  "components/assistant/context-pill.tsx": 33,
  "components/assistant/conversation-list.tsx": 1,
  "components/assistant/numo-launcher-icon.tsx": 4,
  "components/assistant/secret-callout.tsx": 1,
  "components/assistant/skill-preview-dialog.tsx": 3,
  "components/assistant/slash-menu.tsx": 5,
  "components/auth/auth-chrome.tsx": 1,
  "components/auth/mobile-welcome-art.tsx": 6,
  "components/billing/storage-section.tsx": 5,
  "components/billing/usage-budget.tsx": 10,
  "components/billing/usage-segment-ui.tsx": 10,
  "components/board-toolbar.tsx": 4,
  "components/calendar.tsx": 4,
  "components/cycle/cycle-empty-states.tsx": 1,
  "components/cycle/cycle-header.tsx": 1,
  "components/feedback/feedback-settings-shared.tsx": 2,
  "components/feedback/feedback-team-page.tsx": 16,
  "components/inbox-row.tsx": 4,
  "components/integration-indicator.tsx": 2,
  "components/integrations/create-integration-wizard.tsx": 1,
  "components/issue-card-face.tsx": 10,
  "components/issue-family-banner.tsx": 1,
  "components/mention-preview-cards.tsx": 4,
  "components/mention-suggest.tsx": 8,
  "components/notification-badge.tsx": 1,
  "components/objective-momentum.tsx": 3,
  "components/objective-relations-section.tsx": 3,
  "components/pages/page-activity.tsx": 2,
  "components/pages/page-conflict-banner.tsx": 2,
  "components/pages/page-presence.tsx": 1,
  "components/pages/page-tree.tsx": 2,
  "components/pages/page-view.tsx": 3,
  "components/pull-requests/pr-commits.tsx": 8,
  "components/pull-requests/pr-detail.tsx": 4,
  "components/pull-requests/pr-diff.tsx": 18,
  "components/pull-requests/pr-file-marks.tsx": 6,
  "components/pull-requests/pr-file-tree.tsx": 4,
  "components/pull-requests/pr-hunk.tsx": 8,
  "components/pull-requests/pr-image-diff.tsx": 8,
  "components/pull-requests/pr-insights.tsx": 14,
  "components/pull-requests/pr-preview-face.tsx": 4,
  "components/pull-requests/pr-readiness.tsx": 16,
  "components/pull-requests/pr-review-comments.tsx": 2,
  "components/pull-requests/pr-reviews-details.tsx": 2,
  "components/pull-requests/pr-sha-button.tsx": 1,
  "components/pull-requests/pr-state-badge.tsx": 10,
  "components/pull-requests/pr-state-styles.ts": 8,
  "components/pull-requests/pr-timeline.tsx": 2,
  "components/relation-rows.tsx": 6,
  "components/resource-card.tsx": 2,
  "components/resource-type-icon.tsx": 22,
  "components/resources.tsx": 8,
  "components/routines/routine-trigger-fields.tsx": 2,
  "components/settings/account-mcp-clients.tsx": 9,
  "components/sidebar-nav-rail.tsx": 1,
  "components/stats/activity-heatmap.tsx": 11,
  "lib/assistant-starters.ts": 8,
  "lib/billing-plans.ts": 5,
  "lib/env.ts": 4,
  "lib/project-role-styles.ts": 12,
  "lib/relation-constants.ts": 2,
  };

  it("adds no raw palette class and lowers the baseline as files migrate", () => {
    const counts = Object.fromEntries(
      FILES.map(({ file, text }) => [file, (text.match(RAW) ?? []).length] as const).filter(([, count]) => count > 0),
    );
    expect(counts).toEqual(BASELINE);
  });
});
