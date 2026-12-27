"use client";

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";

import { projectWorkflowsKey } from "@/lib/query-keys";
import { fetchProjectWorkflowsApi } from "@/lib/workflows-api";

import { BUILTIN_WORKFLOWS } from "./catalog";
import { isBuiltinWorkflowId, type BuiltinWorkflowId, type ProjectWorkflow, type WorkflowContent } from "./schema";

/** A workflow as the interface shows it, whoever provides it. */
export interface ShownWorkflow extends Omit<WorkflowContent, "instructions"> {
  id: string;
  /** The project's own record; null for one minddy provides. */
  own: ProjectWorkflow | null;
}

/** minddy's workflows, in the reader's language. */
export function useBuiltinWorkflows(): ShownWorkflow[] {
  const t = useTranslations("WorkflowCatalog");
  return useMemo(() => BUILTIN_WORKFLOWS.map(({ id, steps, ...facts }) => ({
    id,
    ...facts,
    own: null,
    title: t(`${id}.title`),
    summary: t(`${id}.summary`),
    result: t(`${id}.result`),
    steps: Array.from({ length: steps }, (_, index) => ({
      title: t(`${id}.steps.${index + 1}.title` as "challenge-idea.steps.1.title"),
      detail: t(`${id}.steps.${index + 1}.detail` as "challenge-idea.steps.1.detail"),
    })),
  })), [t]);
}

/** The title of a workflow of minddy's in the reader's language, or null for a project's. */
export function useBuiltinWorkflowTitle(): (id: string) => string | null {
  const t = useTranslations("WorkflowCatalog");
  return useCallback((id) => (isBuiltinWorkflowId(id) ? t(`${id as BuiltinWorkflowId}.title`) : null), [t]);
}

/** The workflows of one project, by name. Nothing is read without a project. */
export function useProjectWorkflows(projectId: string | null) {
  const query = useQuery({
    queryKey: projectWorkflowsKey(projectId ?? ""),
    queryFn: ({ signal }) => fetchProjectWorkflowsApi(projectId!, signal),
    enabled: projectId !== null,
  });
  const workflows = useMemo<ShownWorkflow[]>(
    () => (query.data ?? []).map((workflow) => ({ ...workflow, own: workflow })), [query.data]);
  return { workflows, loading: projectId !== null && query.isPending, failed: query.isError };
}
