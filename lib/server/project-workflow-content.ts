import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { workflowContentSchema, type WorkflowContent } from "@/lib/workflows/schema";
import { getEncryptedStore } from "./encryption/registry";
import { EncryptedRowCodec, type StoredRow } from "./encryption/row-codec";
import { shouldProtectProjects } from "./project-content";

/**
 * The codec of a project's workflows (MIN-1284) and of the copy a code routine
 * keeps. Each holds the workflow as one JSON document, sealed under the
 * project's key once project content encryption is active.
 */

type Row = Record<string, unknown>;

function scope(row: Row) {
  if (typeof row.project_id !== "string" || !row.project_id) throw new Error("Workflow project is required");
  return { kind: "project" as const, id: row.project_id };
}

function parseDocument(value: unknown): WorkflowContent {
  if (typeof value !== "string") throw new Error("Invalid workflow content");
  const parsed = workflowContentSchema.safeParse(JSON.parse(value));
  if (!parsed.success) throw new Error("Invalid workflow content");
  return parsed.data;
}

async function seal(row: Row, table: "project_workflows" | "routine_workflows", service?: SupabaseClient): Promise<Row> {
  const clear = { ...row, encryption_version: 0, encrypted_content: null };
  if (!await shouldProtectProjects(service)) return clear;
  return new EncryptedRowCodec(getEncryptedStore()).encode(clear as unknown as StoredRow, { table, scope: scope(row) });
}

async function open(row: Row, table: "project_workflows" | "routine_workflows", actorId: string | null): Promise<Row> {
  if (row.encryption_version === 0) {
    if (row.encrypted_content != null) throw new Error("Invalid legacy workflow");
    return row;
  }
  return new EncryptedRowCodec(getEncryptedStore()).decode(row as StoredRow,
    { table, scope: scope(row) }, { actorId, reason: "repository_read" });
}

export interface WorkflowDocuments {
  content: WorkflowContent;
  /** Before the last change, when it can still be undone. */
  previous: WorkflowContent | null;
}

/** `row` holds the workflow's `id` and `project_id`; its documents are sealed into it. */
export async function encodeProjectWorkflow(row: Row, documents: WorkflowDocuments,
  service?: SupabaseClient): Promise<Row> {
  return seal({
    ...row,
    content: JSON.stringify(workflowContentSchema.parse(documents.content)),
    previous_content: documents.previous ? JSON.stringify(documents.previous) : null,
  }, "project_workflows", service);
}

/** The caller must have checked that `actorId` may read the project, or hold its public link. */
export async function decodeProjectWorkflow(row: Row, actorId: string | null): Promise<WorkflowDocuments> {
  const clear = await open(row, "project_workflows", actorId);
  return {
    content: parseDocument(clear.content),
    previous: clear.previous_content == null ? null : parseDocument(clear.previous_content),
  };
}

/** `row` holds the routine's `routine_id` and `project_id`. */
export async function encodeRoutineWorkflow(row: Row, content: WorkflowContent,
  service?: SupabaseClient): Promise<Row> {
  return seal({ ...row, content: JSON.stringify(workflowContentSchema.parse(content)) }, "routine_workflows", service);
}

export async function decodeRoutineWorkflow(row: Row, actorId: string | null): Promise<WorkflowContent> {
  return parseDocument((await open(row, "routine_workflows", actorId)).content);
}
