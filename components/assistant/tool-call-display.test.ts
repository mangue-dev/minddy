import { createTranslator } from "next-intl";
import * as Hugeicons from "@hugeicons/core-free-icons";
import { describe, expect, it } from "vitest";
import * as FeatureIcons from "@/components/feature-icons";
import {
  summarizeToolCalls,
  toolCallIcon,
  toolCallLabel,
  toolCallTarget,
  toolRunningLabel,
} from "@/components/assistant/tool-call-display";
import { agentSessionHref } from "@/lib/app-urls";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { ADMIN_TOOL_NAMES } from "@/lib/server/assistant/admin-tools";
import { NUMO_TOOL_NAMES } from "@/lib/server/assistant/tool-policy";
import { ADMIN_READ_TOOLS } from "@/lib/server/assistant/admin-tools";
import enMessages from "@/messages/en.json";

/**
 * Freezes what the thread shows for every tool line, with the real English
 * catalog: the label while running, after success and after failure, for
 * argument and result shapes that reach each branch; the icon; the summary
 * family; and the link a completed action opens. The snapshot is committed so
 * that a change to any line shows up in review.
 */

type Translate = Parameters<typeof toolCallLabel>[1];
const t: Translate = createTranslator({ locale: "en", messages: enMessages, namespace: "ToolCall" });

// Every name the thread has a line for: the Numo tools, the instance
// administration tools and the two steps the loop shows as tool calls.
const TOOL_NAMES = [...new Set([...NUMO_TOOL_NAMES, ...ADMIN_TOOL_NAMES, "search_tools", "compact_context"])].sort();

const PROJECT = "11111111-1111-4111-8111-111111111111";
const ISSUE = "22222222-2222-4222-8222-222222222222";
const PAGE = "33333333-3333-4333-8333-333333333333";
const OBJECTIVE = "44444444-4444-4444-8444-444444444444";
const VIEW = "55555555-5555-4555-8555-555555555555";
const ROUTINE = "66666666-6666-4666-8666-666666666666";
const PULL_REQUEST = "77777777-7777-4777-8777-777777777777";

const ARGS: Record<string, Record<string, unknown>> = {
  none: {},
  a: {
    query: "login bug",
    field: "description",
    issue_ids: ["i1", "i2"],
    updates: [{ id: "i3" }],
    tasks: [{ id: "t1" }, { id: "t2" }, { id: "t3" }],
    title: "Roadmap",
    resolved: false,
    replaces: "memory-1",
    decision: "accept",
    enabled: true,
    remove: true,
    objective_id: null,
    response: "  ",
    tool: "create_issue",
    arguments: { title: "Fix login" },
    apply: true,
    project_id: PROJECT,
    page_id: PAGE,
    questions: [{ question: "Which project?" }, { question: "By when?" }],
  },
  b: {
    query: "a search query that is clearly longer than forty characters",
    field: "plan",
    title: "  ",
    resolved: true,
    decision: "duplicate",
    enabled: false,
    remove: false,
    objective_id: OBJECTIVE,
    response: "Thanks, this shipped.",
    tool: "search",
    arguments: { query: "x".repeat(100) },
    project_id: PROJECT,
    question: "Which one?",
    suggestions: ["This one", "That one"],
  },
  c: {
    decision: "decline",
    tool: "  ",
    arguments: { ignored: true },
  },
};

const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `row-${i}` }));
const LISTS = [
  "projects", "notifications", "members", "objectives", "categories", "views",
  "conversations", "integrations", "feedback", "routines", "runs",
  "pull_requests", "items", "sources", "loaded",
];

