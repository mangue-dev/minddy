"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowUp01Icon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { IssueCardAssigneeAvatar, IssueCardFace } from "@/components/issue-card-face";
import { SmartFillSweep } from "@/components/smart-fill-sweep";
import { McpAvatar, SmartAssignAvatar, SmartFillAvatar } from "@/components/actor-avatars";
import { Github } from "@/components/git/provider-icons";
import { PullRequestPreviewFace } from "@/components/pull-requests/pr-preview-face";
import type { IssueStatus } from "@/lib/issue-constants";
import type { IssuePr } from "@/lib/issue-pr";
import { ActorPill } from "./actor-pill";
import { PR_NUMBER } from "./agent-figures";
import { FIGURE_CATEGORIES, FIGURE_MEMBERS, FIGURE_PROJECT_KEY, figureIssue, useFigureMaps } from "./figure-world";
import { useLandingMotionPaused } from "./motion-pause";
import { Composer, Landed } from "./smart-fill-flow";

/**
 * The hero's figure (MIN-1134): one issue, from the problem someone types to
 * its merged pull request. The composer and the Smart Fill sweep are the AI
 * chapter's (`smart-fill-flow.tsx`), the terminal and the pull request the
 * coding agent chapter's (`agent-figures.tsx`), the agent's conversation is
 * drawn as a chat. One thing moves at a time: once created, the card stays
 * where it is and only its content changes, while the agent's chat, then its
 * pull request, fill the space below.
 * A pill on the card names who acts at each step.
 */

const NUMBER = 42;
const ASSIGNEE = FIGURE_MEMBERS.tom;

type Phase = "typing" | "created" | "filled" | "assigned" | "agent" | "review" | "merging" | "merged";

const CHAR_MS = 32;
const TYPING_HOLD_MS = 700;
/** The chat's messages: the request, three tool calls, the agent's answer. */
const CHAT_MESSAGES = 5;
/** The chat shows a message at this pace, then holds on the last one. */
const LINE_MS = 650;
const AGENT_HOLD_MS = 1400;
/** How long each phase lasts once reached; `filled` holds the sweep, `merged` the pause before the loop. */
const PHASE_MS: Record<Exclude<Phase, "typing" | "agent">, number> = {
  created: 1400,
  filled: 2200,
  assigned: 2500,
  review: 2400,
  merging: 1800,
  merged: 4200,
};

const NEXT: Record<Exclude<Phase, "typing">, Phase> = {
  created: "filled",
  filled: "assigned",
  assigned: "agent",
  agent: "review",
  review: "merging",
  merging: "merged",
  merged: "typing",
};

const STATUS: Record<Exclude<Phase, "typing">, IssueStatus> = {
  created: "todo",
  filled: "todo",
  assigned: "todo",
  agent: "in_progress",
  review: "in_review",
  merging: "in_review",
  merged: "done",
};

