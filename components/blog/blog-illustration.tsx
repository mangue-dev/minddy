import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon, CodeSimpleIcon, Copy01Icon, FilterIcon, GithubIcon, MoreHorizontalIcon, Search01Icon, TaskDone01Icon,
} from "@hugeicons/core-free-icons";
import { SCRATCHPAD_ICON } from "@/components/feature-icons";
import { StatusIndicator } from "@/components/issue-indicators";
import { FigureScope } from "@/components/marketing/figure-scope";
import { Phone, Portrait } from "@/components/marketing/figures/app-window";
import { BoardColumn, useAuroraCards } from "@/components/marketing/figures/board";
import { Checkbox } from "@/components/ui/checkbox";
import type { BlogIllustrationName } from "@/lib/blog";
import { cn } from "@/lib/utils";

/**
 * The drawing of each article (`illustration` in lib/blog.ts): a piece of the
 * interface the article talks about, at its real size and cut by the bottom of
 * the colored surface that holds it. Decorative: the title beside it says what
 * the article is about. Its words are English, like the blog.
 */
export function BlogIllustration({ name, className }: { name: BlogIllustrationName; className?: string }) {
  const Drawing = DRAWINGS[name];
  return (
    <div aria-hidden inert className={cn("pointer-events-none flex justify-center select-none", className)}>
      <Drawing />
    </div>
  );
}

const DRAWINGS: Record<BlogIllustrationName, () => ReactNode | Promise<ReactNode>> = {
  promptMenu: PromptMenuDrawing,
  phone: PhoneDrawing,
  githubIssues: GithubIssuesDrawing,
  scratchpad: ScratchpadDrawing,
};

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-[618px] rounded-t-3xl bg-background px-5 pt-7 text-foreground sm:px-8">
      {children}
    </div>
  );
}

/** The issue of the article's example ticket, with its "Copy as prompt" menu open. */
async function PromptMenuDrawing() {
  const t = await getTranslations({ locale: "en", namespace: "IssueUI" });
  const entries = [
    { icon: TaskDone01Icon, label: t("actionWritePlan") },
    { icon: CodeSimpleIcon, label: t("actionImplement") },
    { icon: Search01Icon, label: t("actionVerifyImplementation") },
  ];
  return (
    <Panel>
      <p className="flex items-center gap-2 text-[15px] text-muted-foreground">
        <StatusIndicator status="in_progress" />
        AUR-47
      </p>
      <p className="mt-2 text-xl leading-tight font-medium tracking-[-0.025em] sm:mt-3 sm:text-[25px]">Open the project after an invitation</p>
      <span className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-control px-4 text-[15px] font-medium">
        <HugeiconsIcon icon={Copy01Icon} className="size-[17px]" />
        {t("copyAsPrompt")}
        <HugeiconsIcon icon={ArrowDown01Icon} className="ml-1 size-3.5 text-muted-foreground" />
      </span>
      <ul className="mt-2.5 w-full max-w-80 rounded-2xl border border-border bg-popover p-1.5">
        {entries.map((entry, index) => (
          <li key={entry.label} className={cn("flex h-12 items-center gap-3 rounded-[10px] px-3.5 text-base", index === 1 && "bg-accent")}>
            <HugeiconsIcon icon={entry.icon} className="size-[18px] shrink-0" />
            {entry.label}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** The board as the mobile app shows it: one column, and the edge of the next. */
function PhoneDrawing() {
  return <FigureScope><PhoneBoard /></FigureScope>;
}

function PhoneBoard() {
  const t = useTranslations("Board");
  const { inProgress, todo } = useAuroraCards();
  return (
    <Phone className="h-[720px] shrink-0 origin-top self-start max-sm:scale-[0.86]">
      <p className="flex h-14 shrink-0 items-center gap-5 px-4 text-muted-foreground">
        <span className="mr-auto flex h-10 items-center gap-2 rounded-full bg-control px-4 text-[15px] font-medium text-foreground">
          {t("defaultViewName")}
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-4" />
        </span>
        <HugeiconsIcon icon={FilterIcon} className="size-[18px]" />
        <Portrait who="camille" className="size-6" />
        <HugeiconsIcon icon={MoreHorizontalIcon} className="size-[18px]" />
      </p>
      <div className="flex gap-3 px-4 pt-3">
        <BoardColumn status="in_progress" count={inProgress.length} cards={inProgress} className="w-[276px]" />
        <BoardColumn status="todo" count={todo.length} cards={todo} className="w-[276px]" />
      </div>
    </Phone>
  );
}

/** A repository's list of issues on GitHub. */
function GithubIssuesDrawing() {
  const issues = [
    ["Export fails above 1,000 rows", 214],
    ["Add Apple Pay to checkout", 209],
    ["Reminder email sent twice", 203],
    ["Orders page loads slowly", 198],
    ["Dark mode for invoices", 191],
  ] as const;
  return (
    <Panel>
      <p className="flex items-center gap-2.5 text-xl font-medium tracking-[-0.02em]">
        <HugeiconsIcon icon={GithubIcon} className="size-[22px]" />
        aurora/app
      </p>
      <p className="mt-4 flex items-center gap-2 text-base">
        Issues
        <span className="rounded-full bg-control px-2.5 py-0.5 text-sm">12</span>
      </p>
      <ul className="mt-4 divide-y divide-border border-t border-border">
        {issues.map(([title, number]) => (
          <li key={number} className="flex h-[61px] items-center gap-3 text-base sm:text-[17px]">
            <span className="flex size-[17px] shrink-0 items-center justify-center rounded-full border-2 border-success">
              <span className="size-1.5 rounded-full bg-success" />
            </span>
            <span className="min-w-0 flex-1 truncate">{title}</span>
            <span className="hidden text-[15px] text-muted-foreground sm:inline">#{number}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** minddy's notebook, where a solo developer keeps the small tasks. */
function ScratchpadDrawing() {
  const tasks = [
    ["Reply to the export bug report", true],
    ["Rename the import button", true],
    ["Test the app on a slow network", false],
    ["Write the release notes", false],
    ["Look at Apple Pay fees", false],
  ] as const;
  return (
    <Panel>
      <p className="flex items-center gap-2.5 text-xl font-medium tracking-[-0.02em]">
        <HugeiconsIcon icon={SCRATCHPAD_ICON} className="size-5" />
        Scratchpad
      </p>
      <ul className="mt-6 divide-y divide-border border-t border-border">
        {tasks.map(([task, done]) => (
          <li key={task} className={cn("flex h-[59px] items-center gap-3 text-base sm:text-lg", done && "text-muted-foreground")}>
            <Checkbox checked={done} disabled tabIndex={-1} className="size-5 disabled:opacity-100" />
            {task}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
