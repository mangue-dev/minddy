"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, LockIcon } from "@hugeicons/core-free-icons";

import { useCodeThread } from "@/components/code-agent/code-thread-context";
import { ROUTINE_ICON } from "@/components/feature-icons";
import { AppIcon } from "@/components/icon";
import { useMentionLinks } from "@/components/mention-links";
import { MentionRow, RecordRow } from "@/components/mention-row";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { routineHref } from "@/lib/app-urls";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useAuth } from "@/lib/auth-context";
import { freeCodeDraft } from "@/lib/code-agent/code-draft";
import { useCodeProjectChoices } from "@/lib/code-agent/use-code-projects";
import { createIssueApi } from "@/lib/issues-api";
import { refreshResolvedMention, useResolvedMentionLabel } from "@/lib/mention-resolution";
import { createPageApi } from "@/lib/pages-api";
import { projectWorkflowsKey } from "@/lib/query-keys";
import { MONTHLY_CADENCE } from "@/lib/routine-schedule";
import { useRoutinesQuery } from "@/lib/use-routines-query";
import { buildWorkflowPrompt, type WorkflowUse } from "@/lib/workflow-prompt";
import { undoWorkflowApi } from "@/lib/workflows-api";
import type { ResultRecord, WorkflowResult } from "@/lib/workflows/result";
import { resultActions, resultRecordId, type ResultAction } from "@/lib/workflows/result-actions";
import { resultMarkdown } from "@/lib/workflows/result-markdown";
import { useBuiltinWorkflows, useProjectWorkflows, type ShownWorkflow } from "@/lib/workflows/use-workflows";
import { cn } from "@/lib/utils";
import { ResultBlockView, ResultWords } from "./result-blocks";
import { WorkflowDialog } from "./workflow-dialog";
import { WorkflowGlyph } from "./workflow-icon";

const CreateRoutineWizard = dynamic(
  () => import("@/components/routines/create-routine-wizard").then((module) => module.CreateRoutineWizard), { ssr: false });

const NO_RECORDS: readonly ResultRecord[] = [];

/** What a workflow ends with (MIN-1284): the agent's words, the records it touched, and what to do next. */
export function ResultCard({ callId, result }: { callId: string; result: WorkflowResult }) {
  const { conversation } = useCodeThread();
  const { sessionId, projectId } = conversation;
  const issue = useCreatedRecord(sessionId, callId, "issue");
  const page = useCreatedRecord(sessionId, callId, "page");
  const records: ResultRecord[] = [
    ...result.records ?? NO_RECORDS,
    ...(issue.id ? [{ type: "issue" as const, id: issue.id }] : []),
    ...(page.id ? [{ type: "page" as const, id: page.id }] : []),
  ];
  const { workflows } = useProjectWorkflows(projectId);
  const builtin = useBuiltinWorkflows();
  const saved = result.records?.find((record) => record.type === "workflow");
  const { workflows: beside } = useProjectWorkflows(saved?.project_id ?? projectId);
  const savedWorkflow = saved ? beside.find((workflow) => workflow.id === saved.id) ?? null : null;
  return (
    <section
      {...GROUP_SURFACE}
      data-workflow-result
      aria-label={result.type}
      className="@container flex min-w-0 flex-col gap-5 rounded-xl bg-control p-5 text-sm leading-relaxed app-mobile:p-4"
    >
      <header className="flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere]">
        <p className="text-md font-medium text-muted-foreground">{result.type}</p>
        <h3 className="text-lg leading-snug font-semibold"><ResultWords text={result.conclusion} /></h3>
      </header>
      {result.blocks.map((block, index) => <ResultBlockView key={index} block={block} />)}
      {records.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {records.map((record) => (
            <li key={`${record.type}:${record.id}`}>
              {record.type === "workflow"
                ? <WorkflowRecord id={record.id} projectId={record.project_id ?? projectId} />
                : <div className="rounded-lg bg-background px-3.5 py-3"><MentionRow type={record.type} id={record.id} /></div>}
            </li>
          ))}
        </ul>
      ) : null}
      <ResultButtons
        result={result}
        followed={[...builtin, ...workflows].find((workflow) => workflow.id === result.workflow) ?? null}
        savedWorkflow={savedWorkflow}
        issue={issue}
        page={page}
      />
    </section>
  );
}