const RESULTS: Record<string, unknown> = {
  none: undefined,
  r1: {
    ...Object.fromEntries(LISTS.map((key) => [key, rows(3)])),
    issues: rows(3),
    pages: rows(3),
    issue: { id: ISSUE, project_id: PROJECT, number: 42, identifier: "MIN-42" },
    title: "Roadmap notes",
    page_id: PAGE,
    project_id: PROJECT,
    updated: 5,
    added: 2,
    moved: 3,
    removed: 4,
    file_name: "report.csv",
    view: { id: VIEW, name: "Open bugs" },
    objective: { id: OBJECTIVE, project_id: PROJECT, name: "Q1 launch" },
    category: { name: "Backend" },
    routine: { id: ROUTINE, title: "Weekly digest" },
    id: PULL_REQUEST,
    number: 17,
    note: "already merged",
    changed: rows(2),
    unchanged: rows(1),
    failed: rows(1),
    confirmation_required: true,
    reason: "muted",
  },
  r2: {
    issues: 7,
    pages: [],
    page_id: PAGE,
    title: "  ",
    number: 0,
    changed: [],
    unchanged: rows(2),
    failed: [],
    reason: "duplicate",
    issue: { id: ISSUE, identifier: 5 },
    objective: { name: "" },
    view: {},
  },
};

function item(
  name: string,
  status: ToolCallItem["status"],
  success: boolean,
  args: string,
  result: string,
): ToolCallItem {
  return {
    id: "call-1",
    name,
    arguments: JSON.stringify(ARGS[args]),
    status,
    success,
    result: RESULTS[result],
  };
}

function iconName(name: string): string {
  const icon = toolCallIcon(name);
  for (const exports of [Hugeicons, FeatureIcons]) {
    const matches = Object.entries(exports)
      .filter(([, value]) => value === icon)
      .map(([key]) => key)
      .sort();
    if (matches.length > 0) return matches.find((key) => key.endsWith("Icon")) ?? matches[0];
  }
  return "unknown";
}

/** One block per tool: a baseline per state, then only the cases that differ from it. */
function describeTool(name: string): string {
  const lines = [
    `${name} — icon ${iconName(name)} — summary "${summarizeToolCalls([item(name, "complete", true, "none", "none")], t)}"`,
  ];
  const states = [
    { key: "running", status: "running", success: true, results: ["none"] },
    { key: "success", status: "complete", success: true, results: ["none", "r1", "r2"] },
    { key: "failure", status: "complete", success: false, results: ["none", "r1", "r2"] },
  ] as const;
  for (const state of states) {
    const baseline = toolCallLabel(item(name, state.status, state.success, "none", "none"), t);
    lines.push(`  ${state.key}: ${baseline}`);
    for (const args of Object.keys(ARGS)) {
      for (const result of state.results) {
        const label = toolCallLabel(item(name, state.status, state.success, args, result), t);
        if (label !== baseline) lines.push(`  ${state.key} args=${args} result=${result}: ${label}`);
      }
    }
  }
  for (const args of Object.keys(ARGS)) {
    for (const result of ["none", "r1", "r2"]) {
      const target = toolCallTarget(item(name, "complete", true, args, result));
      if (target) lines.push(`  target args=${args} result=${result}: ${target}`);
    }
  }
  return lines.join("\n");
}

describe("tool lines in the thread", () => {
  // A tool without a line falls back to "Processing…" then "Done", which no
  // check raises and only shows on screen: twelve tools once shipped that way.
  it("each tool has its own line", () => {
    const fallback = toolRunningLabel("no_such_tool", t);
    for (const name of TOOL_NAMES) {
      expect(toolRunningLabel(name, t), name).not.toBe(fallback);
    }
  });

  it("matches the frozen labels, icons, families and targets", async () => {
    const blocks = [...TOOL_NAMES, "no_such_tool"].map(describeTool);
    await expect(`${blocks.join("\n\n")}\n`).toMatchFileSnapshot("./__snapshots__/tool-lines.txt");
  });

  it("a failed or running action opens nothing", () => {
    for (const name of TOOL_NAMES) {
      expect(toolCallTarget(item(name, "complete", false, "a", "r1")), name).toBeNull();
      expect(toolCallTarget(item(name, "running", true, "a", "r1")), name).toBeNull();
    }
  });
});

