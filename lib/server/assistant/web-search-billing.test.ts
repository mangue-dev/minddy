import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));

const h = vi.hoisted(() => ({ runWebSearchTool: vi.fn() }));
vi.mock("@/lib/server/web-search", async (original) => ({
  ...await original<typeof import("@/lib/server/web-search")>(),
  runWebSearchTool: h.runWebSearchTool,
}));

const { executeTool } = await import("./execute-tool");
const { turnToolMode } = await import("@/lib/server/numo/turn-tool-access");

const client = {} as SupabaseClient;
const ROUTINE = "30000000-0000-4000-8000-000000000001";
const PROJECT = "30000000-0000-4000-8000-000000000002";

function context(mode: ReturnType<typeof turnToolMode>, webSearch?: { runId: string; used: number }) {
  return {
    mode, projectId: PROJECT, userId: "user", supabase: client, service: client, locale: "en",
    conversationId: "conversation", turnId: "turn", webSearch,
  };
}

beforeEach(() => {
  h.runWebSearchTool.mockReset().mockResolvedValue({ result: { results: [] }, success: true });
});

describe("web search billing", () => {
  it("bills a routine occurrence's search to its routine and project", async () => {
    const mode = turnToolMode({ routineId: ROUTINE, projectId: PROJECT });
    await executeTool("web_search", { query: "release notes" }, context(mode, { runId: "run", used: 0 }));
    expect(h.runWebSearchTool).toHaveBeenCalledWith(expect.objectContaining({
      routineId: ROUTINE, projectId: PROJECT, runId: "run", numoTurnId: "turn", billTo: { userId: "user" },
    }));
  });

  it("bills a conversation's search to no routine", async () => {
    await executeTool("web_search", { query: "release notes" },
      context(turnToolMode({ projectId: PROJECT }), { runId: "run", used: 0 }));
    expect(h.runWebSearchTool).toHaveBeenCalledWith(expect.objectContaining({ routineId: null }));
  });

  it("counts each search of the turn in its ledger sequence", async () => {
    const turn = { runId: "run", used: 0 };
    const ctx = context(turnToolMode({}), turn);
    await executeTool("web_search", { query: "first" }, ctx);
    await executeTool("web_search", { query: "second" }, ctx);
    const seqs = h.runWebSearchTool.mock.calls.map(([call]) => call.seq);
    expect(seqs[1]).toBe(seqs[0] + 1);
    expect(turn.used).toBe(2);
  });

  it("refuses a turn whose mode switched web search off, even with a counter", async () => {
    const result = await executeTool("web_search", { query: "release notes" },
      context(turnToolMode({ webSearchEnabled: false }), { runId: "run", used: 0 }));
    expect(result).toMatchObject({ success: false });
    expect(h.runWebSearchTool).not.toHaveBeenCalled();
  });
});
