"use client";

// ⇧P on a ticket SELECTION (MIN-539): ONE combined prompt for every checked
// ticket, copied to the clipboard for the user's own coding agent — never one
// prompt per ticket. The boards mount this hook once per surface; the same
// callback is handed to the selection pill, which exposes it as a
// command-palette bulk row. ⇧A launches minddy's code agent on the selection,
// in one conversation, through the same dialog as on one ticket.
//
// Keyboard arbitration follows “@” (lib/ask-numo-context.tsx): while a
// selection is up, the pill is the current mode and the selection outranks
// the hovered card. The per-card handlers (lib/keyboard/hover-keys.ts via
// components/issue-field-shortcuts.tsx) consult selectionKeysActive() at
// keystroke time and stand down WITHOUT consuming, so this file's single
// window listener owns ⇧P and ⇧A wherever the pointer rests; with no selection
// nothing changes.
//
// Like the “@” listener, the listener is mounted ONCE per surface and reads
// the selection, the translators and the callbacks through refs: it must
// never lag one render behind the state it acts on.

import { useCallback, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { issueCodeDraft, issuesCodeDraft } from "@/lib/code-agent/code-draft";
import { resolveCodeAutoOpenPr } from "@/lib/code-agent/pull-request-preferences";
import { turnKindOf } from "@/lib/code-agent/turn-kind";
import { useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { useRequestCodeLaunch } from "@/lib/code-launch-context";
import { useStableCallback } from "@/lib/use-stable-callback";
import { hasVisibleOpenDialog } from "@/lib/visible-overlays";
import { eventKey } from "@/lib/keyboard/event-key";
import { isTypingTarget, useChordPrefixForEvents } from "@/lib/keyboard/keyboard-context";
import {
  acquireSelectionKeys,
  selectionKeysActive,
} from "@/lib/keyboard/selection-keys";
import {
  issuePromptFor,
  multiIssuePromptFor,
  suggestedBranchName,
  type IssuePromptInput,
  type MultiIssueAction,
} from "@/lib/issue-prompt";
import type { AgentTarget } from "@/lib/prompt-delivery";
import { usePromptAnnouncement, usePromptDelivery } from "@/lib/prompt-delivery-context";
import { issueIdentifier, sortedIdentifierList } from "@/lib/issue-constants";
import {
  loadIssuePromptContext,
  prefetchIssuePromptContext,
  UNAVAILABLE_FORGE_CONTEXT,
} from "@/lib/issue-prompt-context";
import {
  resolvePromptCopyAutoStart,
  shouldAutoStartOnPromptCopy,
} from "@/lib/prompt-copy-auto-start";
import { useAuth } from "@/lib/auth-context";
import type { Issue, IssueUpdateInput } from "@/lib/types";

export interface BulkSelectionActionsOptions {
  /** The surface's current selection — empty when it has none. */
  selectedIssues: Issue[];
  /** Per-issue prompt context (relations, categories) the surface resolves;
      called with the auto-start-adjusted issue when one applies (MIN-20). */
  buildInput: (issue: Issue) => IssuePromptInput;
  /** Field writes for the MIN-20 auto-start of a copied prompt. */
  onUpdateIssue?: (issue: Issue, patch: IssueUpdateInput) => void;
}

export function useBulkSelectionActions({
  selectedIssues,
  buildInput,
  onUpdateIssue,
}: BulkSelectionActionsOptions) {
  const tBulk = useTranslations("BulkActions");
  // The single-ticket “Copy identifier” says the same on a failed copy.
  const tCommon = useTranslations("Common");
  const tCode = useTranslations("CodeAgent");
  const tCodeRef = useRef(tCode);
  tCodeRef.current = tCode;
  const { user } = useAuth();

  // Mirror refs — the listener subscribes once and always reads the current
  // values (same pattern as the “@” listener of lib/ask-numo-context.tsx).
  const selectionRef = useRef(selectedIssues);
  selectionRef.current = selectedIssues;
  const buildInputRef = useRef(buildInput);
  buildInputRef.current = buildInput;
  const onUpdateIssueRef = useRef(onUpdateIssue);
  onUpdateIssueRef.current = onUpdateIssue;
  const userRef = useRef(user);
  userRef.current = user;
  const tBulkRef = useRef(tBulk);
  tBulkRef.current = tBulk;
  const tCommonRef = useRef(tCommon);
  tCommonRef.current = tCommon;
  const promptDelivery = usePromptDelivery();
  const promptDeliveryRef = useRef(promptDelivery);
  promptDeliveryRef.current = promptDelivery;
  const announcePrompt = usePromptAnnouncement();
  const announcePromptRef = useRef(announcePrompt);
  announcePromptRef.current = announcePrompt;

  // A selection owns ⇧P and ⇧A for as long as it exists: the gate the per-card
  // handlers stand down on. Acquire/release on the boolean only, so editing
  // the selection (2 → 3 tickets) never leaks a count.
  const hasSelection = selectedIssues.length > 0;
  useEffect(() => {
    if (!hasSelection) return;
    return acquireSelectionKeys();
  }, [hasSelection]);

  // A selection is about to be copied (⇧P, bulk actions): warm its forge
  // context so the copy never waits on it (MIN-723).
  const selectedIdsKey = selectedIssues.map((issue) => issue.id).join(",");
  useEffect(() => {
    if (selectedIdsKey) prefetchIssuePromptContext(selectedIdsKey.split(","));
  }, [selectedIdsKey]);

  /**
   * One combined prompt for the whole selection, copied to the clipboard, or
   * opened in `target` when it is a connected app (MIN-1206).
   * Implementing (⇧P) repeats the single-ticket side effects per ticket: a
   * waiting automation chain is canceled (MIN-147), and — when the account
   * preference is on (MIN-20) — tickets still pre-work move to “In progress”,
   * the prompt describing the REAL state after the move. Planning, verifying
   * and a custom request start nothing, as for one ticket (MIN-833).
   */
  const copyPrompt = useCallback(async (
    action: MultiIssueAction = "implement", request?: string, target: AgentTarget | null = null,
  ) => {
    const issues = selectionRef.current;
    if (issues.length === 0) return;
    const autoStart =
      action === "implement" && resolvePromptCopyAutoStart(userRef.current?.user_metadata);
    const moved = new Set<string>();
    for (const issue of issues) {
      if (autoStart && shouldAutoStartOnPromptCopy(issue.status)) {
        moved.add(issue.id);
      }
    }
    // Pull requests and repository per issue (MIN-719), warmed with the
    // selection and waited for only briefly (MIN-723); an issue it could not
    // load in time says so in its block.
    // A short prompt only names the tickets, so it skips that read.
    const delivery = promptDeliveryRef.current;
    const forge = delivery.short
      ? null
      : await loadIssuePromptContext(issues.map((issue) => issue.id));
    const prompt = multiIssuePromptFor(
      issues.map((issue) => ({
        ...buildInputRef.current(
          moved.has(issue.id) ? { ...issue, status: "in_progress" } : issue,
        ),
        ...(forge ? (forge.get(issue.id) ?? UNAVAILABLE_FORGE_CONTEXT) : {}),
        openPullRequest: resolveCodeAutoOpenPr(userRef.current?.user_metadata),
      })),
      action,
      { short: delivery.short, request },
    );
    const outcome = await delivery.deliver(prompt, target);
    const count = issues.length;
    for (const issue of issues) {
      if (moved.has(issue.id)) {
        onUpdateIssueRef.current?.(issue, { status: "in_progress" });
      }
    }
    const copied = moved.size > 0
      ? "promptCopiedMoved"
      : action === "plan"
        ? "planPromptCopied"
        : action === "verify" ? "verifyPromptCopied" : "promptCopied";
    announcePromptRef.current(outcome, tBulkRef.current(copied, { count }), moved.size);
  }, []);

  /** The selection's identifiers, comma-separated and smallest first (MIN-833). */
  const copyIdentifiers = useCallback(async () => {
    const issues = selectionRef.current;
    if (issues.length === 0) return;
    const list = sortedIdentifierList(
      issues.map((issue) => ({
        projectKey: buildInputRef.current(issue).projectKey,
        number: issue.number,
      })),
    );
    try {
      await navigator.clipboard.writeText(list);
      toast.success(list);
    } catch {
      toast.error(tCommonRef.current("copyFailed"));
    }
  }, []);

  // minddy's code agent on the selection: one conversation for all of it. It
  // needs a computer online, and a project of the selection to work in.
  const projectIds = new Set(selectedIssues.map((issue) => issue.project_id));
  const machines = useCodeAgentMachines({
    enabled: hasSelection, projectId: projectIds.size === 1 ? selectedIssues[0].project_id : undefined,
  });
  const assistant = useOptionalAssistantPanelActions();
  const requestLaunch = useRequestCodeLaunch();
  const agentReady = machines.available && assistant !== null && requestLaunch !== null;
  const agentReadyRef = useRef(agentReady);
  agentReadyRef.current = agentReady;

  /**
   * Opens the launch dialog on the selection (⇧A, its menu), as for one issue
   * (MIN-1331): the combined prompt is built, and the issues it implements
   * move, once it is confirmed.
   */
  const launchAgent = useStableCallback((action: MultiIssueAction = "implement") => {
    const issues = selectionRef.current;
    const [first] = issues;
    if (!first || !requestLaunch || !assistant) return;
    const targets = issues.map((issue) => {
      const identifier = issueIdentifier(buildInputRef.current(issue).projectKey, issue.number);
      return { issueId: issue.id, projectId: issue.project_id, identifier, title: issue.title, branch: suggestedBranchName(identifier, issue.title) };
    });
    const alone = targets.length === 1;
    requestLaunch({
      projectId: first.project_id,
      // Issues of several projects: the agent works in the one the person picks.
      chooseProject: issues.some((issue) => issue.project_id !== first.project_id),
      origin: alone ? "issue" : "free",
      subject: alone ? `${targets[0].identifier} ${first.title}` : targets.map((target) => target.identifier).join(", "),
      action: action === "custom" ? undefined
        : tBulkRef.current(action === "plan" ? "actionWriteOrReviewPlans" : action === "verify" ? "actionVerifyImplementations" : "actionImplement"),
      asksInstructions: action === "custom",
      launch: (choice) => {
        const moved = action === "implement" && resolvePromptCopyAutoStart(userRef.current?.user_metadata)
          ? issues.filter((issue) => shouldAutoStartOnPromptCopy(issue.status)) : [];
        const inputs = issues.map((issue) => ({
          ...buildInputRef.current(moved.includes(issue) ? { ...issue, status: "in_progress" } : issue),
          openPullRequest: resolveCodeAutoOpenPr(userRef.current?.user_metadata),
        }));
        // The agent reads the issues itself, through minddy's MCP.
        const options = { short: true, ...(action === "custom" ? { request: choice.instructions } : {}) };
        const kind = turnKindOf(action, { hasPlan: issues.every((issue) => !!issue.plan?.trim()) });
        assistant.open({ codeDraft: {
          ...(alone ? issueCodeDraft(targets[0], issuePromptFor(inputs[0], action, options), kind)
            : issuesCodeDraft(targets, choice.projectId, multiIssuePromptFor(inputs, action, options), kind)),
          withoutFolder: choice.withoutFolder,
        } });
        for (const issue of moved) onUpdateIssueRef.current?.(issue, { status: "in_progress" });
      },
    });
  });

  // THE listener: ⇧P and ⇧A act on the selection when there is one. Everything
  // else — typing targets, an armed G-chord, modified combos — is left alone.
  const chordPrefixRef = useChordPrefixForEvents();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selectionKeysActive()) return;
      if (!e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      if (chordPrefixRef.current !== null) return;
      const key = eventKey(e);
      if (key !== "p" && key !== "a") return;
      // Launching asks for the settings in a dialog: not over another one.
      if (key === "a" && (e.repeat || hasVisibleOpenDialog())) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (key === "p") void copyPrompt();
      else if (agentReadyRef.current) launchAgent();
      else toast.error(tCodeRef.current("noComputerToLaunch"));
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [copyPrompt, launchAgent]);

  return { copyPrompt, copyIdentifiers, launchAgent: agentReady ? launchAgent : null };
}