describe("action lines after a MIN-1109 / MIN-1110 decision", () => {
  const call = (
    name: string,
    over: Partial<ToolCallItem> = {},
  ): ToolCallItem => ({ id: "c", name, arguments: "{}", status: "complete", success: true, ...over });

  it("shows the generic done label, never a count, for a complete call without a result", () => {
    for (const name of ["list_issues", "search_issues", "get_objective", "search_pages", "web_search", "fill_cycle"]) {
      expect(toolCallLabel(call(name), t), name).toBe("Done");
    }
    expect(toolCallLabel(call("list_issues", { result: { issues: [] } }), t)).toBe("Found 0 issues");
  });

  it("uses one failure label for every read that has no failure line of its own", () => {
    const labels = ["list_issues", "search_issues", "get_objective", "search_pages", "list_projects", "get_account_settings"]
      .map((name) => toolCallLabel(call(name, { success: false }), t));
    expect(new Set(labels)).toEqual(new Set(["Couldn't load the data"]));
    // A read with its own failure line keeps it.
    expect(toolCallLabel(call("get_issue", { success: false }), t)).toBe("Issue not found");
    expect(toolCallLabel(call("get_cycle", { success: false }), t)).toBe("Couldn't load the cycle");
  });

  it("derives the summary family from the policy and the admin read list", () => {
    const family = (name: string) => summarizeToolCalls([call(name)], t);
    expect(family("view_image")).toBe("1 lookup");
    expect(family("get_objective")).toBe("1 lookup");
    expect(family("list_page_database_views")).toBe("1 lookup");
    expect(family("list_watches")).toBe("1 lookup");
    expect(family("create_watch")).toBe("1 update");
    expect(family("notify_me")).toBe("1 update");
    expect(family("web_search")).toBe("1 search");
    expect(family("ask_user")).toBe("1 action");
    expect(family("no_such_tool")).toBe("1 action");
    for (const name of ADMIN_READ_TOOLS) expect(family(name), name).toBe("1 lookup");
    for (const name of ADMIN_TOOL_NAMES) {
      if (!ADMIN_READ_TOOLS.has(name)) expect(family(name), name).toBe("1 update");
    }
  });

  it("links the objects a completed promote, routine, pull request or view action produced", () => {
    const done = (name: string, args: Record<string, unknown>, result: Record<string, unknown>) =>
      toolCallTarget(call(name, { arguments: JSON.stringify(args), result }));
    expect(done("promote_feedback_to_issue", { project_id: PROJECT }, { issue: { id: ISSUE, number: 7, project_id: PROJECT } }))
      .toBe(`/projects/11111111?issue=22222222`);
    expect(done("create_routine", { project_id: PROJECT }, { routine: { id: OBJECTIVE } }))
      .toBe("/projects/11111111/routines?routine=44444444");
    expect(done("create_routine", {}, { routine: { id: OBJECTIVE } })).toBe("/routines?routine=44444444");
    expect(done("read_pull_request", { project_id: PROJECT }, { id: PAGE, number: 3 })).toBe("/pull-requests?pr=33333333");
    expect(done("read_pull_request", {}, { number: 3 })).toBeNull();
    expect(done("create_view", { project_id: PROJECT }, { view: { id: PAGE } })).toBe("/projects/11111111?view=33333333");
    expect(done("create_view", {}, { view: { id: PAGE } })).toBe("/all?view=33333333");
    expect(done("start_agent_conversation", { issue_id: ISSUE }, { conversation: { id: PAGE, agent: "Codex" } }))
      .toBe(agentSessionHref(PAGE));
  });
});

describe("a thread's injected labels (MIN-1132)", () => {
  const call = (name: string): ToolCallItem => ({ id: "c", name, arguments: "{}", status: "complete", success: true });
  const resolver = {
    label: (item: ToolCallItem) => (item.name === "Bash" || item.name === "web_search" ? `Ran ${item.name}` : null),
    family: (item: ToolCallItem) => (item.name === "Bash" ? ("lookup" as const) : null),
  };

  it("labels the tools it knows before the Numo table, and leaves the others to it", () => {
    expect(toolCallLabel(call("Bash"), t, resolver)).toBe("Ran Bash");
    // A CLI tool can share a Numo tool's name without its arguments.
    expect(toolCallLabel(call("web_search"), t, resolver)).toBe("Ran web_search");
    expect(toolCallLabel(call("get_issue"), t, resolver)).toBe("Issue loaded");
    expect(toolCallLabel(call("Bash"), t)).toBe("Done");
  });

  it("counts a call in the family the resolver gives", () => {
    expect(summarizeToolCalls([call("Bash"), call("Read")], t, resolver)).toBe("1 lookup, 1 action");
  });
});
