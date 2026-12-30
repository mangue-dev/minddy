import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import type { ToolExtra, ToolResult } from "./tool-helpers";

/** What the MCP adds to the shared project operations (MIN-1309): who may call them, and in which language. */

const h = vi.hoisted(() => ({ access: vi.fn(), account: vi.fn(), create: vi.fn(), link: vi.fn(), list: vi.fn(), unlink: vi.fn(), icon: vi.fn() }));

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ auth: { admin: { getUserById: h.account } } }) }));
vi.mock("@/lib/server/posthog", () => ({ captureServerEvent: vi.fn(), captureServerEventAfter: vi.fn() }));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(), getProjectAccess: h.access,
}));
vi.mock("@/lib/server/agent/project-operations", () => ({
  createProjectForAgent: h.create, linkRepositoryForAgent: h.link, listRepositoriesForAgent: h.list,
  unlinkRepositoryForAgent: h.unlink, linkFolderForAgent: vi.fn(), setProjectIconForAgent: h.icon,
}));

const { registerMinddyTools } = await import("./tools");

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) { handlers.set(name, handler); },
} as unknown as McpServer);

const PROJECT = "0b5d9a4e-2f1c-4c8e-9a3b-7d6e5f4a3b2c";
async function call(name: string, args: Record<string, unknown> = {}, limitedTo?: string) {
  const extra = { http: { authInfo: { extra: { userId: "user-1", projectId: limitedTo } } } } as unknown as ToolExtra;
  const result = await handlers.get(name)!(args, extra);
  return JSON.parse(result.content[0].text);
}
const access = (isOwner: boolean) => ({
  project: { id: PROJECT, key: "WEB" }, isOwner, isMember: !isOwner, role: isOwner ? "owner" : "member", canWrite: true, canComment: true,
});

beforeEach(() => {
  vi.resetAllMocks();
  h.account.mockResolvedValue({ data: { user: { user_metadata: { locale: "de" } } } });
  h.access.mockResolvedValue(access(true));
  h.create.mockResolvedValue({ ok: true, project: { id: PROJECT, key: "WEB" }, incomplete: [] });
});

describe("minddy_create_project", () => {
  it("creates it for the connected account, in the language it reads minddy in", async () => {
    expect(await call("minddy_create_project", { name: "Site", key: "WEB", issues_csv: "Title\nFirst" }))
      .toEqual({ created: true, project: { id: PROJECT, key: "WEB" } });
    expect(h.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      userId: "user-1", locale: "de", source: "mcp", input: expect.objectContaining({ name: "Site", key: "WEB", csv: "Title\nFirst" }),
    }));
  });

  it("reports the steps that failed after the creation, and a refusal with its code", async () => {
    const incomplete = [{ step: "repository", code: "git_provider_error", message: "Later." }];
    h.create.mockResolvedValueOnce({ ok: true, project: { id: PROJECT }, incomplete });
    expect(await call("minddy_create_project", { name: "Site" })).toMatchObject({ created: true, incomplete });
    h.create.mockResolvedValueOnce({ ok: false, code: "project_key_taken", message: "Taken.", details: { key: "WEB" } });
    expect(await call("minddy_create_project", { name: "Site" })).toEqual({ error: { code: "project_key_taken", message: "Taken.", key: "WEB" } });
  });
});

it("a connection limited to one project creates none, and neither lists nor changes repositories", async () => {
  for (const name of ["minddy_create_project", "minddy_list_repositories", "minddy_link_repository", "minddy_unlink_repository"]) {
    expect((await call(name, { name: "Site", project_id: PROJECT, repository: "acme/site" }, PROJECT)).error.code, name).toBeTruthy();
  }
  for (const operation of [h.create, h.list, h.link, h.unlink]) expect(operation).not.toHaveBeenCalled();
});

it("only the owner links or unlinks a repository", async () => {
  h.access.mockResolvedValue(access(false));
  expect((await call("minddy_link_repository", { project_id: PROJECT, repository: "acme/site" })).error.code).toBe("forbidden");
  expect((await call("minddy_unlink_repository", { project_id: PROJECT })).error.code).toBe("forbidden");
  h.access.mockResolvedValue(access(true));
  const repositories = [{ name: "acme/app" }, { name: "acme/site" }];
  h.link.mockResolvedValue({ ok: true, repository: { name: "acme/site" }, repositories });
  expect(await call("minddy_link_repository", { project_id: PROJECT, repository: "acme/site" }))
    .toEqual({ linked: true, project_id: PROJECT, repository: { name: "acme/site" }, repositories });
  expect(h.link).toHaveBeenCalledExactlyOnceWith({ projectId: PROJECT, userId: "user-1", repository: "acme/site" });
  h.unlink.mockResolvedValue({ ok: false, code: "repository_required", message: "Which one?", details: { linked_repositories: repositories } });
  expect(await call("minddy_unlink_repository", { project_id: PROJECT }))
    .toEqual({ error: { code: "repository_required", message: "Which one?", linked_repositories: repositories } });
});

describe("minddy_set_project_icon", () => {
  const SRC = `/api/attachments/file?path=projects/${PROJECT}/inline/logo.png`;

  it("is the owner's", async () => {
    h.access.mockResolvedValue(access(false));
    expect((await call("minddy_set_project_icon", { project_id: PROJECT, icon: SRC })).error.code).toBe("forbidden");
    h.access.mockResolvedValue(null);
    expect((await call("minddy_set_project_icon", { project_id: PROJECT, icon: null })).error.code).toBe("project_not_found");
    expect(h.icon).not.toHaveBeenCalled();
  });

  it.each([[SRC, "image"], ["https://acme.example", "website"], [null, "generated"]])("sets %s and says what the icon now is", async (icon, kind) => {
    h.icon.mockResolvedValue({ ok: true, icon: kind });
    expect(await call("minddy_set_project_icon", { project_id: PROJECT, icon })).toEqual({ updated: true, project_id: PROJECT, icon: kind });
    expect(h.icon).toHaveBeenCalledExactlyOnceWith({ projectId: PROJECT, userId: "user-1", icon });
  });

  it("relays a refusal with its code, and a failure without its details", async () => {
    h.icon.mockResolvedValueOnce({ ok: false, code: "image_not_found", message: "No image." });
    expect(await call("minddy_set_project_icon", { project_id: PROJECT, icon: SRC })).toEqual({ error: { code: "image_not_found", message: "No image." } });
    h.icon.mockRejectedValueOnce(new Error("Project icon changed concurrently"));
    expect((await call("minddy_set_project_icon", { project_id: PROJECT, icon: SRC })).error).toEqual({ code: "database_error", message: "Could not change the project's icon." });
  });
});
