"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { CodeSimpleIcon, Copy01Icon } from "@hugeicons/core-free-icons";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import type { IssueBriefAction } from "@/lib/issue-prompt";
import { AGENT_TARGETS, type AgentTarget } from "@/lib/prompt-delivery";
import { usePromptAnnouncement, usePromptDelivery } from "@/lib/prompt-delivery-context";
import { useRequestCodeLaunch, type CodeLaunchChoice, type CodeLaunchRequest } from "@/lib/code-launch-context";
import { useStableCallback } from "@/lib/use-stable-callback";
import { BUILD_KIND_ICONS } from "./build-kind-icons";

// Opened from a menu only: its form and dictation stay out of the page's first load.
const CustomPromptDialog = dynamic(
  () => import("./custom-prompt-dialog").then((module) => module.CustomPromptDialog),
  { ssr: false },
);

/** What a prompt asks of the agent: an issue's brief, or fixing or reviewing a pull request, or checking its security findings. */
export type BuildKind = IssueBriefAction | "fix" | "review" | "security";

/** The kinds a selection of issues offers, as one issue does without its comments. */
export type SelectionBuildKind = Exclude<IssueBriefAction, "comments">;

/** Where a prompt goes: minddy's own code agent, a connected app, or the clipboard. */
export type BuildDestination =
  | { kind: "agent" }
  | { kind: "app"; target: AgentTarget }
  | { kind: "copy" };

/** minddy's code agent, as a record launches it. */
export interface BuildAgent {
  /** What the launch dialog opens on: the record's project, and what it is about. */
  target: Pick<CodeLaunchRequest, "projectId" | "chooseProject" | "origin" | "fromFork" | "subject">;
  /** Opens the conversation in the assistant's Code mode and sends the prompt, with what the dialog settled. */
  start: (prompt: string, kind: BuildKind, choice: CodeLaunchChoice) => void;
}

export interface BuildOptions {
  /**
   * The prompt of `kind`: short when the agent reads the record itself
   * through minddy's MCP. Null when there is nothing to build from.
   */
  prompt: (kind: BuildKind, options: { short: boolean; request?: string }) =>
    string | null | Promise<string | null>;
  /** The kinds the menu offers under each destination; omitted, the destinations run `primaryKind`. */
  kinds?: readonly BuildKind[];
  /** The kind the button runs, and the destinations without `kinds`. */
  primaryKind?: BuildKind;
  /** The record has a plan: the plan kind reviews it rather than writes it. */
  hasPlan?: boolean;
  /**
   * Custom at minddy's code agent sends the instructions as they were
   * written, without a prompt around them: the conversation already has the
   * record in context.
   */
  bareCustomInAgent?: boolean;
  /**
   * minddy's code agent, or null where it cannot run (no computer of the
   * person's online, a reader). Choosing it opens the launch dialog
   * (MIN-1331), which asks for the computer and the other settings: the
   * prompt is built, and `onDelivered` runs, once it is confirmed.
   */
  agent: BuildAgent | null;
  /** The Agent button's label where minddy's code agent can run; "Agent" by default. */
  agentLabel?: string;
  /** After a prompt left minddy, whatever the destination. */
  onDelivered?: (kind: BuildKind, destination: BuildDestination) => void;
  /** The toast of a prompt that was only copied; "Prompt copied" by default, or when it returns nothing. */
  copiedMessage?: (kind: BuildKind) => string | undefined;
  /**
   * The record answers ⇧A and ⇧P (`launchAgent`, `handOff`), which run
   * `primaryKind`: its button and menus show the keys on that option alone.
   */
  shortcuts?: boolean;
  /** How many records `kind` moves to “In progress”, named by the toast of an app. */
  movedCount?: (kind: BuildKind) => number;
}

export interface BuildEntry {
  id: string;
  destination: BuildDestination;
  label: string;
  icon: ReactNode;
  /** The keys that run `primaryKind` here: shown on that kind, or on the entry when it has no kinds. */
  shortcut?: string;
}

export interface BuildKindEntry {
  kind: BuildKind;
  label: string;
  icon: ReactNode;
  keywords: string[];
  /** Custom asks for the instructions first. */
  opensDialog: boolean;
}

