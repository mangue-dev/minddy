"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Progress } from "@/components/ui/progress";
import { DeferredDocumentEditor } from "@/components/editor/document-editor-lazy";
import type { DocumentEditorMentions } from "@/components/editor/document-editor";
import type { DescriptionCollaborationSession } from "@/lib/use-description-collaboration";
import { parsePlan, type PlanProgress } from "@/lib/plan";

/**
 * The issue's implementation plan (Plan tab of the side panel), edited in
 * place like the description (MIN-728): the shared editor, live with the
 * other people, Numo and agents on the same plan. Tasks are the editor's
 * four-state task blocks; their Markdown is the plan format of lib/plan.ts,
 * which every agent tool reads (`issues.plan` is the projection). The
 * panel's Agent button hands it to an agent (MIN-1206).
 */
export function IssuePlan({
  issueId,
  projectId,
  plan,
  live,
  mentions,
  onCommit,
  onProgressChange,
  readOnly = false,
}: {
  issueId: string;
  projectId: string;
  plan: string | null;
  /** The plan's live session (lib/use-description-collaboration.ts). */
  live: DescriptionCollaborationSession;
  mentions: DocumentEditorMentions;
  /** Saves the Markdown when no live session is available. */
  onCommit: (plan: string | null) => void;
  /** Project readers: the plan is shown without edit or task controls. */
  readOnly?: boolean;
  /**
   * The progress of the plan on screen, as soon as a task changes, before
   * its Markdown comes back on the issue; `null` once the plan unmounts.
   */
  onProgressChange?: (progress: PlanProgress | null) => void;
}) {
  const t = useTranslations("Plan");
  // The text on screen, so the progress follows typing before its Markdown
  // is written back to the issue.
  const [typed, setTyped] = useState<string | null>(null);
  const edited = useRef(false);
  // Without a live session, a plan written elsewhere (an agent ticking a
  // task) is taken in by remounting the editor, unless someone is typing.
  const [fallbackKey, setFallbackKey] = useState(0);
  const fallback = live.status === "unavailable";
  useEffect(() => {
    if (!fallback || edited.current) return;
    setTyped(null);
    setFallbackKey((current) => current + 1);
  }, [plan, fallback]);
  const shown = typed ?? plan ?? "";

  const { progress } = useMemo(() => parsePlan(shown), [shown]);
  const onProgressRef = useRef(onProgressChange);
  onProgressRef.current = onProgressChange;
  const { done, total } = progress;
  useEffect(() => {
    onProgressRef.current?.({ done, total });
  }, [done, total]);
  useEffect(() => () => onProgressRef.current?.(null), []);
  const percent =
    progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100);

  const liveReady = live.status === "ready" && !!live.collaboration;
  const placeholder = readOnly ? t("emptyTitle") : t("placeholder");

  return (
    <div className="flex flex-col gap-3">
      {/* The plan goes to an agent from the panel's Agent button (MIN-1206). */}
      {progress.total > 0 && (
        <div className="flex min-h-8 items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {progress.done}/{progress.total}
          </span>
          <Progress value={percent} className="w-24" />
        </div>
      )}

      {live.status === "loading" ? (
        // The plan, formatted, while its live session loads: the live editor
        // then takes its place in the same frame.
        <DeferredDocumentEditor
          key={`${issueId}:plan-preview`}
          mentions={mentions}
          value={plan ?? ""}
          placeholder={placeholder}
          readOnly
        />
      ) : liveReady ? (
        <DeferredDocumentEditor
          key={`${issueId}:plan-live`}
          mentions={mentions}
          value={plan ?? ""}
          uploadScope={`projects/${projectId}`}
          document={live.doc}
          collaboration={live.collaboration}
          onChange={(markdown) => setTyped(markdown)}
          placeholder={placeholder}
          readOnly={readOnly}
        />
      ) : (
        // Without a live session (an older server, a failed read), the plan
        // is saved as Markdown when the editor loses focus.
        <DeferredDocumentEditor
          key={`${issueId}:plan:${fallbackKey}`}
          mentions={mentions}
          value={plan ?? ""}
          uploadScope={`projects/${projectId}`}
          onChange={(markdown) => setTyped(markdown)}
          onEdit={() => {
            edited.current = true;
          }}
          onCommit={(markdown) => {
            if (!edited.current) return;
            edited.current = false;
            const next = markdown.trim() ? markdown : null;
            if (next !== (plan ?? null)) onCommit(next);
          }}
          placeholder={placeholder}
          readOnly={readOnly}
        />
      )}
    </div>
  );
}
