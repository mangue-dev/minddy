"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CodeSimpleIcon, Comment01Icon, Copy01Icon, Edit01Icon, FileSearchIcon, Search01Icon, TaskDone01Icon, Wrench01Icon,
} from "@hugeicons/core-free-icons";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import type { IssueBriefAction } from "@/lib/issue-prompt";
import { AGENT_TARGETS, type AgentTarget } from "@/lib/prompt-delivery";
import { usePromptAnnouncement, usePromptDelivery } from "@/lib/prompt-delivery-context";
import { useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { CodeMachineGlyph, useCodeMachineName } from "@/components/code-agent/code-machine";
import { useStableCallback } from "@/lib/use-stable-callback";

// Opened from a menu only: its form and dictation stay out of the page's first load.
const CustomPromptDialog = dynamic(
  () => import("./custom-prompt-dialog").then((module) => module.CustomPromptDialog),
  { ssr: false },
);

/** What a prompt asks of the agent: an issue's brief, or fixing or reviewing a pull request. */
export type BuildKind = IssueBriefAction | "fix" | "review";

/** The kinds a selection of issues offers, as one issue does without its comments. */
export type SelectionBuildKind = Exclude<IssueBriefAction, "comments">;

/** Where a prompt goes: minddy's own code agent, a connected app, or the clipboard. */
export type BuildDestination =
  /** `deviceId`: the machine it runs on, when the menu offered several (MIN-1212). */
  | { kind: "agent"; deviceId?: string }
  | { kind: "app"; target: AgentTarget }
  | { kind: "copy" };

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
   * Custom at minddy's code agent opens its composer empty rather than
   * asking for the instructions first: the conversation already has the
   * record in context, so the composer takes them.
   */
  customInAgent?: boolean;
  /**
   * Prepares minddy's code agent with the prompt, in the assistant's Code
   * mode, on the machine picked (`deviceId`) when the menu offered one; null
   * where it cannot run (no machine of the person's online, a reader).
   */
  agent: ((prompt: string, kind: BuildKind, deviceId?: string) => void) | null;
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
};

const KIND_ICONS: Record<BuildKind, typeof TaskDone01Icon> = {
  plan: TaskDone01Icon,
  implement: CodeSimpleIcon,
  verify: Search01Icon,
  comments: Comment01Icon,
  custom: Edit01Icon,
  fix: Wrench01Icon,
  review: FileSearchIcon,
};

const DESTINATION_KEYWORDS = ["prompt", "agent", "build", "copy", "copier", "open", "ouvrir", "lancer", "launch"];

function destinationId(destination: BuildDestination): string {
  if (destination.kind === "app") return `app-${destination.target}`;
  if (destination.kind === "agent" && destination.deviceId) return `agent-${destination.deviceId}`;
  return destination.kind;
}

/** ⇧A on the first agent destination, ⇧P on the first other one: what `launchAgent` and `handOff` pick. */
function withShortcuts(entries: BuildEntry[], shown: boolean): BuildEntry[] {
  if (!shown) return entries;
  const firstAgent = entries.find((entry) => entry.destination.kind === "agent");
  const firstOther = entries.find((entry) => entry.destination.kind !== "agent");
  return entries.map((entry) => entry === firstAgent ? { ...entry, shortcut: "⇧A" }
    : entry === firstOther ? { ...entry, shortcut: "⇧P" } : entry);
}

/**
 * The Build actions of a record (MIN-1206): one prompt, sent to minddy's
 * code agent, opened in an app connected to minddy's MCP, or copied. The
 * button and the menus read the same destinations, in the same order:
 * the agent, then each connected app, then the clipboard, which is always
 * there. The first is what the button does.
 *
 * The agent runs on any machine of the person's online (MIN-1212): one entry
 * names the machine, and several machines online make one entry each.
 */