// Searchable in either language: the menu search matches what people type.
const KIND_KEYWORDS: Record<BuildKind, string[]> = {
  plan: ["plan", "planifier", "cadrer", "scope", "générer", "vérifier", "verify", "review", "check"],
  implement: ["implement", "implémenter", "code", "coder", "build"],
  verify: ["verify", "vérifier", "check", "relire", "review", "bug", "bugs", "implémentation", "implementation"],
  comments: ["comments", "commentaires", "reply", "répondre", "feedback"],
  custom: ["custom", "personnalisé", "personnalise", "prompt", "libre", "autre", "own"],
  fix: ["fix", "corriger", "repair", "failing", "échec", "checks", "ci"],
  review: ["review", "relire", "revue", "pull request", "pr", "bugs", "check"],
  security: ["security", "sécurité", "vulnerability", "faille", "scan", "check"],
};

const DESTINATION_KEYWORDS = ["prompt", "agent", "build", "copy", "copier", "open", "ouvrir", "lancer", "launch"];

function destinationId(destination: BuildDestination): string {
  return destination.kind === "app" ? `app-${destination.target}` : destination.kind;
}

/** ⇧A on the agent, ⇧P on the first other destination: what `launchAgent` and `handOff` pick. */
function withShortcuts(entries: BuildEntry[], shown: boolean): BuildEntry[] {
  if (!shown) return entries;
  const firstOther = entries.find((entry) => entry.destination.kind !== "agent");
  return entries.map((entry) => entry.destination.kind === "agent" ? { ...entry, shortcut: "⇧A" }
    : entry === firstOther ? { ...entry, shortcut: "⇧P" } : entry);
}

/**
 * The Build actions of a record (MIN-1206): one prompt, sent to minddy's
 * code agent, opened in an app connected to minddy's MCP, or copied. The
 * button and the menus read the same destinations, in the same order:
 * the agent, then each connected app, then the clipboard, which is always
 * there. The first is what the button does.
 *
 * The agent is one entry, whatever the computers online: the computer is
 * chosen in the launch dialog it opens, with the other settings (MIN-1331).
 */
