import { useTranslations } from "next-intl";
import { IssueCardFace } from "@/components/issue-card-face";
import type { IssueCardIssue } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MEMBER_MAP, PROJECT_KEY, cardIssue, categoryMap, type Person } from "./figure-data";

/**
 * Sentences as people type them, each above the issue Smart Fill makes of it.
 * The cards are the app's `IssueCardFace`: the figure needs a `FigureScope`.
 */
export function SmartFillFigure({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tCategories = useTranslations("Categories");
  const categories = categoryMap((key) => tCategories(`defaults.${key}`));
  const examples: { number: number; typed: string; title: string; fields: Pick<IssueCardIssue, "priority" | "effort" | "category_ids">; assignee: Person }[] = [
    { number: 47, typed: t("fig_fillSearch"), title: t("fig_fillSearchTitle"), fields: { priority: "medium", effort: "l", category_ids: ["feature"] }, assignee: "tom" },
    { number: 49, typed: t("fig_fillExport"), title: t("fig_issueExport"), fields: { priority: "low", effort: "m", category_ids: ["improvement"] }, assignee: "noah" },
  ];
  return (
    <ul className={cn("grid gap-7 text-left text-foreground", className)}>
      {examples.map(({ number, typed, title, fields, assignee }) => (
        <li key={number} className="flex flex-col">
          <p className="mr-10 self-start rounded-[20px] rounded-bl-md bg-background px-4 py-3 text-[15px] leading-normal">{typed}</p>
          <span aria-hidden className="my-1.5 ml-14 h-5 w-px self-start bg-current opacity-25 lg:ml-20" />
          <div className="ml-6 w-[min(100%-1.5rem,22rem)] rounded-2xl [--card-fill:var(--background)]! lg:ml-10">
            <IssueCardFace
              issue={cardIssue({ number, title, status: "todo", ...fields, assignee })}
              projectKey={PROJECT_KEY}
              memberMap={MEMBER_MAP}
              categoryMap={categories}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
