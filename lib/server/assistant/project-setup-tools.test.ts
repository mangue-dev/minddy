import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";
import { executeTool, type ToolContext } from "./execute-tool";

/**
 * What Numo's surface adds to the shared project operations (MIN-1309, tested
 * in their own suite): the file of the conversation, the computer a folder is
 * on, the owner-only gate and the turns that may not do any of it.
 */

const h = vi.hoisted(() => ({
  access: vi.fn(), create: vi.fn(), linkRepository: vi.fn(), unlink: vi.fn(), list: vi.fn(), linkFolder: vi.fn(), devices: vi.fn(), file: vi.fn(), icon: vi.fn(),
}));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(), getProjectAccess: h.access,
}));
vi.mock("@/lib/server/agent/project-operations", () => ({
  createProjectForAgent: h.create, linkRepositoryForAgent: h.linkRepository, unlinkRepositoryForAgent: h.unlink,
  linkFolderForAgent: h.linkFolder, listRepositoriesForAgent: h.list, setProjectIconForAgent: h.icon,
}));
vi.mock("@/lib/server/code-sessions/remote", async (original) => ({
  ...await original<typeof import("@/lib/server/code-sessions/remote")>(), listCodeDevices: h.devices,
}));
vi.mock("./conversation-attachments", async (original) => ({
  ...await original<typeof import("./conversation-attachments")>(), readConversationAttachmentText: h.file,
}));

const context = (mode: Parameters<typeof turnToolMode>[0] = {}): ToolContext => ({
  mode: turnToolMode(mode), projectId: null, userId: "user-1", locale: "fr",
  supabase: {} as SupabaseClient, service: {} as SupabaseClient,
});
const access = (isOwner: boolean) => ({
  project: { id: "project-1", key: "WEB" }, isOwner, isMember: !isOwner, role: isOwner ? "owner" : "member", canWrite: true, canComment: true,
});
const device = (id: string, name: string, over: Record<string, unknown> = {}) =>
  ({ id, name, kind: "desktop", platform: "darwin", owner: null, seenAt: new Date().toISOString(), offlineAt: null, ...over });
const linkFolder = (args: Record<string, unknown> = {}) =>
  executeTool("link_project_folder", { project_id: "project-1", path: "/code/site", ...args }, context());

beforeEach(() => {
  vi.resetAllMocks();
  h.access.mockResolvedValue(access(true));
  h.create.mockResolvedValue({ ok: true, project: { id: "project-1", name: "Site", key: "WEB" }, incomplete: [] });
  h.linkFolder.mockResolvedValue({ ok: true, folderName: "site" });
  h.devices.mockResolvedValue([device("laptop", "MacBook")]);
});

describe("create_project", () => {
  it("creates it for the user, in their language, with the issues of a file they added", async () => {
    h.file.mockResolvedValue({ fileName: "linear.csv", text: "Title\nFirst\n" });
    const result = await executeTool("create_project", { name: "Site", key: "WEB", issues_attachment_id: "file-1" }, context());
    expect(result).toEqual({ success: true, result: { project: { id: "project-1", name: "Site", key: "WEB" } } });
    expect(h.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      userId: "user-1", locale: "fr", source: "numo", input: expect.objectContaining({ key: "WEB", csv: "Title\nFirst\n", smartAssign: undefined }),
    }));
  });

  it("creates nothing when the file cannot be read or is empty", async () => {
    h.file.mockRejectedValueOnce(new Error("Attachment file is unavailable."));
    expect(await executeTool("create_project", { name: "Site", issues_attachment_id: "gone" }, context())).toMatchObject({ success: false });
    h.file.mockResolvedValueOnce({ fileName: "empty.csv", text: " \n" });
    expect(await executeTool("create_project", { name: "Site", issues_attachment_id: "empty" }, context())).toMatchObject({ success: false });
    expect(h.create).not.toHaveBeenCalled();
  });

  it("relays a refusal with its code and what to act on", async () => {
    h.create.mockResolvedValue({ ok: false, code: "project_key_taken", message: "Taken.", details: { key: "WEB" } });
    expect(await executeTool("create_project", { name: "Site" }, context()))
      .toEqual({ success: false, result: { error: "Taken.", code: "project_key_taken", key: "WEB" } });
  });
});