export function useBuildActions(options: BuildOptions) {
  const t = useTranslations("PromptDelivery");
  const tCode = useTranslations("CodeAgent");
  const tIssue = useTranslations("IssueUI");
  const tCommon = useTranslations("Common");
  const tPr = useTranslations("PullRequests");
  const delivery = usePromptDelivery();
  const announce = usePromptAnnouncement();
  const { prompt, kinds, primaryKind = "implement", hasPlan = false, bareCustomInAgent = false, agentLabel,
    onDelivered, copiedMessage, movedCount, shortcuts = false } = options;
  const requestLaunch = useRequestCodeLaunch();
  const agent = requestLaunch ? options.agent : null;
  const offersAgent = agent !== null;
  /** An app or the clipboard waiting for the custom instructions; the agent asks for them in its own dialog. */
  const [custom, setCustom] = useState<Exclude<BuildDestination, { kind: "agent" }> | null>(null);

  const entries = useMemo<BuildEntry[]>(() => withShortcuts([
    ...(offersAgent ? [{
      id: "agent", destination: { kind: "agent" } as const, label: t("launchAgent"),
      icon: <HugeiconsIcon icon={CodeSimpleIcon} className="size-4" />,
    }] : []),
    ...delivery.targets.map((target) => ({
      id: `app-${target}`, destination: { kind: "app", target } as const,
      label: t("openIn", { agent: AGENT_TARGETS[target].label }),
      icon: <McpAgentLogo agent={AGENT_TARGETS[target].logo} className="size-4" />,
    })),
    {
      id: "copy", destination: { kind: "copy" } as const, label: tIssue("copyAsPrompt"),
      icon: <HugeiconsIcon icon={Copy01Icon} className="size-4" />,
    },
  ], shortcuts), [offersAgent, delivery.targets, t, tIssue, shortcuts]);

  const kindLabel = useCallback((kind: BuildKind) => (
    kind === "plan" ? tIssue(hasPlan ? "actionReviewPlan" : "actionWritePlan")
      : kind === "implement" ? tIssue("actionImplement")
        : kind === "verify" ? tIssue("actionVerifyImplementation")
          : kind === "comments" ? t("actionComments")
            : kind === "fix" ? tPr("cardFix")
              : kind === "review" ? t("actionReviewPullRequest")
                : kind === "security" ? tPr("securityCheckFindings")
                : tIssue("actionCustomPrompt")
  ), [hasPlan, t, tIssue, tPr]);
  const kindEntries = useMemo<BuildKindEntry[] | null>(() => kinds ? kinds.map((kind) => ({
    kind,
    label: kindLabel(kind),
    icon: <HugeiconsIcon icon={BUILD_KIND_ICONS[kind]} className="size-4" />,
    keywords: KIND_KEYWORDS[kind],
    opensDialog: kind === "custom",
  })) : null, [kinds, kindLabel]);

  // Stable, whatever callbacks the caller passes: a board renders one per card (MIN-316).
  const deliver = useStableCallback(async (destination: Exclude<BuildDestination, { kind: "agent" }>, kind: BuildKind, request?: string) => {
    const text = await prompt(kind, { short: delivery.short, ...(request !== undefined ? { request } : {}) });
    if (!text) return;
    try {
      const outcome = await delivery.deliver(text, destination.kind === "app" ? destination.target : null);
      announce(outcome, copiedMessage?.(kind) ?? tIssue("promptCopied"), movedCount?.(kind) ?? 0);
    } catch {
      toast.error(tCommon("copyFailed"));
      return;
    }
    onDelivered?.(kind, destination);
  });

  /** The dialog is confirmed: the prompt is built now, as the record stands, by the latest render of its owner. */
  const start = useStableCallback(async (target: BuildAgent, kind: BuildKind, choice: CodeLaunchChoice) => {
    const custom = kind === "custom";
    const text = custom && bareCustomInAgent ? choice.instructions
      // The agent reads the record itself, through minddy's MCP.
      : await prompt(kind, { short: true, ...(custom ? { request: choice.instructions } : {}) });
    if (!text) return;
    target.start(text, kind, choice);
    onDelivered?.(kind, { kind: "agent" });
  });

  /** Opens the launch dialog on the record: nothing starts until it is confirmed. */
  const askLaunch = useStableCallback((kind: BuildKind) => {
    if (!agent || !requestLaunch) return;
    requestLaunch({
      ...agent.target,
      // Custom is told by the field that asks for it.
      ...(kinds && kind !== "custom" ? { action: kindLabel(kind) } : {}),
      asksInstructions: kind === "custom",
      launch: (choice) => start(agent, kind, choice),
    });
  });

  /** Runs `kind` at `destination`: the agent asks for its settings first, and custom for the instructions. */
  const run = useCallback((destination: BuildDestination, kind: BuildKind = primaryKind) => {
    if (destination.kind === "agent") askLaunch(kind);
    else if (kind === "custom") setCustom(destination);
    else void deliver(destination, kind);
  }, [deliver, askLaunch, primaryKind]);

  /** ⇧P: the first app connected to minddy's MCP, else the clipboard. minddy's own agent is ⇧A. */
  const handOff = useCallback((kind: BuildKind = primaryKind) => {
    const entry = entries.find((candidate) => candidate.destination.kind !== "agent");
    if (entry) run(entry.destination, kind);
  }, [entries, run, primaryKind]);

  /** ⇧A: the launch dialog of minddy's agent. Says so when no computer can run it. */
  const launchAgent = useCallback((kind: BuildKind = primaryKind) => {
    const entry = entries.find((candidate) => candidate.destination.kind === "agent");
    if (!entry) {
      toast.error(tCode("noComputerToLaunch"));
      return;
    }
    run(entry.destination, kind);
  }, [entries, run, primaryKind, tCode]);

  const primary = entries[0];
  // The Agent button's label: the caller's own where minddy's agent can run.
  const label = agent ? agentLabel ?? tCode("build") : tCode("build");

  /**
   * The destinations as menu entries (⋯ menus, right-click, palette), each
   * with the kinds as a submenu. They stay one group, the copy included: the
   * menu sets the group apart from what follows it.
   */
  const menuActions = useMemo<ContextMenuAction[]>(() => entries.map((entry) => ({
    id: `build-${entry.id}`,
    label: entry.label,
    keywords: DESTINATION_KEYWORDS,
    icon: entry.icon,
    ...(kindEntries ? {
      children: kindEntries.map((kind) => ({
        id: `build-${entry.id}-${kind.kind}`,
        label: kind.label,
        keywords: kind.keywords,
        icon: kind.icon,
        ...(entry.shortcut && kind.kind === primaryKind ? { shortcut: entry.shortcut } : {}),
        transfersFocus: kind.opensDialog || entry.destination.kind === "agent",
        onSelect: () => run(entry.destination, kind.kind),
      })),
    } : {
      ...(entry.shortcut ? { shortcut: entry.shortcut } : {}),
      transfersFocus: entry.destination.kind === "agent",
      onSelect: () => run(entry.destination),
    }),
  })), [entries, kindEntries, primaryKind, run]);

  const dialog = (
    <CustomPromptDialog
      open={custom !== null}
      onOpenChange={(open) => {
        if (!open) setCustom(null);
      }}
      submitLabel={custom ? entries.find((entry) => destinationId(entry.destination) === destinationId(custom))?.label
        ?? tIssue("copyAsPrompt") : tIssue("copyAsPrompt")}
      onSubmit={(instructions) => {
        if (custom) void deliver(custom, "custom", instructions);
      }}
    />
  );

  return {
    /** The destinations, in the order the button and the menus offer them. */
    entries,
    /** The kinds each destination offers, or null for a single prompt. */
    kindEntries,
    /** The first destination: where a direct gesture, such as a card's comment count, hands the prompt. */
    primary,
    /** The Agent button's label. */
    label,
    primaryKind,
    run,
    handOff,
    launchAgent,
    menuActions,
    /** The custom instructions dialog of an app or the clipboard: render it once, next to what offers the actions. */
    dialog,
    /** The dialog is open: shortcuts under it hold off. */
    dialogOpen: custom !== null,
  };
}

