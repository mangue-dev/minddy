import { describe, expect, it, vi } from "vitest";
import type { AssistantPageContext } from "@/lib/assistant-types";

vi.mock("server-only", () => ({}));

/**
 * Numo's prompt and tool descriptions name tools in prose ("read it with
 * get_page"), which no compiler checks. A renamed or removed tool would leave
 * the model told to call a name it does not have, and an MCP name (minddy_*)
 * is never one of Numo's.
 */

const { CONVERSATION_ASSISTANT_TOOLS } = await import("./tools");
const {
  ADMIN_ASSISTANT_TOOLS, ADMIN_PROMPT_BLOCK, BACKGROUND_ADMIN_PROMPT_BLOCK, REMINDER_ADMIN_PROMPT_BLOCK,
  ROUTINE_ADMIN_LIMIT_PROMPT_LINE,
} = await import("./admin-tools");
const { buildGlobalSystemPrompt, buildPageContextBlock, buildSystemPrompt, toolRulesFor } = await import("./prompt");
const { SEARCH_TOOLS_NAME, deferredToolsCatalog, searchToolsDefinition, splitToolPool } = await import("./tool-loading");
const { VIEW_SORTS } = await import("@/lib/server/views");

const TOOLS = [...CONVERSATION_ASSISTANT_TOOLS, ...ADMIN_ASSISTANT_TOOLS, searchToolsDefinition()];
const TOOL_NAMES = new Set<string>(TOOLS.map((tool) => tool.function.name));
const ALL: ReadonlySet<string> = new Set(TOOL_NAMES);

/** Every description in a schema, and the parameter names and values it declares. */
function walk(node: unknown, texts: string[], identifiers: Set<string>): void {
  if (Array.isArray(node)) {
    for (const item of node) {
      if (typeof item === "string") identifiers.add(item);
      else walk(item, texts, identifiers);
    }
    return;
  }
  if (!node || typeof node !== "object") return;
  for (const [key, value] of Object.entries(node)) {
    if (key === "description" && typeof value === "string") texts.push(value);
    else if (key === "properties" && value && typeof value === "object") {
      for (const name of Object.keys(value)) identifiers.add(name);
      walk(value, texts, identifiers);
    } else walk(value, texts, identifiers);
  }
}

const descriptions: string[] = [];
const parameters = new Set<string>();
for (const tool of TOOLS) walk(tool.function, descriptions, parameters);

const project = {
  id: "p1", name: "Minddy", key: "MIND", statusCounts: {}, recentIssues: [], members: [], objectives: [], categories: [],
};
const pageContexts: AssistantPageContext[] = [
  { inbox: true },
  { settings: "account" },
  { settings: "project", projectId: "p1" },
  ...(["accounts", "costs", "ai", "instance", "variables"] as const).map((admin) => ({ admin })),
  { issueId: "i1", projectId: "p1", selection: { text: "a passage" } } as AssistantPageContext,
  { issueIds: ["i1", "i2"], projectId: "p1" },
  { objectiveId: "o1" },
  { feedbackId: "f1" },
  { pageId: "pg1", pageIsDatabase: true } as AssistantPageContext,
  { routineId: "r1", projectId: "p1", newRoutine: true },
  ...(["feedback", "routine", "objective", "page"] as const)
    .map((kind) => ({ selectedItems: [{ kind, id: "x1", label: "One" }] }) as AssistantPageContext),
  { pullRequestId: "pr1", prNumber: 4 },
  { viewId: "v1" },
  { cycleId: "c1" },
];

const promptTexts = [
  buildSystemPrompt(project, "en", ALL),
  buildGlobalSystemPrompt("en", ALL),
  toolRulesFor(ALL),
  deferredToolsCatalog(splitToolPool(TOOLS, []).deferred),
  ...pageContexts.map(buildPageContextBlock),
  ADMIN_PROMPT_BLOCK, BACKGROUND_ADMIN_PROMPT_BLOCK, REMINDER_ADMIN_PROMPT_BLOCK, ROUTINE_ADMIN_LIMIT_PROMPT_LINE,
];

/** The verbs tool names start with: a snake_case word that starts with one reads as a tool. */
const VERBS = new Set([...TOOL_NAMES].map((name) => name.split("_")[0]));

function citedTools(text: string): string[] {
  return [...new Set(text.match(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g) ?? [])]
    .filter((word) => VERBS.has(word.split("_")[0]) && !parameters.has(word));
}

describe("tool names in Numo's prose", () => {
  it("are reached by the page contexts under test", () => {
    for (const text of promptTexts) expect(text.length).toBeGreaterThan(0);
  });

  it("name only tools Numo has, in the prompt and in the tool descriptions", () => {
    const unknown = [...promptTexts, ...descriptions].flatMap(citedTools)
      .filter((name) => !TOOL_NAMES.has(name) && name !== SEARCH_TOOLS_NAME);
    expect([...new Set(unknown)]).toEqual([]);
  });

  it("never name an MCP tool", () => {
    const mcp = [...promptTexts, ...descriptions].flatMap((text) => text.match(/\bminddy_[a-z_]+/g) ?? []);
    expect(mcp).toEqual([]);
  });

  it("recognize the tools the prompt does cite", () => {
    const cited = new Set(promptTexts.flatMap(citedTools));
    for (const name of ["get_page", "create_watch", "journal_close", "merge_pull_request", "admin_get_costs"]) {
      expect(cited, name).toContain(name);
    }
  });
});

describe("allowed values quoted in Numo's prompt", () => {
  it("lists the view sorts the server accepts", () => {
    expect(buildGlobalSystemPrompt("en", ALL)).toContain(`SORTS (${VIEW_SORTS.join(" | ")} — `);
  });
});