export function HeroStory() {
  const t = useTranslations("Landing");
  const tField = useTranslations("Field");
  const { memberMap, categoryMap } = useFigureMaps();
  const reduced = useReducedMotion();
  const paused = useLandingMotionPaused();
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<Phase>("typing");
  const [typed, setTyped] = useState(0);
  const [lines, setLines] = useState(0);
  /** The sweep is over: the filled card shows as is. */
  const [swept, setSwept] = useState(false);

  const description = t("heroFlow_issueDescription");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // One timer drives the story: a letter at a time, a terminal line at a time, then each phase in turn.
  useEffect(() => {
    if (reduced || paused || !visible) return;
    let delay: number;
    let next: () => void;
    if (phase === "typing") {
      if (typed < description.length) {
        delay = CHAR_MS;
        next = () => setTyped(typed + 1);
      } else {
        delay = TYPING_HOLD_MS;
        next = () => setPhase("created");
      }
    } else if (phase === "agent") {
      if (lines < CHAT_MESSAGES) {
        delay = LINE_MS;
        next = () => setLines(lines + 1);
      } else {
        delay = AGENT_HOLD_MS;
        next = () => setPhase("review");
      }
    } else {
      delay = PHASE_MS[phase];
      next =
        phase === "merged"
          ? () => {
              setTyped(0);
              setLines(0);
              setSwept(false);
              setPhase("typing");
            }
          : () => setPhase(NEXT[phase]);
    }
    const id = window.setTimeout(next, delay);
    return () => window.clearTimeout(id);
  }, [description.length, lines, paused, phase, reduced, typed, visible]);

  // Reduced motion: the end of the story, still.
  const shown: Phase = reduced ? "merged" : phase;
  const filled = shown !== "typing" && shown !== "created";
  const assignee = shown === "typing" || shown === "created" || shown === "filled" ? null : ASSIGNEE;
  const agentDone = shown === "agent" && lines >= CHAT_MESSAGES;
  const pr: IssuePr | null =
    shown === "merged"
      ? { prId: "hero-pr", prNumber: PR_NUMBER, state: "merged" }
      : shown === "review" || shown === "merging"
        ? { prId: "hero-pr", prNumber: PR_NUMBER, state: "open" }
        : agentDone
          ? { prId: "hero-pr", prNumber: PR_NUMBER, state: "draft" }
          : null;

  const face = (issueFilled: boolean) => (
    <IssueCardFace
      issue={figureIssue({
        number: NUMBER,
        // Until Smart Fill has written the title, the card shows the
        // description, muted, as the app does (MIN-1032).
        title: issueFilled ? t("heroFlow_issueTitle") : "",
        status: shown === "typing" ? "todo" : STATUS[shown],
        priority: issueFilled ? "high" : "none",
        effort: issueFilled ? "s" : null,
        category_ids: issueFilled ? [FIGURE_CATEGORIES.bug.id] : [],
        assignee_id: assignee?.user_id ?? null,
      })}
      description={issueFilled ? null : description}
      projectKey={FIGURE_PROJECT_KEY}
      memberMap={memberMap}
      categoryMap={categoryMap}
      pr={pr}
      slots={{
        assignee: (
          <Landed value={assignee?.user_id ?? "none"}>
            <IssueCardAssigneeAvatar assignee={assignee} smartAssign emptyLabel={tField("smartAssign")} />
          </Landed>
        ),
      }}
    />
  );

  const pill = (() => {
    switch (shown) {
      case "created":
      case "filled":
        return (
          <ActorPill key="fill" avatar={<SmartFillAvatar className="size-5" />}>
            Smart Fill
          </ActorPill>
        );
      case "assigned":
        return (
          <ActorPill key="assign" avatar={<SmartAssignAvatar className="size-5" />}>
            {`Smart Assign → ${ASSIGNEE.full_name?.split(" ")[0]}`}
          </ActorPill>
        );
      case "agent":
        return (
          <ActorPill
            key="agent"
            avatar={<McpAvatar agent="claude-desktop" className="size-5 bg-background" iconClassName="size-3.5" />}
          >
            Claude Code
          </ActorPill>
        );
      case "review":
        return (
          <ActorPill key="review" avatar={<Github className="size-3.5" />}>
            {t("heroBoard_ready", { pr: PR_NUMBER })}
          </ActorPill>
        );
      case "merged":
        return (
          <ActorPill key="merged" avatar={<Github className="size-3.5" />}>
            {t("heroBoard_merged", { pr: PR_NUMBER })}
          </ActorPill>
        );
      default:
        return null;
    }
  })();

  const below = shown === "agent" ? "chat" : shown === "review" || shown === "merging" || shown === "merged" ? "pr" : null;

  return (
    <div
      ref={ref}
      aria-hidden
      className="relative mx-auto h-[28rem] w-full max-w-2xl select-none sm:h-[27rem] [&_*]:pointer-events-none"
    >
      <AnimatePresence mode="wait" initial={false}>
        {shown === "typing" ? (
          <motion.div
            key="composer"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex w-full justify-center pt-4"
          >
            <Composer text={description} typed={typed} number={NUMBER} />
          </motion.div>
        ) : (
          <motion.div
            key="story"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="flex w-full flex-col items-center gap-5 pt-4"
          >
            {/* The card never moves: only its content changes. */}
            <div className="relative w-[min(100%,24rem)]">
              {shown === "filled" && !swept ? (
                <SmartFillSweep revealing placeholder={face(false)} onDone={() => setSwept(true)}>
                  {face(true)}
                </SmartFillSweep>
              ) : (
                face(filled)
              )}
              <AnimatePresence>{pill}</AnimatePresence>
            </div>
            <AnimatePresence mode="wait">
              {below === "chat" && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="w-[min(100%,26rem)]"
                >
                  <AgentChat shown={lines} />
                </motion.div>
              )}
              {below === "pr" && (
                <motion.div
                  key="pr"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="w-[min(100%,24rem)] rounded-xl bg-background p-3.5 text-left text-sm shadow-sm ring-1 ring-border"
                >
                  <PullRequestPreviewFace
                    provider="github"
                    repository="aurora/web"
                    state={shown === "merged" ? "merged" : "open"}
                    title={t("toolsFigure_prTitle")}
                    number={PR_NUMBER}
                    checks={{ status: "passed", count: 0, names: [] }}
                    checksLabel={t("toolsFigure_checks")}
                    oneLineTitle
                    mergingLabel={shown === "merging" ? t("heroStory_merging") : undefined}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Claude Code at work, as a chat: your request on the right, the tools it
 * calls on minddy's MCP server, then its answer. `shown` messages are
 * visible; each new one slides in under the last.
 */
function AgentChat({ shown }: { shown: number }) {
  const t = useTranslations("Landing");
  const tools = ["minddy_get_issue AUR-42", "minddy_update_plan_task 1 → done", "minddy_update_plan_task 2 → done"];
  const enter = {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.25, ease: "easeOut" },
  } as const;
  return (
    <div className="flex flex-col rounded-2xl bg-card text-left text-sm shadow-lg shadow-black/5 ring-1 ring-border">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-xs font-medium text-muted-foreground">
        <McpAgentLogo agent="claude-desktop" size={14} />
        Claude Code
      </div>
      <div className="flex min-h-[11.5rem] flex-col gap-2.5 px-4 py-3">
        {shown >= 1 && (
          <motion.p {...enter} className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-muted px-3 py-2">
            {t("toolsFigure_prompt")}
          </motion.p>
        )}
        {shown >= 2 && (
          <div className="flex flex-col gap-1">
            {tools.slice(0, shown - 1).map((tool) => (
              <motion.div
                key={tool}
                {...enter}
                className="flex min-w-0 items-center gap-2 font-mono text-xs text-muted-foreground"
              >
                <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-3.5 shrink-0" />
                <span className="truncate">{tool}</span>
              </motion.div>
            ))}
          </div>
        )}
        {shown >= CHAT_MESSAGES && (
          <motion.p {...enter} className="flex items-center gap-2">
            <McpAgentLogo agent="claude-desktop" size={14} className="shrink-0" />
            {t("toolsFigure_push")}
          </motion.p>
        )}
      </div>
      <div className="mx-3 mb-3 flex h-9 items-center gap-2 rounded-full px-1.5 ring-1 ring-border">
        <span className="flex size-6 items-center justify-center rounded-full text-muted-foreground">
          <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
        </span>
        <span className="ml-auto flex size-6 items-center justify-center rounded-full bg-foreground/10 text-muted-foreground">
          <HugeiconsIcon icon={ArrowUp01Icon} className="size-3.5" />
        </span>
      </div>
    </div>
  );
}