/** A workflow the conversation wrote, in its project or another: its row opens its window. */
function WorkflowRecord({ id, projectId }: { id: string; projectId: string | null }) {
  const { workflows, loading } = useProjectWorkflows(projectId);
  const workflow = workflows.find((candidate) => candidate.id === id);
  const t = useTranslations("Common");
  const start = useStartWorkflow();
  const [open, setOpen] = useState(false);
  if (!workflow) {
    return (
      <div className="rounded-lg bg-background px-3.5 py-3">
        <RecordRow icon={<HugeiconsIcon icon={LockIcon} className="size-4" />} title={loading ? "…" : t("mentionUnavailable")} muted />
      </div>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="flex w-full min-w-0 items-center gap-2 rounded-lg bg-background px-3.5 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <WorkflowGlyph icon={workflow.icon} plain className="size-4 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-medium">{workflow.title}</span>
        <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>
      {open ? (
        <WorkflowDialog
          workflow={workflow}
          projectId={workflow.own?.projectId ?? null}
          onClose={() => setOpen(false)}
          onStart={(use) => {
            setOpen(false);
            start(use, workflow.own?.projectId ?? null);
          }}
        />
      ) : null}
    </>
  );
}

/** Opens the composer of a new conversation with the workflow attached: here on the Agents page, else in the assistant. */
function useStartWorkflow(): (use: WorkflowUse, projectId: string | null) => void {
  const { conversation } = useCodeThread();
  const { open } = useAssistantPanelActions();
  return conversation.startWorkflow ?? ((use, projectId) =>
    open({ codeDraft: { ...freeCodeDraft(projectId, buildWorkflowPrompt(use, "")), autoSend: false } }));
}

interface CreatedRecord {
  /** The issue or page made from this card, once known to exist; undefined until the server answered. */
  id: string | null | undefined;
  /** Creates it with `write`, under an id this card gives it. */
  create: (write: (id: string) => Promise<unknown>) => Promise<void>;
}

/** The first record of a card may be in the trash, which keeps its id: a second one can still be made. */
function useCreatedRecord(sessionId: string, callId: string, kind: "issue" | "page"): CreatedRecord {
  const [first, second] = [0, 1].map((attempt) => resultRecordId(sessionId, callId, kind, attempt));
  const labels = [useResolvedMentionLabel(kind, first), useResolvedMentionLabel(kind, second)];
  const known = labels.findIndex((label) => typeof label === "string");
  return {
    id: known >= 0 ? [first, second][known] : labels.includes(undefined) ? undefined : null,
    create: async (write) => {
      let failure: unknown;
      for (const id of [first, second]) {
        try {
          await write(id);
          await refreshResolvedMention(kind, id);
          return;
        } catch (error) {
          failure = error;
          // Someone else made it meanwhile, or the answer was lost on its way.
          if ((await refreshResolvedMention(kind, id))?.label) return;
        }
      }
      throw failure;
    },
  };
}

function ResultButtons({ result, followed, savedWorkflow, issue, page }: {
  result: WorkflowResult;
  /** The workflow the conversation followed, as it is now. */
  followed: ShownWorkflow | null;
  /** The one it created or changed. */
  savedWorkflow: ShownWorkflow | null;
  issue: CreatedRecord;
  page: CreatedRecord;
}) {
  const t = useTranslations("Workflows");
  const router = useRouter();
  const links = useMentionLinks();
  const client = useQueryClient();
  const start = useStartWorkflow();
  const { user } = useAuth();
  const { writable } = useCodeProjectChoices();
  const { conversation } = useCodeThread();
  const { projectId, routineId, request } = conversation;
  const [working, setWorking] = useState<ResultAction | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const project = writable.find((candidate) => candidate.id === projectId) ?? null;
  const mayRepeat = !!followed?.repeatable && routineId === null && project !== null && project.owner_id === user?.id;
  const { routines, loading } = useRoutinesQuery({ enabled: mayRepeat });
  const own = savedWorkflow?.own ?? null;
  const actions = resultActions(result, {
    canWrite: own ? writable.some((candidate) => candidate.id === own.projectId) : project !== null,
    // Not offered while unknown: a button that leaves at once would be pressed by mistake.
    created: { issue: issue.id !== null, page: page.id !== null },
    workflow: own,
    canRepeat: mayRepeat && !loading && !routines.some((routine) =>
      routine.project_id === projectId && routine.workflow?.id === followed.id),
  });
  if (actions.length === 0 && !scheduling) return null;

  const content = () => resultMarkdown(result, { sign: (sign) => t(`argument_${sign}`), recommended: t("recommended") });
  const run: Record<ResultAction, () => void | Promise<unknown>> = {
    review_pull_request: () => {
      const pullRequest = result.records?.find((record) => record.type === "pull_request");
      if (pullRequest) links?.navigate("pull_request", pullRequest.id);
    },
    create_issue: () => issue.create((id) =>
      createIssueApi(project!.id, { id, title: result.conclusion, description: content() })),
    save_page: () => page.create((id) =>
      createPageApi(project!.id, { id, title: result.conclusion, markdown: content() })),
    try_workflow: () => {
      if (own) start({ kind: "follow", id: own.id, title: own.title }, own.projectId);
    },
    undo_workflow: async () => {
      await undoWorkflowApi(own!.projectId, own!.id, own!.version);
      await client.invalidateQueries({ queryKey: projectWorkflowsKey(own!.projectId) });
      toast.success(t("changesUndone"));
    },
    repeat_monthly: () => setScheduling(true),
  };
  const labels: Record<ResultAction, string> = {
    review_pull_request: t("reviewPullRequest"), create_issue: t("createIssue"), save_page: t("savePage"),
    try_workflow: t("tryIt"), undo_workflow: t("undoChanges"), repeat_monthly: t("repeatMonthly"),
  };
  const press = async (action: ResultAction) => {
    setWorking(action);
    try {
      await run[action]();
    } catch {
      toast.error(t("actionFailed"));
    } finally {
      setWorking(null);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action, index) => (
        <Button key={action} size="sm" variant={index === 0 && action !== "repeat_monthly" ? "default" : "outline"}
          className={cn(index > 0 && "bg-background")} disabled={working !== null} onClick={() => void press(action)}>
          {action === "repeat_monthly" ? <AppIcon icon={ROUTINE_ICON} aria-hidden /> : null}
          {labels[action]}
        </Button>
      ))}
      {scheduling && followed ? (
        <CreateRoutineWizard open initialProjectId={projectId} start={{ workflow: followed, prompt: request, schedule: MONTHLY_CADENCE }}
          onOpenChange={setScheduling}
          onCreated={(created) => router.push(routineHref(created.id, created.project_id))} />
      ) : null}
    </div>
  );
}
