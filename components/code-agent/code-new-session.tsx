"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChatInput, type ChatInputHandle } from "@/components/assistant/chat-input";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { CODE_AGENT_CLI_LABELS, type CodeAgentCapabilities, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import { defaultCodeCli, readCodeCliPreference, writeCodeCliPreference } from "@/lib/code-agent/cli-preference";
import type { CodeStartFailure } from "@/lib/code-agent/desktop";
import type { CodeSessionOrigin } from "@/lib/code-agent/sessions";
import { useCodeClis, useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { codeWorkspaceRequest } from "@/lib/code-agent/workspace-request";
import { createCodeSessionApi, deleteCodeSessionApi } from "@/lib/code-sessions-api";
import { cn } from "@/lib/utils";
import { CodeModelPicker } from "./code-model-picker";
import { CODE_AGENTS_SETTINGS_HREF, CodeStartProblem } from "./code-start-problem";

const TITLE_MAX = 200;

/** A conversation's title: the first line of its first message. */
function titleOf(text: string): string | null {
  const line = text.trim().split("\n")[0]?.trim() ?? "";
  if (!line) return null;
  return line.length > TITLE_MAX ? `${line.slice(0, TITLE_MAX - 1)}…` : line;
}

/**
 * Starts a code agent conversation (MIN-1132), in the desktop app only:
 * the CLI it talks to (the one last picked on this computer by default), the
 * model and reasoning, and the first message, which an entry point may
 * prefill. The CLI starts in the worktree of the issue, of the pull
 * request's branch or of the conversation alone; `branch` names the branch
 * that worktree gets the first time. Once the CLI took the message,
 * `onStarted` hands the new session to the chat. A CLI missing or signed out,
 * or a project without its repository folder here, says so and offers the
 * fix.
 */
export function CodeNewSession({
  projectId,
  origin,
  issueId = null,
  pullRequestId = null,
  branch = null,
  fromFork = false,
  initialMessage,
  onStarted,
  className,
}: {
  projectId: string;
  origin: CodeSessionOrigin;
  issueId?: string | null;
  pullRequestId?: string | null;
  /** The issue's suggested branch, or the pull request's head. */
  branch?: string | null;
  /** The pull request's head is in a fork. */
  fromFork?: boolean;
  initialMessage?: string;
  onStarted: (sessionId: string) => void;
  className?: string;
}) {
  const t = useTranslations("CodeAgent");
  const { bridge, statuses } = useCodeClis();
  const { repo, loaded: repoLoaded } = useCodeRepo(projectId);
  const [cli, setCli] = useState<CodeAgentCli | null>(null);
  const [capabilities, setCapabilities] = useState<CodeAgentCapabilities | null>(null);
  const [choice, setChoice] = useState<{ model: string | null; effort: string | null }>({ model: null, effort: null });
  const [problem, setProblem] = useState<{ reason: CodeStartFailure; message?: string } | null>(null);
  const [starting, setStarting] = useState(false);
  const inputRef = useRef<ChatInputHandle>(null);

  const installed = (statuses ?? []).filter((status) => status.installed);
  const selected = installed.find((status) => status.cli === cli) ?? null;

  useEffect(() => {
    if (statuses && cli === null) setCli(defaultCodeCli(statuses, readCodeCliPreference()));
  }, [statuses, cli]);

  useEffect(() => {
    if (!bridge || !cli) return;
    let current = true;
    setCapabilities(null);
    setChoice({ model: null, effort: null });
    void bridge.capabilities(cli, projectId).then((declared) => {
      if (current) setCapabilities(declared);
    }).catch(() => {});
    return () => {
      current = false;
    };
  }, [bridge, cli, projectId]);

  if (!bridge) return null;
  if (!statuses) return <RowsSkeleton rows={2} className={cn("gap-3 p-4", className)} />;

  if (installed.length === 0 || !cli) {
    return (
      <div className={cn("flex flex-col items-start gap-3 p-4 text-sm", className)}>
        <p className="text-muted-foreground">{t("noCli")}</p>
        <Button asChild variant="outline" size="sm">
          <Link href={CODE_AGENTS_SETTINGS_HREF}>{t("openSettings")}</Link>
        </Button>
      </div>
    );
  }

  const blocked = selected?.signedIn === false ? "signed_out" : repoLoaded && !repo ? "no_repo" : null;
  const shownProblem: { reason: CodeStartFailure | "signed_out"; message?: string } | null =
    blocked ? { reason: blocked } : problem;

  const start = async (text: string) => {
    const message = text.trim();
    if (!message || starting) return false;
    setStarting(true);
    setProblem(null);
    let created: string | null = null;
    /** The message never reached the CLI: the empty conversation goes away with no trace. */
    const fail = (reason: CodeStartFailure, detail?: string) => {
      if (created) {
        void bridge.close(created).catch(() => {});
        void deleteCodeSessionApi(created).catch(() => {});
      }
      setProblem({ reason, ...(detail ? { message: detail } : {}) });
      return false;
    };
    try {
      const deviceId = await bridge.deviceId();
      if (!deviceId) return fail("unsupported");
      const session = await createCodeSessionApi({
        projectId, origin, issueId, pullRequestId, cli, deviceId,
        cliVersion: selected?.version ?? null,
        title: titleOf(message),
        model: choice.model,
        effort: choice.effort,
      });
      created = session.id;
      const result = await bridge.start({
        sessionId: session.id, projectId, cli, model: choice.model, effort: choice.effort, resumeId: null, nextSeq: 0,
        workspace: codeWorkspaceRequest(session, { branch, fromFork }),
      });
      if (!result.ok) return fail(result.reason, result.message);
      if (!(await bridge.send({ sessionId: session.id, text: message, model: choice.model, effort: choice.effort }))) {
        return fail("failed");
      }
      created = null;
      writeCodeCliPreference(cli);
      onStarted(session.id);
      return true;
    } catch (error) {
      return fail("failed", error instanceof Error ? error.message : String(error));
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {installed.length > 1 ? (
        <SegmentedControl
          ariaLabel={t("cliPickerLabel")}
          options={installed.map((status) => ({ value: status.cli, label: CODE_AGENT_CLI_LABELS[status.cli] }))}
          value={cli}
          onChange={(next) => {
            setCli(next);
            setProblem(null);
          }}
        />
      ) : null}
      {shownProblem ? (
        <CodeStartProblem
          reason={shownProblem.reason}
          message={shownProblem.message}
          cli={cli}
          projectId={projectId}
          onFixed={() => setProblem(null)}
        />
      ) : null}
      <ChatInput
        ref={inputRef}
        className="px-0 py-0 pb-0"
        placeholder={t("composerPlaceholder", { cli: CODE_AGENT_CLI_LABELS[cli] })}
        initialValue={initialMessage}
        onSend={(text) => {
          void start(text).then((started) => {
            if (!started) inputRef.current?.fill(text);
          });
        }}
        disabled={starting}
        sendDisabled={blocked !== null}
        sendDisabledTooltip={blocked === "no_repo" ? t("repoMissing") : t("cliSignedOut", { cli: CODE_AGENT_CLI_LABELS[cli] })}
        beam={starting}
        hideAttach
      />
      <div className="-mt-1 -ml-2.5">
        <CodeModelPicker
          capabilities={capabilities}
          model={choice.model}
          effort={choice.effort}
          onChange={(model, effort) => setChoice({ model, effort })}
          disabled={starting}
        />
      </div>
    </div>
  );
}
