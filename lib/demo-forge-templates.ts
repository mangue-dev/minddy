/**
 * The kinds of sample pull request a demo repository can receive (MIN-1094):
 * the seed creates one of each, and the project's Git settings add more.
 * Shared by the server fixtures and the settings menu.
 */
export const DEMO_TEMPLATE_IDS = [
  "ready",
  "draft",
  "failing_checks",
  "conflict",
  "review_requested",
  "threads",
  "merged",
  "large_diff",
] as const;

export type DemoTemplateId = (typeof DEMO_TEMPLATE_IDS)[number];

export function isDemoTemplateId(value: unknown): value is DemoTemplateId {
  return typeof value === "string" && (DEMO_TEMPLATE_IDS as readonly string[]).includes(value);
}
