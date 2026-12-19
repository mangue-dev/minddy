"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ComputerTerminal01Icon,
  Edit01Icon,
  Plug01Icon,
  Search01Icon,
  SourceCodeIcon,
  TaskDone01Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { IssueCardFace } from "@/components/issue-card-face";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { ProjectOrb } from "@/components/project-orb";
import { PullRequestPreviewFace } from "@/components/pull-requests/pr-preview-face";
import { CodeMachineGlyph } from "@/components/code-agent/code-machine";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import type { CodeMachineIcon } from "@/lib/code-agent/remote";
import { displayName } from "@/lib/display-name";
import { CARD_FADE, CARD_FADE_BOTTOM } from "../card-fade";
import {
  FIGURE_CATEGORIES,
  FIGURE_MEMBERS,
  FIGURE_PROJECT_KEY,
  FIGURE_PROJECT_ORB,
  figureIssue,
  useFigureMaps,
} from "./figure-world";

/**
 * The coding agent figures. On the landing: minddy's own agent launched from
 * an issue, its conversation, the computers it runs on, a computer a teammate
 * shares, a conversation answered from a phone and the agent's pill on the
 * board, then the merged pull request that closes the issue. On the MCP page:
 * the prompt you copy for an outside agent and that agent's terminal. Labels
 * are the app's own; computer, file, command and tool names stay untranslated.
 */

/** The pull request the agent opens, in every figure that tells its story. */
export const PR_NUMBER = 128;

