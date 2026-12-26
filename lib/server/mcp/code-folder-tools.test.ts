import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import type { ToolExtra, ToolResult } from "./tool-helpers";

const h = vi.hoisted(() => ({ link: vi.fn(), project: vi.fn() }));

vi.mock("@/lib/server/code-sessions/machine-requests", () => ({ linkFolderOnMachine: h.link }));
vi.mock("./tool-helpers", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./tool-helpers")>()),
  requireProject: h.project,
}));

const { registerCodeFolderTools } = await import("./code-folder-tools");

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
let handler: Handler;
registerCodeFolderTools({
  registerTool(_name: string, _config: unknown, registered: Handler) {
    handler = registered;
  },
} as unknown as McpServer);

const call = async (machineId: string | null, args: Record<string, unknown> = {}) => {
  const extra = { http: { authInfo: { extra: { userId: "member", machineId } } } } as unknown as ToolExtra;
  const result = await handler({ project_id: "project", path: "/code/site", ...args }, extra);
  return { isError: result.isError === true, body: JSON.parse(result.content[0].text) };
};

beforeEach(() => {
  vi.clearAllMocks();
  h.project.mockResolvedValue({ userId: "member", keyId: null, access: { project: { id: "project" } } });
  h.link.mockResolvedValue({ ok: true, folderName: "site" });
});

describe("minddy_link_project_folder", () => {
  it("links the folder on the computer the agent's token names", async () => {
    expect(await call("laptop", { replace: true })).toEqual({
      isError: false, body: { linked: true, project_id: "project", folder_name: "site" },
    });
    expect(h.link).toHaveBeenCalledExactlyOnceWith("member", "laptop", { projectId: "project", path: "/code/site", replace: true });
  });

  it("asks no computer for a client minddy did not start, nor in a project out of reach", async () => {
    expect((await call(null)).body.error.code).toBe("not_started_by_minddy");
    h.project.mockResolvedValue({ error: { isError: true, content: [{ type: "text", text: '{"error":{"code":"forbidden"}}' }] } });
    expect((await call("laptop")).body.error.code).toBe("forbidden");
    expect(h.link).not.toHaveBeenCalled();
  });

  it("says which folder is already linked, for the agent to ask before replacing it", async () => {
    h.link.mockResolvedValue({ ok: false, reason: "already_linked", path: "/code/old" });
    expect(await call("laptop")).toMatchObject({ isError: true, body: { error: { code: "already_linked", linked_path: "/code/old" } } });
  });
});
