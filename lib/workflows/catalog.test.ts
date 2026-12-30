import { describe, expect, it } from "vitest";

import { builtinWorkflowContent } from "@/lib/server/builtin-workflows";
import { AUTHORING_INSTRUCTIONS, WORKFLOW_WRITING } from "./authoring";
import { BUILTIN_WORKFLOWS } from "./catalog";
import { BUILTIN_WORKFLOW_IDS, workflowContentSchema } from "./schema";

describe("minddy's workflows", () => {
  it("lists each one once", () => {
    expect(BUILTIN_WORKFLOWS.map(({ id }) => id).toSorted()).toEqual([...BUILTIN_WORKFLOW_IDS].toSorted());
  });

  it.each(BUILTIN_WORKFLOWS)("$id fits what a workflow may hold, with the steps it announces", ({ id, steps }) => {
    const content = builtinWorkflowContent(id);
    expect(workflowContentSchema.safeParse(content).error).toBeUndefined();
    expect(content.steps).toHaveLength(steps);
  });

  it("converts skills by the same writing rules as a workflow written from scratch", () => {
    expect(builtinWorkflowContent("convert-skills").instructions).toContain(WORKFLOW_WRITING);
    expect(AUTHORING_INSTRUCTIONS).toContain(WORKFLOW_WRITING);
  });
});