describe("link_repository and unlink_repository", () => {
  it("are the owner's", async () => {
    h.access.mockResolvedValue(access(false));
    for (const name of ["link_repository", "unlink_repository"]) {
      expect(await executeTool(name, { project_id: "project-1", repository: "acme/site" }, context())).toMatchObject({ success: false });
    }
    expect(h.linkRepository).not.toHaveBeenCalled();
    expect(h.unlink).not.toHaveBeenCalled();
  });

  it("name the repository they act on, and the ones the project links (MIN-1337)", async () => {
    const repositories = [{ name: "acme/app" }, { name: "acme/site" }];
    h.linkRepository.mockResolvedValue({ ok: true, repository: { name: "acme/site" }, repositories });
    expect(await executeTool("link_repository", { project_id: "project-1", repository: "acme/site" }, context()))
      .toEqual({ success: true, result: { linked: true, repository: { name: "acme/site" }, repositories } });
    expect(h.linkRepository).toHaveBeenCalledWith({ projectId: "project-1", userId: "user-1", repository: "acme/site" });

    h.unlink.mockResolvedValue({ ok: true, repository: { name: "acme/site" }, repositories: [{ name: "acme/app" }] });
    await executeTool("unlink_repository", { project_id: "project-1", repository: "acme/site" }, context());
    expect(h.unlink).toHaveBeenCalledWith("project-1", "acme/site");
  });
});

describe("set_project_icon", () => {
  const setIcon = (args: Record<string, unknown>) => executeTool("set_project_icon", { project_id: "project-1", ...args }, context());

  it("sets an image or a website's icon, and removes the image on an explicit null", async () => {
    for (const [icon, kind] of [["/api/attachments/file?path=projects/p/a.png", "image"], ["https://acme.example", "website"], [null, "generated"]]) {
      h.icon.mockResolvedValueOnce({ ok: true, icon: kind });
      expect(await setIcon({ icon })).toEqual({ success: true, result: { updated: true, icon: kind } });
      expect(h.icon).toHaveBeenLastCalledWith({ projectId: "project-1", userId: "user-1", icon });
    }
  });

  it("never takes a missing or empty icon for a removal", async () => {
    for (const args of [{}, { icon: "" }, { icon: 3 }]) expect(await setIcon(args)).toMatchObject({ success: false });
    expect(h.icon).not.toHaveBeenCalled();
  });

  it("is the owner's, and relays a refusal with its code", async () => {
    h.icon.mockResolvedValueOnce({ ok: false, code: "image_not_found", message: "No image." });
    expect(await setIcon({ icon: "/api/x" })).toEqual({ success: false, result: { error: "No image.", code: "image_not_found" } });
    h.icon.mockClear();
    h.access.mockResolvedValue(access(false));
    expect(await setIcon({ icon: null })).toMatchObject({ success: false });
    expect(h.icon).not.toHaveBeenCalled();
  });
});

describe("link_project_folder", () => {
  it("uses the only computer online", async () => {
    h.devices.mockResolvedValue([
      device("old", "iMac", { offlineAt: "2026-01-01T00:00:00Z" }), device("laptop", "MacBook"), device("shared", "Server", { owner: { id: "teammate" } }),
    ]);
    expect(await linkFolder()).toEqual({ success: true, result: { linked: true, computer: "MacBook", folder_name: "site" } });
    expect(h.linkFolder).toHaveBeenCalledWith({ userId: "user-1", machineId: "laptop", projectId: "project-1", path: "/code/site", replace: false });
  });

  it("asks which computer when several are online, then takes its name or its id", async () => {
    h.devices.mockResolvedValue([device("laptop", "MacBook"), device("server", "Server")]);
    expect(await linkFolder()).toMatchObject({
      success: false, result: { computers: [{ computer_id: "laptop", online: true }, { computer_id: "server", online: true }] },
    });
    expect(h.linkFolder).not.toHaveBeenCalled();
    await linkFolder({ computer: "server" });
    expect(h.linkFolder).toHaveBeenCalledWith(expect.objectContaining({ machineId: "server" }));
  });

  it("never offers a teammate's computer", async () => {
    h.devices.mockResolvedValue([device("shared", "Server", { owner: { id: "teammate" } })]);
    expect(await linkFolder({ computer: "Server" })).toMatchObject({ success: false });
    expect(h.linkFolder).not.toHaveBeenCalled();
  });
});

it.each([
  ["a comment that mentions Numo", { triggerSource: "mention" as const }],
  ["a scheduled routine", { routineId: "routine-1", routineOrigin: "scheduled" as const }],
  ["a background turn", { wake: {} as never }],
  ["a recurring reminder allowed to administer", { reminder: { recurring: { grants: ["administration"] } } as never }],
])("%s neither lists repositories, creates a project nor links anything to one", async (_label, mode) => {
  for (const name of ["create_project", "list_repositories", "link_repository", "unlink_repository", "link_project_folder"]) {
    const args = { project_id: "project-1", name: "Site", path: "/code", repository: "acme/site" };
    expect(await executeTool(name, args, context(mode)), name).toMatchObject({
      success: false, result: { error: expect.stringContaining("only when the user asks in a conversation") },
    });
  }
  for (const operation of [h.create, h.list, h.linkRepository, h.unlink, h.linkFolder]) expect(operation).not.toHaveBeenCalled();
});