export function useBuildActions(options: BuildOptions) {
  const t = useTranslations("PromptDelivery");
  const tCode = useTranslations("CodeAgent");
  const tIssue = useTranslations("IssueUI");
  const tCommon = useTranslations("Common");
  const tPr = useTranslations("PullRequests");
  const delivery = usePromptDelivery();
  const announce = usePromptAnnouncement();
  const { prompt, kinds, primaryKind = "implement", hasPlan = false, customInAgent = false, agent, agentLabel,
    onDelivered, copiedMessage, movedCount, shortcuts = false } = options;
  const [custom, setCustom] = useState<BuildDestination | null>(null);
  const tMachines = useTranslations("CodeMachines");
  const machineName = useCodeMachineName();
  const { machines, localId } = useCodeAgentMachines({ enabled: agent !== null });

  const entries = useMemo<BuildEntry[]>(() => withShortcuts([
    ...(!agent ? [] : machines.length === 0 ? [{
      id: "agent", destination: { kind: "agent" } as const, label: t("launchAgent"),
      icon: <HugeiconsIcon icon={CodeSimpleIcon} className="size-4" />,
    }] : machines.map((machine) => {
      const name = machine.id === localId ? tMachines("thisComputer", { name: machineName(machine) }) : machineName(machine);
      return {
        id: `agent-${machine.id}`, destination: { kind: "agent", deviceId: machine.id } as const,
        label: t("launchAgentOn", { machine: name }),
        icon: <CodeMachineGlyph device={machine} />,
      };
    })),
    ...delivery.targets.map((target) => ({
      id: `app-${target}`, destination: { kind: "app", target } as const,
      label: t("openIn", { agent: AGENT_TARGETS[target].label }),
      icon: <McpAgentLogo agent={AGENT_TARGETS[target].logo} className="size-4" />,
    })),
    {
      id: "copy", destination: { kind: "copy" } as const, label: tIssue("copyAsPrompt"),
      icon: <HugeiconsIcon icon={Copy01Icon} className="size-4" />,
    },
  ], shortcuts), [agent, machines, localId, machineName, tMachines, delivery.targets, t, tIssue, shortcuts]);

  const kindEntries = useMemo<BuildKindEntry[] | null>(() => kinds ? kinds.map((kind) => ({
    kind,
    label: kind === "plan" ? tIssue(hasPlan ? "actionReviewPlan" : "actionWritePlan")
      : kind === "implement" ? tIssue("actionImplement")
        : kind === "verify" ? tIssue("actionVerifyImplementation")
          : kind === "comments" ? t("actionComments")
            : kind === "fix" ? tPr("cardFix")
              : kind === "review" ? t("actionReviewPullRequest")
                : tIssue("actionCustomPrompt"),
    icon: <HugeiconsIcon icon={KIND_ICONS[kind]} className="size-4" />,
    keywords: KIND_KEYWORDS[kind],
    opensDialog: kind === "custom",
  })) : null, [kinds, hasPlan, t, tIssue, tPr]);

  // Stable, whatever callbacks the caller passes: a board renders one per card (MIN-316).
  const deliver = useStableCallback(async (destination: BuildDestination, kind: BuildKind, request?: string) => {
    const toAgent = destination.kind === "agent";
    const text = await prompt(kind, { short: toAgent || delivery.short, ...(request !== undefined ? { request } : {}) });
    if (!text) return;
    if (destination.kind === "agent") {
      if (destination.deviceId) agent?.(text, kind, destination.deviceId);
      else agent?.(text, kind);
    } else {
      try {
        const outcome = await delivery.deliver(text, destination.kind === "app" ? destination.target : null);
        announce(outcome, copiedMessage?.(kind) ?? tIssue("promptCopied"), movedCount?.(kind) ?? 0);
      } catch {
        toast.error(tCommon("copyFailed"));
        return;
      }
    }
    onDelivered?.(kind, destination);
  });

  /** Runs `kind` at `destination`; custom asks for the instructions first, unless the agent's composer takes them. */
  const run = useCallback((destination: BuildDestination, kind: BuildKind = primaryKind) => {
    if (kind === "custom" && customInAgent && destination.kind === "agent") {
      if (destination.deviceId) agent?.("", kind, destination.deviceId);
      else agent?.("", kind);
    } else if (kind === "custom") setCustom(destination);
    else void deliver(destination, kind);
  }, [deliver, primaryKind, customInAgent, agent]);

  /** ⇧P: the first app connected to minddy's MCP, else the clipboard. minddy's own agent is ⇧A. */
  const handOff = useCallback((kind: BuildKind = primaryKind) => {
    const entry = entries.find((candidate) => candidate.destination.kind !== "agent");
    if (entry) run(entry.destination, kind);
  }, [entries, run, primaryKind]);

  /**
   * ⇧A: minddy's agent at once, on this computer when it can run it, else on
   * the first computer of the person's online. Says so when none can.
   */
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
        transfersFocus: kind.opensDialog,
        onSelect: () => run(entry.destination, kind.kind),
      })),
    } : {
      ...(entry.shortcut ? { shortcut: entry.shortcut } : {}),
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
    /** The custom instructions dialog: render it once, next to what offers the actions. */
    dialog,
    /** The dialog is open: shortcuts under it hold off. */
    dialogOpen: custom !== null,
  };
}

export type BuildActions = ReturnType<typeof useBuildActions>;

/**
 * A selection's prompts at one destination (MIN-833, MIN-1206): plan,
 * implement, verify, custom, as on one issue. minddy's code agent works on
 * one issue at a time, so a selection goes to an app or the clipboard.
 */
export function selectionPromptSubmenu({
  id,
  label,
  icon,
  labels,
  shortcuts,
  onSelect,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  labels: Record<SelectionBuildKind, string>;
  shortcuts?: Partial<Record<SelectionBuildKind, string>>;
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
      icon: <HugeiconsIcon icon={KIND_ICONS[kind]} className="size-4" />,
      transfersFocus: kind === "custom",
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
  return <HugeiconsIcon icon={KIND_ICONS[kind]} className="size-4" />;
}
