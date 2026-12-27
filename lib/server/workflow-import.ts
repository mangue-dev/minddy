import "server-only";

import { listProjectRepositorySkills } from "@/lib/server/repository-skills";
import { safeFetch, SafeFetchError } from "@/lib/server/safe-fetch";
import { sharedWorkflowByToken } from "@/lib/server/workflow-shares";
import { workflowSource, type WorkflowPreview } from "@/lib/workflows/import";
import { citedSkills, MAX_WORKFLOW_FILE_BYTES, readWorkflowFile } from "@/lib/workflows/skill-file";
import type { WorkflowContent } from "@/lib/workflows/schema";

/**
 * Reads a workflow to import, from an address or a file, for the person to
 * look at before it is added (MIN-1284). Nothing is written here, and nothing
 * the file says is followed: its text is shown, then kept with the project once
 * the person adds it. The caller has checked they may write in the project.
 */
export type WorkflowImportErrorKey =
  | "workflowImportLink"
  | "workflowImportUnreachable"
  | "workflowImportTooLarge"
  | "workflowImportEmpty";

export type WorkflowImportOutcome =
  | { ok: true; preview: WorkflowPreview }
  | { ok: false; status: number; errorKey: WorkflowImportErrorKey };

const failure = (status: number, errorKey: WorkflowImportErrorKey) => ({ ok: false as const, status, errorKey });

async function fetchFile(url: string): Promise<{ ok: true; raw: string } | ReturnType<typeof failure>> {
  try {
    const response = await safeFetch(url, {
      maxBytes: MAX_WORKFLOW_FILE_BYTES,
      headers: { accept: "text/markdown, text/plain", "user-agent": "minddy" },
    });
    return response.ok ? { ok: true, raw: response.bytes.toString("utf8") } : failure(404, "workflowImportUnreachable");
  } catch (error) {
    if (!(error instanceof SafeFetchError)) throw error;
    if (error.reason === "tooLarge") return failure(413, "workflowImportTooLarge");
    return failure(error.reason === "url" ? 400 : 404, "workflowImportUnreachable");
  }
}

/** The cited skills the project's repository lacks; all of them without a repository to look in. */
async function missingSkills(projectId: string, instructions: string): Promise<string[]> {
  const cited = citedSkills(instructions);
  if (cited.length === 0) return [];
  try {
    const present = new Set((await listProjectRepositorySkills(projectId)).flatMap(
      (skill) => [skill.name.toLowerCase(), skill.path.split("/").at(-2)?.toLowerCase()]));
    return cited.filter((name) => !present.has(name));
  } catch (error) {
    // Unknown is not missing: the forge did not answer.
    console.error("[workflow-import] skills unavailable:", (error as Error).message);
    return [];
  }
}

async function preview(projectId: string, workflow: WorkflowContent, sharedBy: string | null): Promise<WorkflowImportOutcome> {
  return { ok: true, preview: { workflow, sharedBy, missingSkills: await missingSkills(projectId, workflow.instructions) } };
}

export async function previewWorkflowImport(projectId: string, input: { url: string } | { file: string; name: string }):
  Promise<WorkflowImportOutcome> {
  let raw: string;
  let name: string;
  if ("file" in input) {
    if (Buffer.byteLength(input.file) > MAX_WORKFLOW_FILE_BYTES) return failure(413, "workflowImportTooLarge");
    raw = input.file;
    name = input.name.replace(/\.md$/i, "").replace(/^skill$/i, "").trim() || "workflow";
  } else {
    const source = workflowSource(input.url);
    if (!source) return failure(400, "workflowImportLink");
    if (source.kind === "minddy") {
      // A token is unique: one this instance knows is read here, wherever the link was copied from.
      const shared = await sharedWorkflowByToken(source.token);
      if (shared) return preview(projectId, shared.workflow, shared.sharedBy);
    }
    const fetched = await fetchFile(source.url);
    if (!fetched.ok) return fetched;
    raw = fetched.raw;
    name = source.kind === "github" ? source.name : "workflow";
  }
  const workflow = readWorkflowFile(raw, name);
  return workflow ? preview(projectId, workflow, null) : failure(422, "workflowImportEmpty");
}