/** The issue's "Copy as prompt" menu: one prompt per stage of the work. */
export function PromptMenu() {
  const t = useTranslations("IssueUI");
  const entries = [
    { icon: TaskDone01Icon, label: t("actionWritePlan") },
    { icon: SourceCodeIcon, label: t("actionImplement") },
    { icon: Search01Icon, label: t("actionVerifyImplementation") },
    { icon: Edit01Icon, label: t("actionCustomPrompt") },
  ];
  return (
    <div aria-hidden className={cn("h-full w-full select-none", CARD_FADE)}>
      <div className="w-72 rounded-xl bg-popover p-1.5 text-[0.9375rem] text-popover-foreground shadow-lg ring-1 ring-border">
        {entries.map((entry) => (
          <div key={entry.label} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2">
            <HugeiconsIcon icon={entry.icon} className="size-4 text-muted-foreground" />
            {entry.label}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Your agent's terminal: it reads the issue, checks its plan and opens the pull request. */
export function AgentTerminal() {
  const t = useTranslations("Landing");
  const lines = [
    { kind: "prompt", text: t("toolsFigure_prompt") },
    { kind: "tool", text: "minddy_get_issue AUR-42" },
    { kind: "tool", text: "minddy_update_plan_task 1 → done" },
    { kind: "tool", text: "minddy_update_plan_task 2 → done" },
    { kind: "done", text: t("toolsFigure_push") },
  ] as const;
  return (
    <div aria-hidden className={cn("h-full w-full select-none", CARD_FADE)}>
      {/* Always dark, as a terminal is. */}
      <div className="w-[30rem] rounded-tl-xl bg-[#16181d] p-4 font-mono text-[0.8125rem] leading-7 text-[#d4d7de]">
        <div className="mb-2 flex items-center gap-2 font-sans text-xs text-[#8b909a]">
          <McpAgentLogo agent="claude-desktop" size={14} />
          Claude Code
        </div>
        {lines.map((line) => (
          <div
            key={line.text}
            className={cn(
              "whitespace-nowrap",
              line.kind === "prompt" && "text-white",
              line.kind === "tool" && "text-[#8b909a]",
              line.kind === "done" && "text-emerald-400",
            )}
          >
            <span className="mr-2">{line.kind === "prompt" ? "›" : line.kind === "done" ? "✓" : "●"}</span>
            {line.text}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The merged pull request on GitHub, over the issue it moved to Done. */
export function MergedPullRequest() {
  const t = useTranslations("Landing");
  const { memberMap, categoryMap } = useFigureMaps();
  const issue = useMemo(
    () =>
      figureIssue({
        number: 42,
        title: t("heroFlow_issueTitle"),
        status: "done",
        priority: "high",
        effort: "s",
        category_ids: [FIGURE_CATEGORIES.bug.id],
        assignee_id: FIGURE_MEMBERS.tom.user_id,
      }),
    [t],
  );
  return (
    <div aria-hidden className={cn("relative h-full w-full select-none [&_*]:pointer-events-none", CARD_FADE)}>
      <div className="absolute top-0 left-0 z-10 w-[19rem] rounded-xl bg-background p-3.5 text-sm shadow-sm ring-1 ring-border">
        <PullRequestPreviewFace
          provider="github"
          repository="aurora/web"
          state="merged"
          title={t("toolsFigure_prTitle")}
          number={PR_NUMBER}
          checks={{ status: "passed", count: 0, names: [] }}
          checksLabel={t("toolsFigure_checks")}
          oneLineTitle
        />
      </div>
      <div className="absolute top-24 left-10 w-[19rem] rounded-2xl bg-background shadow-lg shadow-black/5">
        <IssueCardFace
          issue={issue}
          projectKey={FIGURE_PROJECT_KEY}
          memberMap={memberMap}
          categoryMap={categoryMap}
          pr={{ prId: "merged-pr", prNumber: PR_NUMBER, state: "merged" }}
        />
      </div>
    </div>
  );
}

/** The demo world's computers: a laptop with the desktop app, and a Mac mini and a server with the runner. */
const LAPTOP = "MacBook Pro";
const MAC_MINI = "Mac mini";

/** A popover surface, as the app's menus draw it. */
const MENU = "rounded-xl bg-popover p-1.5 text-[0.9375rem] text-popover-foreground shadow-lg ring-1 ring-border";
const MENU_ROW = "flex items-center gap-2.5 rounded-lg px-2.5 py-2 whitespace-nowrap";

/**
 * The issue's Agent menu (`build-actions.tsx`): launch the agent on one of
 * your computers, then the kind of
 * work, in the submenu of the computer under the pointer: the Mac mini, where
 * the runner keeps the agent going.
 */
export function AgentLaunchMenu() {
  const t = useTranslations("PromptDelivery");
  const tIssue = useTranslations("IssueUI");
  const tMachines = useTranslations("CodeMachines");
  const machines: { name: string; icon: CodeMachineIcon }[] = [
    { name: tMachines("thisComputer", { name: LAPTOP }), icon: "laptop" },
    { name: MAC_MINI, icon: "mac_mini" },
  ];
  const kinds = [
    { icon: TaskDone01Icon, label: tIssue("actionWritePlan") },
    { icon: SourceCodeIcon, label: tIssue("actionImplement") },
    { icon: Search01Icon, label: tIssue("actionVerifyImplementation") },
  ];
  return (
    <div aria-hidden className={cn("relative h-full w-full select-none", CARD_FADE)}>
      <div className={cn("absolute top-0 left-0 w-max", MENU)}>
        {machines.map((machine, index) => (
          <div key={machine.name} className={cn(MENU_ROW, index === 1 && "bg-accent text-accent-foreground")}>
            <CodeMachineGlyph icon={machine.icon} className="text-muted-foreground" />
            <span className="flex-1">{t("launchAgentOn", { machine: machine.name })}</span>
            <HugeiconsIcon icon={ArrowRight01Icon} className="ml-4 size-4 text-muted-foreground" />
          </div>
        ))}
      </div>
      {/* The kinds of work, opened from the Mac mini's row: drawn under it, as
          the card is too narrow for the submenu to open on the side. */}
      <div className={cn("absolute top-[5.5rem] left-12 w-max", MENU)}>
        {kinds.map((kind, index) => (
          <div key={kind.label} className={cn(MENU_ROW, index === 1 && "bg-accent text-accent-foreground")}>
            <HugeiconsIcon icon={kind.icon} className="size-4 text-muted-foreground" />
            {kind.label}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A line of the agent's work, drawn like `ToolCallLine` in `tool-call-display.tsx`. */
function ActionLine({ icon, text, running = false }: { icon: typeof Plug01Icon; text: string; running?: boolean }) {
  return (
    <div className="flex items-center gap-2 py-0.5 text-sm leading-relaxed text-muted-foreground">
      <HugeiconsIcon icon={icon} className="size-4 shrink-0" />
      <span className={cn("min-w-0 truncate", running && "text-shimmer")}>{text}</span>
      {/* A folded step of several actions ends with its chevron (`work-events.tsx`). */}
      {running && <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 shrink-0" />}
    </div>
  );
}

/**
 * A code conversation while the agent works, as `code-chat.tsx` draws its
 * turn: the running timer over its rule (`WorkAccordion`), then the agent's
 * actions and narration. Its last step, two edits and the tests, stays folded
 * on the action that runs. The panel runs past the card's right edge; its
 * padding keeps the narration inside the visible part.
 */
export function CodeConversation() {
  const t = useTranslations("Landing");
  const tAgent = useTranslations("Agent");
  const tCode = useTranslations("CodeAgent");
  return (
    <div aria-hidden className={cn("h-full w-full select-none [&_*]:pointer-events-none", CARD_FADE)}>
      <div className="w-[calc(100%+3rem)] rounded-tl-xl border-t border-l border-border bg-background py-4 pr-16 pl-4 text-sm">
        <p className="pb-2.5 text-muted-foreground">
          <span className="text-shimmer">{tAgent("workingSinceSeconds", { seconds: 42 })}</span>
        </p>
        <div className="flex flex-col gap-3 border-t border-border pt-3">
          <ActionLine icon={Plug01Icon} text={tCode("toolMcpDone", { tool: "minddy_get_issue", server: "minddy" })} />
          <p className="leading-relaxed">{t("toolsFigure_agentNarration")}</p>
          <ActionLine icon={ComputerTerminal01Icon} text={tCode("toolCommandRunning", { command: "npm test" })} running />
        </div>
      </div>
    </div>
  );
}

/**
 * Account settings → Code → Computers: the desktop app on your laptop, and
 * two computers that run the agent without a window, each online.
 */
export function CodeComputers() {
  const t = useTranslations("Landing");
  const tMachines = useTranslations("CodeMachines");
  const computers: { name: string; icon: CodeMachineIcon; kind: string }[] = [
    { name: LAPTOP, icon: "laptop", kind: tMachines("kindDesktop") },
    { name: MAC_MINI, icon: "mac_mini", kind: tMachines("kindRunner") },
    { name: t("toolsFigure_server"), icon: "server", kind: tMachines("kindRunner") },
  ];
  return (
    <ul aria-hidden className={cn("flex h-full w-[19rem] flex-col gap-2 select-none", CARD_FADE_BOTTOM)}>
      {computers.map((computer) => (
        <li key={computer.name} className="flex items-center gap-3 rounded-xl bg-background px-4 py-3 text-sm shadow-xs">
          <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CodeMachineGlyph icon={computer.icon} />
            {/* The settings row's status dot (`CodeMachineStatusDot`): green while online. */}
            <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-success ring-2 ring-background" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{computer.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{computer.kind}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The conversation's place picker (`code-place-picker.tsx`) on a computer a
 * teammate shares with the project: its owner's name after its own, and the
 * folder they chose.
 */
export function SharedComputer() {
  const tMachines = useTranslations("CodeMachines");
  const owner = displayName(FIGURE_MEMBERS.tom);
  const rows = [
    { label: tMachines("placeComputer"), icon: <CodeMachineGlyph icon="mac_mini" />,
      value: tMachines("sharedName", { name: MAC_MINI, owner }) },
    { label: tMachines("placeProject"), icon: <ProjectOrb seed={FIGURE_PROJECT_ORB} className="size-4 rounded-[4px]" />,
      value: "Aurora" },
    { label: tMachines("placeFolder"), icon: null, value: tMachines("folderShared", { owner }) },
  ];
  return (
    <div aria-hidden className={cn("h-full w-full select-none", CARD_FADE)}>
      <div className={cn("w-[22rem] p-3 text-sm", MENU)}>
        <p className="px-1 pb-2 font-medium">{tMachines("placeTitle")}</p>
        <dl className="flex flex-col">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center gap-3 px-1 py-2">
              <dt className="w-20 shrink-0 text-muted-foreground">{row.label}</dt>
              <dd className="flex min-w-0 items-center gap-2">
                {row.icon}
                <span className="truncate">{row.value}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/**
 * A phone continuing a conversation that runs on a computer at home: the
 * agent asks for permission, and the card replaces the message field.
 */
export function PhoneApproval() {
  const t = useTranslations("Landing");
  const tCode = useTranslations("CodeAgent");
  return (
    <div aria-hidden className="flex h-full w-full justify-center select-none [mask-image:linear-gradient(to_bottom,black_80%,transparent)] [&_*]:pointer-events-none">
      {/* The phone's frame, cut by the card's bottom edge. */}
      <div className="flex w-64 flex-col gap-3 rounded-t-[2.25rem] border-[6px] border-b-0 border-foreground/85 bg-background px-4 pt-4 text-sm">
        <span className="mx-auto h-1.5 w-16 shrink-0 rounded-full bg-foreground/85" />
        <p className="leading-snug">{t("toolsFigure_agentNext")}</p>
        <div className="flex flex-col gap-3 rounded-2xl bg-control p-3">
          <p className="font-medium">{tCode("approvalTitle", { tool: "Bash" })}</p>
          <code className="-mt-1.5 truncate font-mono text-xs text-muted-foreground">npm run test:e2e</code>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" tabIndex={-1}>{tCode("approvalDeny")}</Button>
            <Button size="sm" className="flex-1" tabIndex={-1}>{tCode("approvalAllow")}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The agent's pill on a board card, drawn as `RunningAgentPill` draws Tom's
 * Claude Code at work for another viewer: his portrait, the CLI's logo cut
 * into it, the turn's label shimmering. The real pill reads the session for
 * its viewer, which would bring the app's sign-in code into the landing.
 */
function FigureAgentPill() {
  const tCode = useTranslations("CodeAgent");
  return (
    <span className="flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-control pr-2.5 pl-[3px]">
      <span className="flex items-center">
        <UserAvatar seed={FIGURE_MEMBERS.tom.avatar_seed} alt="" className="size-[18px]" />
        <span className="-ml-1 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-background text-foreground ring-2 ring-control">
          <McpAgentLogo agent="claude-desktop" size={12} />
        </span>
      </span>
      <span className="text-shimmer text-[0.6875rem] leading-none font-medium whitespace-nowrap">{tCode("turnWork")}</span>
    </span>
  );
}

/** The agent's pill on a board card (MIN-1216): Tom's Claude Code, implementing the issue. */
export function AgentOnCard() {
  const t = useTranslations("Landing");
  const { memberMap, categoryMap } = useFigureMaps();
  const issue = useMemo(
    () =>
      figureIssue({
        number: 42,
        title: t("heroFlow_issueTitle"),
        status: "in_progress",
        priority: "high",
        effort: "s",
        category_ids: [FIGURE_CATEGORIES.bug.id],
        assignee_id: FIGURE_MEMBERS.tom.user_id,
      }),
    [t],
  );
  return (
    // Faded at the bottom only: the pill sits at the card's top right.
    <div aria-hidden className={cn("relative h-full w-full select-none", CARD_FADE_BOTTOM)}>
      {/* The board's card surface; the card itself is transparent on its column. */}
      <div className="absolute top-1 left-1 w-[300px] origin-top-left scale-105 rounded-2xl bg-background shadow-sm [&_*]:pointer-events-none">
        <IssueCardFace
          issue={issue}
          projectKey={FIGURE_PROJECT_KEY}
          memberMap={memberMap}
          categoryMap={categoryMap}
          slots={{ agents: <FigureAgentPill /> }}
        />
      </div>
    </div>
  );
}
