import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { parseAppTabMetadataLocations, readAppTabMetadata } from "./app-tab-metadata";

const project = "10000000-0000-4000-8000-000000000001";
const page = "20000000-0000-4000-8000-000000000001";
const objective = "30000000-0000-4000-8000-000000000001";
const pr = "40000000-0000-4000-8000-000000000001";
const routine = "50000000-0000-4000-8000-000000000001";

describe("application tab metadata", () => {
  it("rejects unbounded and external destinations before querying", () => {
    for (const value of [null, {}, ["https://example.com"], Array(101).fill("/all")]) {
      expect(parseAppTabMetadataLocations(value)).toBeNull();
    }
    expect(parseAppTabMetadataLocations(["/all", "/all"])).toEqual(["/all"]);
  });

  it("projects only requested labels through the authenticated RLS client", async () => {
    const selected: [string, string, string[]][] = [];
    const returned = {
      pages: [{ id: page, project_id: project, title: "Page", icon: null, page_is_database: true }],
      objectives: [{ id: objective, project_id: project, name: "Goal", description: null, color: null, status: "in_progress" }],
      pull_requests: [{ id: pr, number: 42, title: "Stored pull request" }],
      agent_routines: [{ id: routine, title: "Routine" }],
    };
    const from = vi.fn((table: keyof typeof returned) => ({ select: (columns: string) => ({
      in: async (column: string, ids: string[]) => {
        expect(column).toBe("id");
        selected.push([table, columns, ids]);
        return { data: returned[table], error: null };
      },
    }) }));
    const result = await readAppTabMetadata({ from } as unknown as SupabaseClient, [
      `/projects/${project}/pages/${page}`,
      `/projects/${project}?objective=${objective}`,
      `/pull-requests?pr=${pr}`,
      `/routines?routine=${routine}`,
    ]);
    expect(selected).toEqual([
      ["pages", "id,project_id,title,icon,page_is_database,encrypted_content,encryption_version", [page]],
      ["objectives", "id,project_id,name,description,color,status,encrypted_content,encryption_version", [objective]],
      ["pull_requests", "id,number,title", [pr]],
      ["agent_routines", "id,project_id,title,encrypted_content,encryption_version", [routine]],
    ]);
    expect(result.pullRequests).toEqual(returned.pull_requests);
    expect(result.pages).toEqual([{ id: page, project_id: project, title: "Page", icon: null, database: true }]);
  });

  it("names a code conversation from its short code, and not a deleted one", async () => {
    const open = "8b1e04aa-0000-4000-8000-000000000001";
    const deleted = "9c2f15bb-0000-4000-8000-000000000001";
    const from = (table: string) => ({ select: () => ({ or: async () => {
      expect(table).toBe("code_sessions");
      return { data: [
        { id: open, project_id: project, title: "Fix the sign-in redirect", archived_at: null },
        { id: deleted, project_id: project, title: "Old work", archived_at: "2026-12-20T10:00:00Z" },
      ], error: null };
    } }) });
    const result = await readAppTabMetadata({ from } as unknown as SupabaseClient,
      ["/agents?session=8b1e04aa", "/agents?session=9c2f15bb"]);
    expect(result.sessions).toEqual([{ id: open, title: "Fix the sign-in redirect" }]);
  });

  it("resolves readable short codes by an id range under RLS", async () => {
    const filters: string[] = [];
    const from = () => ({ select: () => ({ or: async (filter: string) => {
      filters.push(filter);
      return { data: [{ id: page, project_id: project, title: "Page", icon: null }], error: null };
    } }) });
    const result = await readAppTabMetadata({ from } as unknown as SupabaseClient, [
      `/projects/min-${project.slice(0, 8)}/pages/${page.slice(0, 8)}`,
    ]);
    expect(filters).toEqual([
      "and(id.gte.20000000-0000-0000-0000-000000000000,id.lte.20000000-ffff-ffff-ffff-ffffffffffff)",
    ]);
    expect(result.pages).toEqual([{ id: page, project_id: project, title: "Page", icon: null, database: false }]);
  });

  it("does not query ordinary routes or non-UUID selections", async () => {
    const from = vi.fn();
    expect(await readAppTabMetadata({ from } as unknown as SupabaseClient, ["/all", "/home", "/pull-requests?pr=bad"]))
      .toEqual({ pages: [], objectives: [], pullRequests: [], routines: [], issues: [], sessions: [] });
    expect(from).not.toHaveBeenCalled();
  });

  it("does not label a project URL using a row from another project", async () => {
    const from = () => ({ select: () => ({ in: async () => ({
      data: [{ id: page, project_id: "other", title: "Wrong project", icon: null }], error: null,
    }) }) });
    expect((await readAppTabMetadata({ from } as unknown as SupabaseClient, [`/projects/${project}/pages/${page}`])).pages).toEqual([]);
  });

  it("fails the bounded read when the database fails", async () => {
    const from = () => ({ select: () => ({ in: async () => ({ data: null, error: { message: "unavailable" } }) }) });
    await expect(readAppTabMetadata({ from } as unknown as SupabaseClient, [`/pull-requests?pr=${pr}`])).rejects.toThrow("labels could not be loaded");
  });
});
