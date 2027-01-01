import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { offeredTools, turnToolMode } from "@/lib/server/numo/turn-tool-access";
import { executeTool, type ToolContext } from "./execute-tool";
import { buildSharedRules } from "./prompt";

/**
 * Numo starts the user's code agent only where they talk to it, and only when
 * they ask (MIN-1435). The launch itself is tested in
 * lib/server/code-sessions/launch.test.ts.
 */

const h = vi.hoisted(() => ({ access: vi.fn(), launch: vi.fn() }));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(), getProjectAccess: h.access,
}));
vi.mock("@/lib/server/code-sessions/launch", async (original) => ({
  ...await original<typeof import("@/lib/server/code-sessions/launch")>(), launchCodeAgent: h.launch,
}));

const TOOL = "start_agent_conversation";
type Intent = Parameters<typeof turnToolMode>[0];
const context = (intent: Intent = {}): ToolContext => ({
  mode: turnToolMode(intent), projectId: null, userId: "user-1", locale: "fr",
  supabase: {} as SupabaseClient, service: {} as SupabaseClient,
});
const start = (args: Record<string, unknown> = {}, intent: Intent = {}) =>
  executeTool(TOOL, { project_id: "project-1", ...args }, context(intent));
const access = (canWrite: boolean) => ({
  project: { id: "project-1", key: "WEB" }, isOwner: false, isMember: true, role: canWrite ? "member" : "reader", canWrite, canComment: true,
});
const SESSION = "8b1e04aa-0000-4000-8000-000000000000";

beforeEach(() => {
  vi.resetAllMocks();
  h.access.mockResolvedValue(access(true));
  h.launch.mockResolvedValue({
    ok: true, sessionId: SESSION, state: "started", agent: "Codex", model: "GPT-6", computer: "MacBook", issueStarted: true,
  });
});

describe("start_agent_conversation", () => {
  it("starts the agent the user asked for and returns a link to its conversation", async () => {
    expect(await start({ issue_id: "issue-1", agent: "codex", computer: "MacBook" })).toEqual({ success: true, result: {
      conversation: { id: SESSION, link: "[Open the conversation](/agents?session=8b1e04aa)", agent: "Codex", model: "GPT-6", computer: "MacBook" },
      state: "started", issue_status: "in_progress",
    } });
    expect(h.launch).toHaveBeenCalledExactlyOnceWith({
      userId: "user-1", project: expect.objectContaining({ id: "project-1", key: "WEB" }), issueId: "issue-1", task: "implement",
      instructions: null, agent: "codex", computer: "MacBook", another: false, locale: "fr",
    });
  });

  it("relays a refusal with what the user can choose from", async () => {
    h.launch.mockResolvedValue({ ok: false, code: "several_computers", message: "Ask.", details: { computers: [{ computer_id: "laptop" }] } });
    expect(await start({ instructions: "Fix it" }))
      .toEqual({ success: false, result: { error: "Ask.", code: "several_computers", computers: [{ computer_id: "laptop" }] } });
  });

  it("refuses an unknown task, and a user who only reads the project", async () => {
    expect(await start({ issue_id: "issue-1", task: "deploy" })).toMatchObject({ success: false });
    h.access.mockResolvedValue(access(false));
    expect(await start({ issue_id: "issue-1" })).toMatchObject({ success: false });
    expect(h.launch).not.toHaveBeenCalled();
  });

  it("is neither offered nor run where the user is not talking to Numo", async () => {
    const reminder = { instruction: "Start the agent" } as unknown as NonNullable<Intent["reminder"]>;
    const intents: Intent[] = [
      { triggerSource: "mention" }, { routineId: "routine-1", routineOrigin: "manual" }, { wake: {} as NonNullable<Intent["wake"]> },
      { reminder }, { reminder: { ...reminder, recurring: { grants: ["external"] } } as unknown as typeof reminder }, { documentation: { articleId: null } },
    ];
    for (const intent of intents) {
      const offered = offeredTools(turnToolMode(intent), { adminGrant: null, readerAccess: null });
      expect(offered.map((tool) => tool.function.name)).not.toContain(TOOL);
      expect(await start({ issue_id: "issue-1" }, intent)).toMatchObject({ success: false });
    }
    expect(h.launch).not.toHaveBeenCalled();
    expect(offeredTools(turnToolMode({}), { adminGrant: null, readerAccess: null }).map((tool) => tool.function.name)).toContain(TOOL);
  });
});

describe("the rule on code", () => {
  it("allows an agent only on the user's request, from the first turn, before the tool is loaded", () => {
    const rules = buildSharedRules("en", new Set(), undefined, new Set([TOOL]));
    expect(rules).toMatch(/start_agent_conversation, and ONLY when the user asks for it/);
    expect(rules).toMatch(/with an issue or without one \("implement\s+MIN-42"[^.]*\.\s+Either one is enough: start it\s+without asking for a confirmation/);
    expect(rules).toContain("never start one on your own initiative");
  });

  it("does not mention it in a turn that cannot start one", () => {
    const rules = buildSharedRules("en", new Set(), undefined, new Set());
    expect(rules).toContain("**You do not write code.**");
    expect(rules).not.toContain(TOOL);
  });
});
