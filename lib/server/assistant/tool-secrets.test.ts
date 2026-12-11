import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const H = vi.hoisted(() => ({
  getProjectAccess: vi.fn(),
  createIntegration: vi.fn(),
  configureFeedbackBoard: vi.fn(),
}));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(),
  getProjectAccess: H.getProjectAccess,
}));
vi.mock("@/lib/server/integrations", async (original) => ({
  ...await original<typeof import("@/lib/server/integrations")>(),
  createIntegration: H.createIntegration,
}));
vi.mock("@/lib/server/feedback/board-config", async (original) => ({
  ...await original<typeof import("@/lib/server/feedback/board-config")>(),
  configureFeedbackBoard: H.configureFeedbackBoard,
}));

import { executeTool, type ToolContext } from "./execute-tool";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";

/**
 * MIN-343: a tool that returns a live credential declares it in `secrets`,
 * which is what makes the loop redact it everywhere but the live screen
 * (`loop-secrets.test.ts`). A credential missing from `secrets` would be
 * stored and replayed to the model.
 */

const PROJECT = "11111111-1111-4111-8111-111111111111";

function context(): ToolContext {
  return {
    mode: turnToolMode({}),
    projectId: null,
    userId: "owner-1",
    supabase: {} as SupabaseClient,
    service: {} as SupabaseClient,
    locale: "en",
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  H.getProjectAccess.mockResolvedValue({
    project: { id: PROJECT, key: "MIN", owner_id: "owner-1" },
    isOwner: true,
    role: "owner",
    canWrite: true,
    canComment: true,
  });
});

describe("tools that return a live credential declare it", () => {
  it("declares a new integration key", async () => {
    const key = "mdy_fake-integration-key";
    H.createIntegration.mockResolvedValue({
      ok: true,
      key,
      integration: { id: "integration-1", name: "App", kind: "issues", objective_id: null },
    });
    const execution = await executeTool("create_integration", { project_id: PROJECT, name: "App" }, context());
    expect(execution.success).toBe(true);
    expect(JSON.stringify(execution.result)).toContain(key);
    expect(execution.secrets).toEqual([key]);
  });

  it("declares a generated board SSO secret, and nothing when none was generated", async () => {
    const secret = "sso-secret-shown-once";
    H.configureFeedbackBoard.mockResolvedValue({ ok: true, config: { enabled: true }, sso_secret: secret });
    const generated = await executeTool("configure_feedback_board",
      { project_id: PROJECT, generate_sso_secret: true }, context());
    expect(JSON.stringify(generated.result)).toContain(secret);
    expect(generated.secrets).toEqual([secret]);

    H.configureFeedbackBoard.mockResolvedValue({ ok: true, config: { enabled: true } });
    const unchanged = await executeTool("configure_feedback_board", { project_id: PROJECT }, context());
    expect(unchanged.success).toBe(true);
    expect(unchanged.secrets).toBeUndefined();
  });
});
