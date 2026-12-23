import { useTranslations } from "next-intl";
import { AgentsIcon } from "@/components/agents-icon";
import { BoardTabIcon } from "./app-window";
import { BoardCards, BoardViews, useAuroraCards } from "./board";
import { PROJECT_NAME, PULL_REQUEST, categoryMap } from "./figure-data";
import { HeroBoard, type HeroIssue } from "./hero-board";

/** The issues the hero follows, in the reader's language. Needs a `FigureScope` above it. */
export function HeroApp() {
  const t = useTranslations("LandingPage");
  const tNav = useTranslations("Nav");
  const tAgents = useTranslations("AgentsPage");
  const tCategories = useTranslations("Categories");
  const cards = useAuroraCards();
  const issues: HeroIssue[] = [
    { number: 42, pullRequest: PULL_REQUEST, description: t("fig_describe"), title: t("fig_issueExpired"), fields: { priority: "high", effort: "s", category_ids: ["bug"] }, assignee: "camille" },
    { number: 48, pullRequest: 131, description: t("fig_fillEmails"), title: t("fig_fillEmailsTitle"), fields: { priority: "urgent", effort: "xs", category_ids: ["bug"] }, assignee: "alice" },
  ];
  return (
    <HeroBoard
      issues={issues}
      categories={categoryMap((key) => tCategories(`defaults.${key}`))}
      columns={{
        todo: { count: 7, cards: <BoardCards cards={cards.todo} /> },
        in_progress: { count: 2, cards: <BoardCards cards={cards.inProgress.filter(({ number }) => number !== 42)} /> },
        in_review: { count: 2, cards: <BoardCards cards={cards.inReview} /> },
        done: { count: 24, cards: <BoardCards cards={cards.done} /> },
      }}
      labels={{ alt: t("heroAlt"), branch: t("heroPill_branch"), opened: t("heroPill_opened"), merged: t("heroPill_merged") }}
      views={<BoardViews className="px-3" />}
      tabs={[
        { label: `${tNav("tickets")} - ${PROJECT_NAME}`, icon: <BoardTabIcon />, active: true },
        { label: tAgents("title"), icon: <AgentsIcon className="size-3.5" /> },
      ]}
    />
  );
}
