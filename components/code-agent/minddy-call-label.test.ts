import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import type { CodeEvent } from "@/lib/code-agent/events";
import type { ToolCallItem } from "@/lib/tool-call-view";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import { mcpToolCatalog } from "@/lib/server/mcp/catalog";
import { minddyCallLabel, minddyNames, unnamedMinddyTargets, withResolvedNames } from "./minddy-call-label";
import { minddyToolCall } from "./minddy-tool-call";

const ISSUE = "99046c09-d199-49ab-95ed-558e8cf96ca6";
const PAGE = "11111111-1111-4111-8111-111111111111";
const PROJECT = "22222222-2222-4222-8222-222222222222";
const inWebsite = call("minddy_list_projects", {}, { projects: [{ id: PROJECT, name: "Website", key: "WEB" }] }, "w");

function call(tool: string, args: unknown, output: unknown, id = "c1") {
  return [
    { type: "tool_started", toolId: id, name: tool, tool: { kind: "mcp", server: "minddy", tool, arguments: args } },
    { type: "tool_finished", toolId: id, ok: true, output: typeof output === "string" ? output : JSON.stringify(output) },
  ] as unknown as CodeEvent[];
}

function label(tool: string, args: unknown, output: unknown = {}, { earlier = [] as CodeEvent[], ok = true, french = false, running = false } = {}) {
  const item = { id: "c1", name: tool, arguments: "{}", status: running ? "running" : "complete", success: ok,
    result: { output: JSON.stringify(output) } } as unknown as ToolCallItem;
  const numo = minddyToolCall(item, { kind: "mcp", server: "minddy", tool, arguments: args } as never)!;
  const [locale, messages] = french ? ["fr", fr] : ["en", en];
  const t = (namespace: string) => createTranslator({ locale, messages, namespace } as never) as never;
  return minddyCallLabel(numo, minddyNames([...earlier, ...call(tool, args, output)]), locale,
    { t: t("ToolCall"), tStatus: t("Status"), tField: t("Field") });
}