export type BuildActions = ReturnType<typeof useBuildActions>;

/**
 * A selection's prompts at one destination (MIN-833, MIN-1206): plan,
 * implement, verify, custom, as on one issue. minddy's code agent takes the
 * whole selection in one conversation.
 */
export function selectionPromptSubmenu({
  id,
  label,
  icon,
  labels,
  shortcuts,
  transfersFocus = false,
  onSelect,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  labels: Record<SelectionBuildKind, string>;
  shortcuts?: Partial<Record<SelectionBuildKind, string>>;
  /** Every kind opens a dialog, not Custom alone. */
  transfersFocus?: boolean;
  onSelect: (kind: SelectionBuildKind) => void;
}): ContextMenuAction {
  const kinds = ["plan", "implement", "verify", "custom"] as const;
  return {
    id,
    label,
    keywords: DESTINATION_KEYWORDS,
    icon,
    children: kinds.map((kind) => ({
      id: `${id}-${kind}`,
      label: labels[kind],
      keywords: KIND_KEYWORDS[kind],
      icon: <HugeiconsIcon icon={BUILD_KIND_ICONS[kind]} className="size-4" />,
      transfersFocus: transfersFocus || kind === "custom",
      ...(shortcuts?.[kind] ? { shortcut: shortcuts[kind] } : {}),
      onSelect: () => onSelect(kind),
    })),
  };
}

/** The label and icon of a destination other than the agent, for menus built outside `useBuildActions`. */
export function useBuildDestinationLabels() {
  const t = useTranslations("PromptDelivery");
  const tIssue = useTranslations("IssueUI");
  return useCallback((target: AgentTarget | null) => target
    ? { label: t("openIn", { agent: AGENT_TARGETS[target].label }),
      icon: <McpAgentLogo agent={AGENT_TARGETS[target].logo} className="size-4" /> }
    : { label: tIssue("copyAsPrompt"), icon: <HugeiconsIcon icon={Copy01Icon} className="size-4" /> },
  [t, tIssue]);
}

/** A kind's icon, for menus built outside `useBuildActions`. */
export function buildKindIcon(kind: BuildKind): ReactNode {
  return <HugeiconsIcon icon={BUILD_KIND_ICONS[kind]} className="size-4" />;
}
