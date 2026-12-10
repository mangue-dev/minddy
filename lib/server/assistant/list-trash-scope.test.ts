import { describe, expect, it, vi } from "vitest";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * MIN-1106: a background turn runs with the service client, which RLS does
 * not narrow, so the trash is listed from the user's own projects.
 */

const h = vi.hoisted(() => ({ listTrash: vi.fn(), listTrashForUser: vi.fn() }));
vi.mock("@/lib/server/trash", async (original) => ({
  ...await original<typeof import("@/lib/server/trash")>(),
  listTrash: h.listTrash,
  listTrashForUser: h.listTrashForUser,
}));

const { executeTool } = await import("./execute-tool");

describe("Numo list_trash", () => {
  it("lists the trash of the user's projects, whatever client the turn holds", async () => {
    h.listTrashForUser.mockResolvedValue([]);
    await executeTool("list_trash", {}, {
      mode: turnToolMode({}),
      projectId: "project-1",
      userId: "user-1",
      supabase: {} as SupabaseClient,
      service: {} as SupabaseClient,
      locale: "en",
    });
    expect(h.listTrashForUser).toHaveBeenCalledWith("user-1");
    expect(h.listTrash).not.toHaveBeenCalled();
  });
});