describe("minddyCallLabel", () => {
  it("names the issue a call changed", () => {
    expect(label("minddy_add_comment", { issue: "MIN-123", body: "Done" })).toBe("Comment added to MIN-123");
    expect(label("minddy_add_comment", { issue: "MIN-123" }, {}, { french: true })).toBe("Commentaire ajouté sur MIN-123");
    expect(label("minddy_update_plan_task", { issue: "MIN-1", task_index: 0, state: "completed" }))
      .toBe("1 plan task updated on MIN-1");
    expect(label("minddy_update_issues", { issues: ["MIN-1"], fields: { status: "in_review" } }))
      .toBe("MIN-1 moved to “In review”");
    expect(label("minddy_update_issues", { issues: ["MIN-1", "MIN-2"], fields: { priority: "low" } }, {}, { french: true }))
      .toBe("MIN-1 et MIN-2 modifiés : Priorité");
    expect(label("minddy_link_issues", { issue: "MIN-1", target: "MIN-2", type: "blocks" })).toBe("MIN-1 linked to MIN-2");
  });

  it("finds the name of a record given by its id, even in an answer cut short", () => {
    const earlier = call("minddy_get_issue", { issue: ISSUE }, `{"issue":{"id":"${ISSUE}","number":12,"title":"Fix \\"it\\"","description":"Long`, "a");
    expect(label("minddy_add_comment", { issue: ISSUE }, {}, { earlier })).toBe("Comment added to “Fix \"it\"”");
    const answered = [...earlier, ...call("minddy_append_to_plan", { issue: ISSUE }, { issue: "MIN-12" }, "b")];
    expect(label("minddy_add_comment", { issue: ISSUE }, {}, { earlier: answered })).toBe("Comment added to MIN-12");
    const page = call("minddy_list_pages", {}, { pages: [{ id: PAGE, title: "Runbook" }] }, "p");
    expect(label("minddy_append_to_page", { page_id: PAGE }, {}, { earlier: page })).toBe("Added to the page: “Runbook”");
  });

  it("keeps the plain line when the record has no known name, or there are too many", () => {
    expect(label("minddy_add_comment", { issue: ISSUE })).toBe("Comment added");
    expect(label("minddy_update_issues", { issues: ["MIN-1", "MIN-2", "MIN-3", "MIN-4"], fields: { status: "done" } }))
      .toBe("Updated 4 issues: MIN-1, MIN-2, MIN-3, MIN-4");
  });

  it("says what failed, and counts what a cycle call changed", () => {
    expect(label("minddy_add_comment", { issue: "MIN-1" }, "no", { ok: false })).toMatch(/: MIN-1$/);
    expect(label("minddy_add_to_cycle", { issues: ["MIN-1"] }, { added: ["MIN-1"] })).toBe("1 issue added to the cycle: MIN-1");
  });

  it("names the project, the search and the record of every kind of call", () => {
    const earlier = [...inWebsite,
      ...call("minddy_list_objectives", {}, { objectives: [{ id: PAGE, name: "Launch" }] }, "o")];
    const said = (tool: string, args: Record<string, unknown>, output: unknown = {}) =>
      label(tool, { project_id: PROJECT, ...args }, output, { earlier });
    expect(said("minddy_list_issues", { query: "scroll" }, { issues: [1, 2] })).toBe("Found 2 issues in Website: “scroll”");
    expect(said("minddy_list_issues", { status: ["todo"], objective_id: PAGE }, "cut")).toBe("Issues read in Website: “Launch”, Todo");
    expect(said("minddy_search_pages", { query: "deploy" }, { pages: [1] })).toBe("1 page found in Website: “deploy”");
    expect(said("minddy_get_project", {}, "cut")).toBe("Project read: Website");
    expect(said("minddy_get_objective", { objective_id: PAGE }, "cut")).toBe("Objective read: “Launch”");
    expect(said("minddy_create_page", { title: "Runbook" }, { id: PAGE })).toBe("Page created in Website: “Runbook”");
    expect(said("minddy_link_commit", { issue: "WEB-1" }, { commit: { sha: "abcdef1234", title: "fix: it" } }))
      .toBe("Commit attached to WEB-1: “fix: it”");
    expect(said("minddy_link_project_folder", { path: "/code/site" }, { linked: true, folder_name: "site" }))
      .toBe("Folder linked in Website: “site”");
    expect(said("minddy_link_repository", { repository: "https://github.com/acme/site" }, { linked: true, repository: { name: "acme/site" } }))
      .toBe("Repository linked in Website: acme/site");
    expect(said("minddy_set_project_icon", { icon: null }, { updated: true, icon: "generated" })).toBe("Project icon changed in Website");
    expect(said("minddy_create_project", { name: "Shop" }, { created: true, project: { id: PAGE, name: "Shop", key: "SHOP" } }))
      .toBe("Project created: “Shop”");
  });

  it("names the tool of a connected service rather than minddy's relay", () => {
    const args = { connection_id: PAGE, tool: "search_issues", arguments: { q: "crash" } };
    expect(label("minddy_call_mcp_tool", args, "2 errors")).toContain("search_issues");
    expect(label("minddy_call_mcp_tool", args, "no", { ok: false })).toContain("search_issues");
  });

  it("says in French how many issues a project gave, and which list could not be read", () => {
    const said = (output: unknown, ok = true) =>
      label("minddy_list_issues", { project_id: PROJECT }, output, { earlier: inWebsite, french: true, ok });
    expect(said({ issues: [1, 2, 3] })).toBe("3 tickets trouvés dans Website");
    expect(said("cut", false)).toBe("Impossible de lire les tickets dans Website");
  });

  it("names a record the app resolved when the conversation never did", () => {
    const events = call("minddy_add_comment", { issue: ISSUE }, {});
    const targets = unnamedMinddyTargets(events, minddyNames(events));
    expect(targets).toEqual([{ type: "issue", id: ISSUE }]);
    expect(withResolvedNames(new Map(), targets, new Map([[ISSUE, "MIN-7"]])).get(ISSUE)).toEqual({ text: "MIN-7", title: false });
  });

  it("has a line for every tool of the MCP server, running, done, failed or cut", () => {
    for (const { name } of mcpToolCatalog()) {
      expect(label(name, {}, "cut", { running: true }), name).toBeTruthy();
      expect(label(name, {}, "cut"), name).toBeTruthy();
      expect(label(name, {}, "cut", { ok: false }), name).toBeTruthy();
    }
  });
});
