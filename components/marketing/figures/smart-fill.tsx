import { useTranslations } from "next-intl";
import { categoryMap } from "./figure-data";
import { SmartFillFlow, type FillExample } from "./smart-fill-flow";

/** The sentences Smart Fill turns into issues, in the reader's language. Needs a `FigureScope` above it. */
export function SmartFillFigure({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tCategories = useTranslations("Categories");
  const examples: FillExample[] = [
    { number: 42, description: t("fig_describe"), title: t("fig_issueExpired"), fields: { priority: "high", effort: "s", category_ids: ["bug"] }, assignee: "camille" },
    { number: 47, description: t("fig_fillSearch"), title: t("fig_fillSearchTitle"), fields: { priority: "medium", effort: "l", category_ids: ["feature"] }, assignee: "tom" },
    { number: 48, description: t("fig_fillEmails"), title: t("fig_fillEmailsTitle"), fields: { priority: "urgent", effort: "xs", category_ids: ["bug"] }, assignee: "alice" },
    { number: 49, description: t("fig_fillExport"), title: t("fig_issueExport"), fields: { priority: "low", effort: "m", category_ids: ["improvement"] }, assignee: "noah" },
  ];
  return <SmartFillFlow examples={examples} categories={categoryMap((key) => tCategories(`defaults.${key}`))} className={className} />;
}
