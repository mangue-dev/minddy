import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";

import { BUILTIN_INSTRUCTIONS } from "@/lib/workflows/instructions";
import type { ToolExtra, ToolResult } from "./tool-helpers";
import { registerWorkflowTools } from "./workflow-tools";

const h = vi.hoisted(() => ({ projects: new Map<string, string>() }));

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/mention-access", () => ({ resolveMentionTargets: async () => new Map() }));
vi.mock("@/lib/server/project-workflows", () => ({
  getProjectWorkflow: async (id: string) => {
    const projectId = h.projects.get(id);
    return projectId ? { ok: true, workflow: { id, projectId, version: 2 } } : { ok: false, status: 404, errorKey: "workflowNotFound" };
  },
}));
vi.mock("./tool-helpers", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./tool-helpers")>()),
  requireUser: () => ({ userId: "user-1", keyId: null }),
}));

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerWorkflowTools({
  registerTool(name: string, _config: unknown, handler: Handler) {
    handlers.set(name, handler);
  },
} as unknown as McpServer);
const call = async (name: string, args: Record<string, unknown>) => {
  const result = await handlers.get(name)!(args, {});
  return { isError: result.isError === true, body: JSON.parse(result.content[0].text) };
};

const [HERE, THERE, HIDDEN] = ["a", "b", "c"].map((digit) => `${digit.repeat(8)}-0000-4000-8000-000000000000`);

beforeEach(() => {
  h.projects = new Map([[HERE, "project-1"], [THERE, "project-2"]]);
});

describe("workflow tools", () => {
  it("gives the method that converts skills, which leaves the repository as it is", async () => {
    const { body } = await call("minddy_get_workflow", { workflow: "convert-skills" });
    expect(body.brief).toContain(BUILTIN_INSTRUCTIONS["convert-skills"]);
    expect(body.brief).toContain("This workflow does not change the repository");
  });

  it("answers with the project of each saved workflow, so the card can show those of other projects", async () => {
    const { body } = await call("minddy_publish_result", {
      type: "Skills converted", conclusion: "Two workflows", blocks: [],
      records: [{ type: "workflow", id: HERE, version: 1 }, { type: "workflow", id: THERE }],
    });
    expect(body.records).toEqual([
      { type: "workflow", id: HERE, version: 2, project_id: "project-1" },
      { type: "workflow", id: THERE, version: 2, project_id: "project-2" },
    ]);
  });

  it("refuses a workflow the person cannot open", async () => {
    const { isError, body } = await call("minddy_publish_result", {
      type: "Skills converted", conclusion: "One workflow", blocks: [], records: [{ type: "workflow", id: HIDDEN }],
    });
    expect(isError).toBe(true);
    expect(JSON.stringify(body)).toContain("record_not_found");
  });
});
